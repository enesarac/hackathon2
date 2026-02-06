"""LangChain-based intelligent router for LLM selection."""
import json
from typing import Optional, Tuple, List
from langchain_core.prompts import ChatPromptTemplate
from langchain_core.output_parsers import JsonOutputParser
from langchain_google_genai import ChatGoogleGenerativeAI
from langchain_openai import ChatOpenAI

from models import (
    MODEL_CATALOG, 
    ModelInfo, 
    QualityLevel, 
    estimate_tokens, 
    estimate_cost,
    get_all_models,
    TASK_TYPE_RECOMMENDATIONS,
)
from config import settings


ROUTER_SYSTEM_PROMPT = """Sen akıllı bir AI model yönlendiricisisin. Ana hedefin, kullanıcının gereksinimlerini karşılayan en MALİYET-ETKİLİ modeli seçmek ve bütçe içinde kalmaktır.

Mevcut Modeller:
{models_info}

Kullanıcı İsteği Analizi:
- Prompt: {user_prompt}
- Maksimum Bütçe: ${max_budget} USD (KRİTİK KISIT - ASLA AŞMA)
- Kalite Tercihi: {quality_preference}
- Tahmini Girdi Token'ları: {input_tokens}

ADIM 1 - Görev Tipi Tespiti (prompt'u analiz et):
1. **coding**: Python/JavaScript/Kod üretimi, hata ayıklama, algoritmalar
   → En İyi: GPT-4o, Gemini Pro, Grok 3
   → Bütçe: Gemini Flash, GPT-4o-mini

2. **text_generation**: Makale yazımı, blog yazıları, içerik oluşturma
   → En İyi: GPT-4o, Grok, Gemini Pro
   → Bütçe: Gemini Flash, GPT-4o-mini

3. **qa**: Basit sorular, gerçek cevaplar
   → En İyi: GPT-4o-mini, Gemini Flash (en ucuz)

4. **translation**: Dil çevirisi
   → En İyi: Gemini Flash, GPT-4o-mini

5. **summarization**: Metin özetleme
   → En İyi: Gemini Flash, GPT-3.5-turbo

6. **complex_analysis**: Veri analizi, araştırma, derin mantık
   → En İyi: GPT-4o, Gemini Pro, Grok 3

7. **reasoning**: Mantıksal düşünme, problem çözme
   → En İyi: GPT-4o, Grok 3

8. **creative_writing**: Hikayeler, şiirler, yaratıcı içerik
   → En İyi: Grok 3, GPT-4o

9. **simple_coding**: Basit scriptler, temel kod görevleri
   → En İyi: GPT-4o-mini, Gemini Flash

ADIM 2 - Seçim Süreci (öncelik sırasına göre):
1. **ÖNCE BÜTÇE**: ${max_budget} bütçesine uyan tüm modelleri bul
2. **GÖREV UYUMU**: Tespit edilen görev tipini destekleyen modelleri filtrele
3. **KALİTE UYUMU**: Bütçe içinde, kalite tercihine uygun olanı seç
4. **MALİYET OPTİMİZASYONU**: Birden fazla model uygunsa, gereksinimleri karşılayan EN UCUZ olanı seç

Tahmini maliyet hesaplama:
- Tahmini Maliyet = (Girdi Token / 1,000,000 × Girdi Fiyatı) + (Çıktı Token / 1,000,000 × Çıktı Fiyatı)
- Çıktı token'ları tipik olarak = Girdi Token × 1.5 ile 2.0 arası

JSON formatında cevap ver (İNGİLİZCE alanlar, ama reasoning TÜRKÇE):
{{
    "selected_model_id": "model_id",
    "detected_task_type": "coding|text_generation|qa|translation|summarization|complex_analysis|reasoning|creative_writing|simple_coding",
    "reasoning": "TÜRKÇE AÇIKLAMA: Neden bu model: görev uyumu, maliyet detayı, kalite uyumu",
    "estimated_input_tokens": number,
    "estimated_output_tokens": number,
    "estimated_cost_usd": number,
    "confidence_score": 0.0-1.0
}}

KRİTİK KURALLAR:
- ASLA bütçeyi aşan bir model seçme
- Hiçbir model bütçeye uymuyorsa, EN UCUZ modeli seç ve bütçenin neden yetersiz olduğunu açıkla
- Maliyet verimliliğine öncelik ver: Aynı kalite? Daha ucuz olanı seç!
- Basit görevler için (qa, summarization), HER ZAMAN daha ucuz modelleri tercih et (Gemini Flash, GPT-4o-mini)
- Pahalı modelleri (GPT-4o, Gemini Pro, Grok 3) sadece prompt karmaşıklığı gerektirdiğinde kullan
"""


class AIRouter:
    """Intelligent router that selects the best LLM for a given request."""
    
    def __init__(self):
        """Initialize the router with the cheapest available decision-making LLM.
        
        No priority order - selects the cheapest router LLM from available APIs.
        """
        available_routers = []
        
        # Collect all available router LLMs with their costs
        if settings.google_api_key:
            available_routers.append({
                'llm': ChatGoogleGenerativeAI(
                    model="gemini-flash-latest",  # Free tier Gemini model
                    google_api_key=settings.google_api_key,
                    temperature=0.1,
                ),
                'cost_per_1m': 0.0,  # Free tier
                'name': 'Gemini Flash (Free)'
            })
        
        if settings.openai_api_key:
            available_routers.append({
                'llm': ChatOpenAI(
                    model="gpt-4o-mini",
                    api_key=settings.openai_api_key,
                    temperature=0.1,
                ),
                'cost_per_1m': 0.15,  # GPT-4o-mini input price
                'name': 'GPT-4o-mini'
            })
        
        if settings.xai_api_key:
            available_routers.append({
                'llm': ChatOpenAI(
                    model="grok-2",
                    api_key=settings.xai_api_key,
                    base_url="https://api.x.ai/v1",
                    temperature=0.1,
                ),
                'cost_per_1m': 2.0,  # Grok-2 input price
                'name': 'Grok-2'
            })
        
        # Select the CHEAPEST router LLM (no priority order)
        if available_routers:
            cheapest_router = min(available_routers, key=lambda x: x['cost_per_1m'])
            self.router_llm = cheapest_router['llm']
            self.router_name = cheapest_router['name']
            self.router_cost = cheapest_router['cost_per_1m']
            print(f"[Router] Using {cheapest_router['name']} as router LLM (${cheapest_router['cost_per_1m']}/1M tokens)")
        else:
            self.router_llm = None
            self.router_name = None
            self.router_cost = 0
            print("[Router] No API keys configured, using rule-based selection")
    
    def _get_models_info_str(self) -> str:
        """Format model information with task types and cost emphasis."""
        lines = []
        for model in MODEL_CATALOG.values():
            task_str = ", ".join(model.task_types) if model.task_types else "general"
            # Calculate example cost for 1000 input + 1500 output tokens
            example_cost = estimate_cost(model, 1000, 1500)
            lines.append(
                f"- {model.id}: {model.name} ({model.provider.value})\n"
                f"  💰 Cost: ${model.input_price_per_1m}/1M input, ${model.output_price_per_1m}/1M output\n"
                f"  📊 Quality: {model.quality_score}/10 | Example (1K+1.5K tokens): ${example_cost:.6f}\n"
                f"  🎯 Tasks: {task_str}\n"
                f"  📝 {model.description}"
            )
        return "\n".join(lines)
    
    async def select_model(
        self,
        user_prompt: str,
        max_budget: float,
        quality_preference: QualityLevel,
    ) -> Tuple[ModelInfo, dict]:
        """
        Select the best model for a given request.
        
        Returns:
            Tuple of (selected ModelInfo, analysis details dict)
        """
        input_tokens = estimate_tokens(user_prompt)
        
        # If no router LLM available, use rule-based selection
        if not self.router_llm:
            return self._rule_based_selection(
                user_prompt, max_budget, quality_preference, input_tokens
            )
        
        # Use LLM-based intelligent selection
        prompt = ChatPromptTemplate.from_messages([
            ("system", ROUTER_SYSTEM_PROMPT),
            ("human", "Please analyze and select the best model for this request."),
        ])
        
        chain = prompt | self.router_llm | JsonOutputParser()
        
        try:
            result = await chain.ainvoke({
                "models_info": self._get_models_info_str(),
                "user_prompt": user_prompt[:500],  # Truncate for router
                "max_budget": max_budget,
                "quality_preference": quality_preference.value,
                "input_tokens": input_tokens,
            })
            
            model_id = result.get("selected_model_id", "gpt-4o-mini")
            if model_id not in MODEL_CATALOG:
                model_id = "gpt-4o-mini"
            
            selected_model = MODEL_CATALOG[model_id]
            
            # Calculate actual cost estimate
            est_output_tokens = result.get("estimated_output_tokens", input_tokens * 2)
            estimated_cost_val = estimate_cost(selected_model, input_tokens, est_output_tokens)
            
            analysis = {
                "reasoning": result.get("reasoning", "Model selected based on requirements"),
                "detected_task_type": result.get("detected_task_type", "general"),
                "estimated_input_tokens": input_tokens,
                "estimated_output_tokens": est_output_tokens,
                "estimated_cost_usd": round(estimated_cost_val, 6),
                "confidence_score": result.get("confidence_score", 0.8),
                "selection_method": "llm_based",
                "router_used": self.router_name,
            }
            
            return selected_model, analysis
            
        except Exception as e:
            # Fallback to rule-based selection
            print(f"LLM router error: {e}, falling back to rule-based")
            return self._rule_based_selection(
                user_prompt, max_budget, quality_preference, input_tokens
            )
    
    def _detect_task_type(self, prompt: str) -> str:
        """Simple rule-based task type detection."""
        prompt_lower = prompt.lower()
        
        # Coding keywords
        coding_keywords = ['code', 'function', 'class', 'algorithm', 'debug', 'python', 
                         'javascript', 'programming', 'implement', 'fix bug', 'error']
        if any(kw in prompt_lower for kw in coding_keywords):
            # Check if complex or simple
            complex_keywords = ['complex', 'algorithm', 'architecture', 'design pattern', 'optimize']
            if any(kw in prompt_lower for kw in complex_keywords):
                return "coding"
            return "simple_coding"
        
        # Translation keywords
        translation_keywords = ['translate', 'translation', 'çevir', 'dile çevir']
        if any(kw in prompt_lower for kw in translation_keywords):
            return "translation"
        
        # Summarization keywords
        summary_keywords = ['summarize', 'summary', 'özet', 'kısalt', 'brief']
        if any(kw in prompt_lower for kw in summary_keywords):
            return "summarization"
        
        # Creative writing keywords
        creative_keywords = ['story', 'poem', 'creative', 'write a', 'yaratıcı', 'hikaye']
        if any(kw in prompt_lower for kw in creative_keywords):
            return "creative_writing"
        
        # Analysis keywords
        analysis_keywords = ['analyze', 'analysis', 'research', 'compare', 'evaluate', 'analiz']
        if any(kw in prompt_lower for kw in analysis_keywords):
            return "complex_analysis"
        
        # Reasoning keywords
        reasoning_keywords = ['why', 'explain', 'reason', 'logic', 'think', 'problem solving']
        if any(kw in prompt_lower for kw in reasoning_keywords):
            return "reasoning"
        
        # Q&A pattern (short questions)
        if prompt_lower.startswith(('what', 'who', 'when', 'where', 'how', 'is ', 'are ', 'do ', 'does ')):
            if len(prompt) < 200:  # Short question
                return "qa"
        
        # Default to text generation
        return "text_generation"
    
    def _rule_based_selection(
        self,
        user_prompt: str,
        max_budget: float,
        quality_preference: QualityLevel,
        input_tokens: int,
    ) -> Tuple[ModelInfo, dict]:
        """Fallback rule-based model selection with task type detection."""
        
        # Estimate output tokens (typically 1.5-2x input for most tasks)
        est_output_tokens = int(input_tokens * 1.5)
        
        # Detect task type
        detected_task = self._detect_task_type(user_prompt)
        
        # Quality to minimum score mapping
        quality_min_scores = {
            QualityLevel.LOW: 5,
            QualityLevel.MEDIUM: 6,
            QualityLevel.HIGH: 8,
        }
        min_quality = quality_min_scores[quality_preference]
        
        # Find models that:
        # 1. Support the detected task type
        # 2. Meet quality requirements
        # 3. Fit within budget
        candidates = []
        for model in MODEL_CATALOG.values():
            # Check task type compatibility
            if detected_task in model.task_types or not model.task_types:
                if model.quality_score >= min_quality:
                    cost = estimate_cost(model, input_tokens, est_output_tokens)
                    if cost <= max_budget:
                        candidates.append((model, cost))
        
        # If no candidates with task match, try without task filter
        if not candidates:
            for model in MODEL_CATALOG.values():
                if model.quality_score >= min_quality:
                    cost = estimate_cost(model, input_tokens, est_output_tokens)
                    if cost <= max_budget:
                        candidates.append((model, cost))
        
        # If still no candidates, get cheapest model
        if not candidates:
            all_models = list(MODEL_CATALOG.values())
            cheapest = min(all_models, key=lambda m: estimate_cost(m, input_tokens, est_output_tokens))
            cost = estimate_cost(cheapest, input_tokens, est_output_tokens)
            candidates = [(cheapest, cost)]
            reasoning = f"Budget constraint too tight (${max_budget}), selected cheapest model: {cheapest.name}. Estimated cost: ${cost:.6f}"
        else:
            # Sort by: CHEAPEST first (cost optimization), then by quality if same cost
            candidates.sort(key=lambda x: (x[1], -x[0].quality_score))
            reasoning = f"Selected based on task ({detected_task}), quality ({quality_preference.value}), and budget (${max_budget}). Cheapest suitable option."
        
        selected_model, estimated_cost_val = candidates[0]
        
        analysis = {
            "reasoning": reasoning,
            "detected_task_type": detected_task,
            "estimated_input_tokens": input_tokens,
            "estimated_output_tokens": est_output_tokens,
            "estimated_cost_usd": round(estimated_cost_val, 6),
            "confidence_score": 0.7,
            "selection_method": "rule_based",
            "router_used": "rule_engine",
        }
        
        return selected_model, analysis


# Global router instance
router = AIRouter()
