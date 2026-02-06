"""Pydantic schemas for API request/response models."""
from typing import Optional, List
from pydantic import BaseModel, Field
from enum import Enum


class QualityPreference(str, Enum):
    """Quality preference for model selection."""
    LOW = "low"
    MEDIUM = "medium"
    HIGH = "high"


class EstimateRequest(BaseModel):
    """Request body for /estimate endpoint."""
    prompt: str = Field(..., min_length=1, max_length=100000, description="User's prompt")
    max_budget_usd: float = Field(..., gt=0, le=100, description="Maximum budget in USD")
    quality_preference: QualityPreference = Field(
        default=QualityPreference.MEDIUM,
        description="Desired quality level"
    )
    
    class Config:
        json_schema_extra = {
            "example": {
                "prompt": "Write a Python function to sort a list",
                "max_budget_usd": 0.15,
                "quality_preference": "medium"
            }
        }


class ModelRecommendation(BaseModel):
    """Model recommendation response."""
    model_id: str
    model_name: str
    provider: str
    quality_score: int
    estimated_input_tokens: int
    estimated_output_tokens: int
    estimated_cost_usd: float
    reasoning: str
    confidence_score: float
    selection_method: str
    detected_task_type: str = "general"  # NEW: Detected task type from prompt
    router_used: str = "unknown"  # NEW: Which router LLM was used for selection


class EstimateResponse(BaseModel):
    """Response body for /estimate endpoint."""
    success: bool
    recommendation: ModelRecommendation
    alternatives: List[dict] = []
    message: str = ""


class ExecuteRequest(BaseModel):
    """Request body for /execute endpoint."""
    prompt: str = Field(..., min_length=1, max_length=100000)
    model_id: str = Field(..., description="Selected model ID")
    system_prompt: Optional[str] = Field(None, max_length=10000)
    
    class Config:
        json_schema_extra = {
            "example": {
                "prompt": "Write a Python function to sort a list",
                "model_id": "gpt-4o-mini",
                "system_prompt": "You are a helpful coding assistant."
            }
        }


class ExecuteResponse(BaseModel):
    """Response body for /execute endpoint."""
    success: bool
    model_id: str
    response: str
    input_tokens: int
    output_tokens: int
    actual_cost_usd: float
    message: str = ""


class ModelInfo(BaseModel):
    """Model information schema."""
    id: str
    name: str
    provider: str
    input_price_per_1m: float
    output_price_per_1m: float
    quality_score: int
    context_window: int
    description: str
    task_types: List[str] = []  # NEW: Supported task types


class ModelsResponse(BaseModel):
    """Response for /models endpoint."""
    models: List[ModelInfo]
    total_count: int


# ==================== Kurumsal Çözüm - GPU Latency Prediction ====================

class GPUModel(str, Enum):
    """Supported GPU models for latency prediction."""
    L40S = "L40S"
    RTX4090 = "RTX4090"


class PredictLatencyRequest(BaseModel):
    """Request body for /predict-latency endpoint. Supports up to 100K concurrent requests."""
    prompt_tokens: int = Field(..., gt=0, le=100000, description="Number of input prompt tokens")
    gpu_model: GPUModel = Field(..., description="GPU model to use for prediction")
    output_tokens: int = Field(default=512, description="Number of output tokens (default: 512)")
    concurrency: int = Field(default=1, ge=1, le=100000, description="Number of concurrent requests")
    
    class Config:
        json_schema_extra = {
            "example": {
                "prompt_tokens": 1000,
                "gpu_model": "L40S",
                "output_tokens": 512,
                "concurrency": 1
            }
        }


class PredictLatencyResponse(BaseModel):
    """Response body for /predict-latency endpoint."""
    success: bool
    gpu_model: str
    prompt_tokens: int
    output_tokens: int
    concurrency: int
    predicted_latency_ms: float = Field(..., description="Predicted latency in milliseconds")
    predicted_latency_seconds: float = Field(..., description="Predicted latency in seconds")
    message: str = ""


# ==================== Token Counting ====================

class CountTokensRequest(BaseModel):
    """Request body for /count-tokens endpoint."""
    text: str = Field(..., min_length=1, max_length=500000, description="Text to count tokens for")
    
    class Config:
        json_schema_extra = {
            "example": {
                "text": "Merhaba, bu bir test metnidir."
            }
        }


class CountTokensResponse(BaseModel):
    """Response body for /count-tokens endpoint."""
    success: bool
    text_length: int = Field(..., description="Character count of input text")
    token_count: int = Field(..., description="Token count using Mistral tokenizer")
    tokenizer: str = Field(default="mistral", description="Tokenizer used")
    message: str = ""
