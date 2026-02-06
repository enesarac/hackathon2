"""Configuration and environment variables for AI Router."""
import os
from pathlib import Path
from typing import Optional
from dotenv import load_dotenv
from pydantic_settings import BaseSettings, SettingsConfigDict


# Get the directory where this config file is located
BASE_DIR = Path(__file__).resolve().parent

# Load .env file explicitly
env_path = BASE_DIR / ".env"
if env_path.exists():
    load_dotenv(dotenv_path=env_path, override=True)


class Settings(BaseSettings):
    """Application settings loaded from environment variables."""
    
    # API Keys
    openai_api_key: Optional[str] = None
    google_api_key: Optional[str] = None
    xai_api_key: Optional[str] = None
    openrouter_api_key: Optional[str] = None
    
    # Application settings
    app_name: str = "AI Router"
    debug: bool = True
    
    model_config = SettingsConfigDict(
        env_file=str(env_path),
        env_file_encoding="utf-8",
        extra="ignore",
        case_sensitive=False,
    )


settings = Settings()

# Debug: Print loaded keys (without showing full values)
if settings.debug:
    print(f"[Config] OpenAI API Key loaded: {bool(settings.openai_api_key)}")
    print(f"[Config] Google API Key loaded: {bool(settings.google_api_key)}")
    print(f"[Config] xAI API Key loaded: {bool(settings.xai_api_key)}")
