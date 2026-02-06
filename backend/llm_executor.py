"""LLM execution module for running prompts on selected models."""
from typing import AsyncGenerator, Optional
from langchain_core.messages import HumanMessage, SystemMessage
from langchain_google_genai import ChatGoogleGenerativeAI
from langchain_openai import ChatOpenAI

from models import ModelInfo, Provider, MODEL_CATALOG
from config import settings


class LLMExecutor:
    """Executes prompts on selected LLM models."""
    
    def __init__(self):
        """Initialize LLM clients for each provider."""
        self._clients = {}
    
    def _get_client(self, model: ModelInfo):
        """Get or create a LangChain client for the model."""
        cache_key = f"{model.provider.value}_{model.id}"
        
        if cache_key not in self._clients:
            if model.provider == Provider.OPENAI:
                if not settings.openai_api_key:
                    raise ValueError("OpenAI API key not configured")
                self._clients[cache_key] = ChatOpenAI(
                    model=model.id,
                    api_key=settings.openai_api_key,
                    temperature=0.7,
                )
            
            elif model.provider == Provider.GOOGLE:
                if not settings.google_api_key:
                    raise ValueError("Google API key not configured")
                self._clients[cache_key] = ChatGoogleGenerativeAI(
                    model=model.id,
                    google_api_key=settings.google_api_key,
                    temperature=0.7,
                )
            
            elif model.provider == Provider.XAI:
                if not settings.xai_api_key:
                    raise ValueError("xAI API key not configured")
                # Grok uses OpenAI-compatible API
                self._clients[cache_key] = ChatOpenAI(
                    model=model.id,
                    api_key=settings.xai_api_key,
                    base_url="https://api.x.ai/v1",
                    temperature=0.7,
                )
            
            else:
                raise ValueError(f"Unknown provider: {model.provider}")
        
        return self._clients[cache_key]
    
    async def execute(
        self,
        model_id: str,
        prompt: str,
        system_prompt: Optional[str] = None,
    ) -> str:
        """
        Execute a prompt on the specified model.
        
        Args:
            model_id: ID of the model to use
            prompt: User prompt to execute
            system_prompt: Optional system prompt
            
        Returns:
            Model response as string
        """
        if model_id not in MODEL_CATALOG:
            raise ValueError(f"Unknown model: {model_id}")
        
        model = MODEL_CATALOG[model_id]
        client = self._get_client(model)
        
        messages = []
        if system_prompt:
            messages.append(SystemMessage(content=system_prompt))
        messages.append(HumanMessage(content=prompt))
        
        response = await client.ainvoke(messages)
        return response.content
    
    async def execute_stream(
        self,
        model_id: str,
        prompt: str,
        system_prompt: Optional[str] = None,
    ) -> AsyncGenerator[str, None]:
        """
        Execute a prompt with streaming response.
        
        Yields:
            Chunks of the response as they arrive
        """
        if model_id not in MODEL_CATALOG:
            raise ValueError(f"Unknown model: {model_id}")
        
        model = MODEL_CATALOG[model_id]
        client = self._get_client(model)
        
        messages = []
        if system_prompt:
            messages.append(SystemMessage(content=system_prompt))
        messages.append(HumanMessage(content=prompt))
        
        async for chunk in client.astream(messages):
            if chunk.content:
                yield chunk.content


# Global executor instance
executor = LLMExecutor()
