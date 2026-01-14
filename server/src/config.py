"""Configuration settings for the application."""
from pydantic_settings import BaseSettings
from typing import List


class Settings(BaseSettings):
    """Application settings loaded from environment variables."""
    
    # Server
    port: int = 8000
    host: str = "0.0.0.0"
    environment: str = "development"
    
    # LLM
    openai_api_key: str = ""
    anthropic_api_key: str = ""
    llm_provider: str = "openai"  # openai or anthropic
    llm_model: str = "gpt-3.5-turbo"  # Use gpt-3.5-turbo for free tier, gpt-4-turbo-preview for better accuracy
    
    # File Upload
    max_file_size: int = 10 * 1024 * 1024  # 10MB
    upload_dir: str = "./uploads"
    temp_dir: str = "./temp"
    
    # OCR
    tesseract_cmd: str = "/usr/bin/tesseract"
    
    # CORS
    allowed_origins: List[str] = ["http://localhost:5173", "http://localhost:3000", "http://localhost:8080"]
    allow_credentials: bool = True
    
    # API
    api_prefix: str = "/api"
    api_version: str = "v1"
    
    class Config:
        env_file = ".env"
        case_sensitive = False


settings = Settings()

