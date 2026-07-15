import litellm
from tenacity import retry, stop_after_attempt, wait_exponential
from typing import AsyncGenerator, Dict, Any, List, Optional
import os

from app.core.config import settings

class LLMService:
    def __init__(self, default_model: str = settings.DEFAULT_LLM_MODEL):
        self.default_model = default_model
        
        # Litellm config
        # By default litellm picks up keys from os.environ
        # e.g., GEMINI_API_KEY, GROQ_API_KEY, OPENAI_API_KEY

    @retry(stop=stop_after_attempt(3), wait=wait_exponential(multiplier=1, min=2, max=10))
    async def generate_response(self, messages: List[Dict[str, str]], model: Optional[str] = None) -> str:
        """
        Generate a non-streaming response.
        """
        target_model = model or self.default_model
        
        response = await litellm.acompletion(
            model=target_model,
            messages=messages,
        )
        return response.choices[0].message.content

    @retry(stop=stop_after_attempt(3), wait=wait_exponential(multiplier=1, min=2, max=10))
    async def stream_response(self, messages: List[Dict[str, str]], model: Optional[str] = None) -> AsyncGenerator[str, None]:
        """
        Generate a streaming response.
        Yields text chunks.
        """
        target_model = model or self.default_model
        
        response = await litellm.acompletion(
            model=target_model,
            messages=messages,
            stream=True
        )
        
        async for chunk in response:
            if chunk.choices and chunk.choices[0].delta and chunk.choices[0].delta.content:
                yield chunk.choices[0].delta.content

llm_service = LLMService()
