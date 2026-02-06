"""LLM Model definitions and pricing information with task categorization."""
from dataclasses import dataclass, field
from enum import Enum
from typing import Dict, List, Optional


class QualityLevel(str, Enum):
    """Quality level preference for model selection."""
    LOW = "low"
    MEDIUM = "medium"
    HIGH = "high"


class Provider(str, Enum):
    """LLM Provider enumeration."""
    OPENAI = "openai"
    GOOGLE = "google"
    XAI = "xai"


class TaskType(str, Enum):
    """Task types for model categorization."""
    CODING = "coding"
    TEXT_GENERATION = "text_generation"
    QA = "qa"
    TRANSLATION = "translation"
    SUMMARIZATION = "summarization"
    COMPLEX_ANALYSIS = "complex_analysis"
    REASONING = "reasoning"
    CREATIVE_WRITING = "creative_writing"
    SIMPLE_CODING = "simple_coding"
    LONG_CONTEXT = "long_context"
    MULTIMODAL = "multimodal"


@dataclass
class ModelInfo:
    """Information about an LLM model."""
    id: str
    name: str
    provider: Provider
    input_price_per_1m: float  # Price per 1M input tokens in USD
    output_price_per_1m: float  # Price per 1M output tokens in USD
    quality_score: int  # 1-10 scale
    context_window: int
    description: str
    task_types: List[str] = field(default_factory=list)  # Supported task types
    
    @property
    def avg_price_per_1m(self) -> float:
        """Average price per 1M tokens (input + output)."""
        return (self.input_price_per_1m + self.output_price_per_1m) / 2


# Model catalog with pricing and task types
MODEL_CATALOG: Dict[str, ModelInfo] = {
    # OpenAI Models
    "gpt-4o": ModelInfo(
        id="gpt-4o",
        name="GPT-4o",
        provider=Provider.OPENAI,
        input_price_per_1m=5.0,
        output_price_per_1m=15.0,
        quality_score=9,
        context_window=128000,
        description="OpenAI's most capable multimodal model",
        task_types=["coding", "complex_analysis", "text_generation", "translation", "reasoning", "creative_writing"]
    ),
    "gpt-4o-mini": ModelInfo(
        id="gpt-4o-mini",
        name="GPT-4o Mini",
        provider=Provider.OPENAI,
        input_price_per_1m=0.15,
        output_price_per_1m=0.60,
        quality_score=7,
        context_window=128000,
        description="Affordable, fast GPT-4 variant",
        task_types=["coding", "text_generation", "qa", "translation", "summarization", "simple_coding"]
    ),
    "gpt-3.5-turbo": ModelInfo(
        id="gpt-3.5-turbo",
        name="GPT-3.5 Turbo",
        provider=Provider.OPENAI,
        input_price_per_1m=0.50,
        output_price_per_1m=1.50,
        quality_score=6,
        context_window=16385,
        description="Fast and cost-effective for simpler tasks",
        task_types=["qa", "simple_coding", "text_generation", "summarization"]
    ),
    
    # Google Gemini Models (using -latest aliases for free tier compatibility)
    "gemini-pro-latest": ModelInfo(
        id="gemini-pro-latest",
        name="Gemini Pro (Latest)",
        provider=Provider.GOOGLE,
        input_price_per_1m=0.0,  # Free tier
        output_price_per_1m=0.0,  # Free tier
        quality_score=9,
        context_window=2097152,
        description="Google's most capable free model with massive context",
        task_types=["coding", "complex_analysis", "long_context", "text_generation", "multimodal", "reasoning"]
    ),
    "gemini-flash-latest": ModelInfo(
        id="gemini-flash-latest",
        name="Gemini Flash (Latest)",
        provider=Provider.GOOGLE,
        input_price_per_1m=0.0,  # Free tier
        output_price_per_1m=0.0,  # Free tier
        quality_score=8,
        context_window=1048576,
        description="Fast and free Gemini model, auto-updates to latest version",
        task_types=["coding", "text_generation", "qa", "translation", "summarization", "reasoning", "simple_coding"]
    ),
    
    # xAI Grok Models
    "grok-2": ModelInfo(
        id="grok-2",
        name="Grok 2",
        provider=Provider.XAI,
        input_price_per_1m=2.0,
        output_price_per_1m=10.0,
        quality_score=8,
        context_window=131072,
        description="xAI's flagship model with real-time knowledge",
        task_types=["text_generation", "qa", "reasoning", "creative_writing", "complex_analysis"]
    ),
    "grok-3": ModelInfo(
        id="grok-3",
        name="Grok 3",
        provider=Provider.XAI,
        input_price_per_1m=5.0,
        output_price_per_1m=15.0,
        quality_score=9,
        context_window=131072,
        description="xAI's latest flagship model",
        task_types=["coding", "complex_analysis", "text_generation", "reasoning", "creative_writing"]
    ),
}


# Task type recommendations mapping (using free tier Gemini models)
TASK_TYPE_RECOMMENDATIONS = {
    "coding": {
        "best": ["gpt-4o", "gemini-pro-latest", "grok-3"],
        "budget": ["gemini-flash-latest", "gpt-4o-mini"],
        "description": "Code generation, debugging, algorithms"
    },
    "text_generation": {
        "best": ["gpt-4o", "grok-3", "gemini-pro-latest"],
        "budget": ["gemini-flash-latest", "gpt-4o-mini"],
        "description": "Article writing, blog posts, content creation"
    },
    "qa": {
        "best": ["gpt-4o-mini", "gemini-flash-latest"],
        "budget": ["gemini-flash-latest", "gpt-3.5-turbo"],
        "description": "Simple questions, factual answers"
    },
    "translation": {
        "best": ["gpt-4o", "gemini-flash-latest"],
        "budget": ["gemini-flash-latest", "gpt-4o-mini"],
        "description": "Language translation"
    },
    "summarization": {
        "best": ["gemini-flash-latest", "gpt-4o-mini"],
        "budget": ["gemini-flash-latest", "gpt-3.5-turbo"],
        "description": "Text summarization"
    },
    "complex_analysis": {
        "best": ["gpt-4o", "gemini-pro-latest", "grok-3"],
        "budget": ["gemini-flash-latest", "grok-2"],
        "description": "Data analysis, research, deep reasoning"
    },
    "reasoning": {
        "best": ["gpt-4o", "grok-3", "gemini-pro-latest"],
        "budget": ["gemini-flash-latest", "grok-2"],
        "description": "Logical reasoning, problem solving"
    },
    "creative_writing": {
        "best": ["grok-3", "grok-2", "gpt-4o"],
        "budget": ["gpt-4o-mini", "gemini-flash-latest"],
        "description": "Stories, poems, creative content"
    },
    "simple_coding": {
        "best": ["gpt-4o-mini", "gemini-flash-latest"],
        "budget": ["gemini-flash-latest", "gpt-3.5-turbo"],
        "description": "Simple scripts, basic code tasks"
    },
    "long_context": {
        "best": ["gemini-pro-latest", "gemini-flash-latest"],
        "budget": ["gemini-flash-latest", "gpt-4o-mini"],
        "description": "Processing very long documents"
    },
}


def get_models_by_quality(quality: QualityLevel) -> List[ModelInfo]:
    """Get models suitable for a quality level."""
    quality_thresholds = {
        QualityLevel.LOW: (0, 6),
        QualityLevel.MEDIUM: (6, 8),
        QualityLevel.HIGH: (8, 10),
    }
    min_score, max_score = quality_thresholds[quality]
    return [
        model for model in MODEL_CATALOG.values()
        if min_score <= model.quality_score <= max_score
    ]


def get_models_by_task_type(task_type: str) -> List[ModelInfo]:
    """Get models that support a specific task type."""
    return [
        model for model in MODEL_CATALOG.values()
        if task_type in model.task_types
    ]


def get_models_by_budget(max_budget_usd: float, estimated_tokens: int) -> List[ModelInfo]:
    """Get models that fit within a budget for estimated token usage."""
    suitable = []
    for model in MODEL_CATALOG.values():
        estimated_cost = estimate_cost(model, estimated_tokens, estimated_tokens)
        if estimated_cost <= max_budget_usd:
            suitable.append(model)
    return sorted(suitable, key=lambda m: m.quality_score, reverse=True)


def estimate_tokens(text: str) -> int:
    """Estimate number of tokens in a text.
    
    Uses a simple heuristic: ~4 characters per token for English,
    ~2-3 characters for other languages.
    """
    # Count words and characters
    words = len(text.split())
    chars = len(text)
    
    # Hybrid estimation: average of word-based and char-based
    word_based = int(words * 1.3)  # ~1.3 tokens per word
    char_based = chars // 4  # ~4 chars per token
    
    return max((word_based + char_based) // 2, 1)


def estimate_cost(model: ModelInfo, input_tokens: int, output_tokens: int) -> float:
    """Estimate cost for a request in USD."""
    input_cost = (input_tokens / 1_000_000) * model.input_price_per_1m
    output_cost = (output_tokens / 1_000_000) * model.output_price_per_1m
    return input_cost + output_cost


def get_all_models() -> List[Dict]:
    """Get all models as a list of dictionaries."""
    return [
        {
            "id": model.id,
            "name": model.name,
            "provider": model.provider.value,
            "input_price_per_1m": model.input_price_per_1m,
            "output_price_per_1m": model.output_price_per_1m,
            "quality_score": model.quality_score,
            "context_window": model.context_window,
            "description": model.description,
            "task_types": model.task_types,
        }
        for model in MODEL_CATALOG.values()
    ]
