"""FastAPI main application for OptiMind - AI Router."""
import asyncio
import os
from typing import List
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
import joblib
import pandas as pd

from config import settings
from models import (
    MODEL_CATALOG, 
    QualityLevel, 
    estimate_tokens, 
    estimate_cost,
    get_all_models,
)
from router import router as ai_router
from llm_executor import executor
from schemas import (
    EstimateRequest,
    EstimateResponse,
    ModelRecommendation,
    ExecuteRequest,
    ExecuteResponse,
    ModelsResponse,
    ModelInfo,
    PredictLatencyResponse,
    CountTokensRequest,
    CountTokensResponse,
    GPUModel,
)
from pydantic import BaseModel, Field

# Override PredictLatencyRequest with higher concurrency limit
class PredictLatencyRequest(BaseModel):
    """Request body for /predict-latency endpoint. Supports up to 100K concurrent requests."""
    prompt_tokens: int = Field(..., gt=0, le=100000, description="Number of input prompt tokens")
    gpu_model: GPUModel = Field(..., description="GPU model to use for prediction")
    output_tokens: int = Field(default=512, description="Number of output tokens (default: 512)")
    concurrency: int = Field(default=1, ge=1, le=100000, description="Number of concurrent requests")

# GPU Latency Model yükle
BACKEND_DIR = os.path.dirname(os.path.abspath(__file__))
MODEL_PATH = os.path.join(BACKEND_DIR, 'gpu_latency_model.pkl')

gpu_latency_artifact = None
try:
    gpu_latency_artifact = joblib.load(MODEL_PATH)
    print(f"[GPU Latency Model] Loaded from {MODEL_PATH}")
    print(f"[GPU Latency Model] Features: {gpu_latency_artifact['features']}")
except Exception as e:
    print(f"[GPU Latency Model] Warning: Could not load model - {e}")

# Mistral Tokenizer yükle
mistral_tokenizer = None
try:
    from transformers import AutoTokenizer
    # Mistral-7B tokenizer - sentencepiece tabanlı
    mistral_tokenizer = AutoTokenizer.from_pretrained(
        "mistralai/Mistral-7B-v0.1",
        use_fast=True,
        trust_remote_code=True
    )
    print("[Tokenizer] Mistral-7B tokenizer loaded successfully")
except Exception as e:
    print(f"[Tokenizer] Warning: Could not load Mistral tokenizer - {e}")
    print("[Tokenizer] Will use fallback estimation (chars / 4)")


app = FastAPI(
    title="AI Router API",
    description="Intelligent LLM routing based on budget and quality preferences",
    version="1.0.0",
)

# CORS middleware for frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:3000", "*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/")
async def root():
    """Root endpoint with API info."""
    return {
        "name": "AI Router API",
        "version": "1.0.0",
        "endpoints": {
            "/models": "GET - List all available models",
            "/estimate": "POST - Get model recommendation and cost estimate",
            "/execute": "POST - Execute prompt on selected model",
        }
    }


@app.get("/health")
async def health_check():
    """Health check endpoint."""
    return {
        "status": "healthy",
        "configured_providers": {
            "openai": bool(settings.openai_api_key),
            "google": bool(settings.google_api_key),
            "xai": bool(settings.xai_api_key),
        }
    }


@app.get("/models", response_model=ModelsResponse)
async def list_models():
    """List all available models with pricing information."""
    models = get_all_models()
    return ModelsResponse(
        models=[ModelInfo(**m) for m in models],
        total_count=len(models)
    )


@app.post("/estimate", response_model=EstimateResponse)
async def estimate_request(request: EstimateRequest):
    """
    Get a model recommendation and cost estimate for a prompt.
    
    This endpoint analyzes the user's prompt, budget, and quality preferences
    to recommend the most suitable LLM model.
    """
    try:
        # Map schema enum to internal enum
        quality = QualityLevel(request.quality_preference.value)
        
        # Get model recommendation from router
        selected_model, analysis = await ai_router.select_model(
            user_prompt=request.prompt,
            max_budget=request.max_budget_usd,
            quality_preference=quality,
        )
        
        recommendation = ModelRecommendation(
            model_id=selected_model.id,
            model_name=selected_model.name,
            provider=selected_model.provider.value,
            quality_score=selected_model.quality_score,
            estimated_input_tokens=analysis["estimated_input_tokens"],
            estimated_output_tokens=analysis["estimated_output_tokens"],
            estimated_cost_usd=analysis["estimated_cost_usd"],
            reasoning=analysis["reasoning"],
            confidence_score=analysis["confidence_score"],
            selection_method=analysis["selection_method"],
            detected_task_type=analysis.get("detected_task_type", "general"),
            router_used=analysis.get("router_used", "unknown"),
        )
        
        # Get alternative models within budget
        input_tokens = analysis["estimated_input_tokens"]
        output_tokens = analysis["estimated_output_tokens"]
        alternatives = []
        
        detected_task = analysis.get("detected_task_type", "general")
        
        for model in MODEL_CATALOG.values():
            if model.id != selected_model.id:
                cost = estimate_cost(model, input_tokens, output_tokens)
                if cost <= request.max_budget_usd * 1.5:  # Show slightly over budget too
                    # Check if model supports the detected task
                    task_match = detected_task in model.task_types if model.task_types else True
                    alternatives.append({
                        "model_id": model.id,
                        "model_name": model.name,
                        "provider": model.provider.value,
                        "quality_score": model.quality_score,
                        "estimated_cost_usd": round(cost, 6),
                        "within_budget": cost <= request.max_budget_usd,
                        "task_types": model.task_types,
                        "task_match": task_match,
                    })
        
        # Sort alternatives by: task match, within budget, then by cost (cheapest first)
        alternatives.sort(key=lambda x: (
            -x.get("task_match", False),  # Task matches first
            -x["within_budget"],  # Within budget second
            x["estimated_cost_usd"],  # Cheapest third
            -x["quality_score"]  # Highest quality last
        ))
        
        return EstimateResponse(
            success=True,
            recommendation=recommendation,
            alternatives=alternatives[:5],  # Top 5 alternatives
            message="Model recommendation ready. Please confirm to execute."
        )
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/execute", response_model=ExecuteResponse)
async def execute_request(request: ExecuteRequest):
    """
    Execute a prompt on the selected model.
    
    Call this endpoint after the user confirms the model recommendation.
    """
    try:
        if request.model_id not in MODEL_CATALOG:
            raise HTTPException(status_code=400, detail=f"Unknown model: {request.model_id}")
        
        model = MODEL_CATALOG[request.model_id]
        
        # Check if provider is configured
        provider_keys = {
            "openai": settings.openai_api_key,
            "google": settings.google_api_key,
            "xai": settings.xai_api_key,
        }
        
        if not provider_keys.get(model.provider.value):
            raise HTTPException(
                status_code=400,
                detail=f"Provider '{model.provider.value}' is not configured. Please add API key."
            )
        
        # Execute the prompt
        response = await executor.execute(
            model_id=request.model_id,
            prompt=request.prompt,
            system_prompt=request.system_prompt,
        )
        
        # Calculate actual token usage and cost
        input_tokens = estimate_tokens(request.prompt)
        output_tokens = estimate_tokens(response)
        actual_cost = estimate_cost(model, input_tokens, output_tokens)
        
        return ExecuteResponse(
            success=True,
            model_id=request.model_id,
            response=response,
            input_tokens=input_tokens,
            output_tokens=output_tokens,
            actual_cost_usd=round(actual_cost, 6),
            message="Execution completed successfully."
        )
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/execute/stream")
async def execute_stream(request: ExecuteRequest):
    """
    Execute a prompt with streaming response.
    """
    if request.model_id not in MODEL_CATALOG:
        raise HTTPException(status_code=400, detail=f"Unknown model: {request.model_id}")
    
    model = MODEL_CATALOG[request.model_id]
    
    async def generate():
        async for chunk in executor.execute_stream(
            model_id=request.model_id,
            prompt=request.prompt,
            system_prompt=request.system_prompt,
        ):
            yield chunk
    
    return StreamingResponse(generate(), media_type="text/plain")


# ==================== Kurumsal Çözüm - GPU Latency Prediction (Max 100K Concurrency) ====================

@app.get("/gpu-models")
async def list_gpu_models():
    """List available GPU models for latency prediction."""
    return {
        "gpu_models": [
            {"id": "L40S", "name": "NVIDIA L40S", "description": "Data center GPU, 48GB VRAM"},
            {"id": "RTX4090", "name": "NVIDIA RTX 4090", "description": "Consumer GPU, 24GB VRAM"},
        ]
    }


@app.post("/predict-latency", response_model=PredictLatencyResponse)
async def predict_latency(request: PredictLatencyRequest):
    """
    Predict GPU inference latency using the trained ML model.
    
    This endpoint uses a LinearRegression model trained on benchmark data
    from L40S and RTX 4090 GPUs to predict inference latency.
    """
    if gpu_latency_artifact is None:
        raise HTTPException(
            status_code=503, 
            detail="GPU latency model not loaded. Please run train_model.py first."
        )
    
    try:
        model = gpu_latency_artifact['model']
        feature_cols = gpu_latency_artifact['features']
        
        # Input verisini hazırla - eğitimde kullanılan feature sırasına uygun
        input_data = {
            'prompt_tokens': request.prompt_tokens,
            'output_tokens': request.output_tokens,
            'concurrency': request.concurrency,
        }
        
        # GPU model one-hot encoding
        # Feature listesinde gpu_model_L40S ve gpu_model_RTX4090 var
        for col in feature_cols:
            if col.startswith('gpu_model_'):
                gpu_name = col.replace('gpu_model_', '')
                input_data[col] = 1 if request.gpu_model.value == gpu_name else 0
        
        # DataFrame oluştur ve sütun sırasını eğitimdeki ile eşleştir
        df_input = pd.DataFrame([input_data])
        
        # Eksik sütunları 0 ile doldur
        for col in feature_cols:
            if col not in df_input.columns:
                df_input[col] = 0
        
        # Sütunları doğru sıraya koy
        df_input = df_input[feature_cols]
        
        # Tahmin yap
        predicted_ms = model.predict(df_input)[0]
        predicted_ms = max(0, predicted_ms)  # Negatif değer olamaz
        
        return PredictLatencyResponse(
            success=True,
            gpu_model=request.gpu_model.value,
            prompt_tokens=request.prompt_tokens,
            output_tokens=request.output_tokens,
            concurrency=request.concurrency,
            predicted_latency_ms=round(predicted_ms, 2),
            predicted_latency_seconds=round(predicted_ms / 1000, 3),
            message=f"{request.gpu_model.value} üzerinde tahmini yanıt süresi hesaplandı."
        )
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Prediction error: {str(e)}")


# ==================== Token Counting ====================

@app.post("/count-tokens", response_model=CountTokensResponse)
async def count_tokens(request: CountTokensRequest):
    """
    Count tokens in a text using Mistral-7B tokenizer.
    
    This endpoint tokenizes the input text using the same tokenizer
    as Mistral-7B model to give accurate token counts for inference planning.
    """
    try:
        text = request.text
        text_length = len(text)
        
        if mistral_tokenizer is not None:
            # Gerçek Mistral tokenizer kullan
            tokens = mistral_tokenizer.encode(text, add_special_tokens=False)
            token_count = len(tokens)
            tokenizer_name = "mistral-7b"
        else:
            # Fallback: karakter sayısı / 4 (ortalama tahmin)
            token_count = max(1, len(text) // 4)
            tokenizer_name = "estimation (chars/4)"
        
        return CountTokensResponse(
            success=True,
            text_length=text_length,
            token_count=token_count,
            tokenizer=tokenizer_name,
            message=f"Metin {token_count} token olarak hesaplandı."
        )
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Token counting error: {str(e)}")


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
