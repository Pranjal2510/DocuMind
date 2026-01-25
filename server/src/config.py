"""Configuration settings for the application."""
import os
import platform
from pydantic_settings import BaseSettings
from typing import List


def get_default_tesseract_path() -> str:
    """Get default Tesseract path based on OS."""
    if platform.system() == "Windows":
        # Common Windows installation paths
        possible_paths = [
            r"C:\Program Files\Tesseract-OCR\tesseract.exe",
            r"C:\Program Files (x86)\Tesseract-OCR\tesseract.exe",
        ]
        for path in possible_paths:
            if os.path.exists(path):
                return path
        return possible_paths[0]  # Default Windows path
    else:
        return "/usr/bin/tesseract"  # Linux/Mac default


class Settings(BaseSettings):
    """Application settings loaded from environment variables."""
    
    # Server
    port: int = 8000
    host: str = "0.0.0.0"
    environment: str = "development"
    
    # LLM
    openai_api_key: str = ""
    anthropic_api_key: str = ""
    gemini_api_key: str = ""
    llm_provider: str = "openai"  # openai, anthropic, or gemini
    llm_model: str = "gpt-3.5-turbo"  # gpt-3.5-turbo, claude-3-haiku, gemini-1.5-flash
    
    # File Upload
    max_file_size: int = 10 * 1024 * 1024  # 10MB
    upload_dir: str = "./uploads"
    temp_dir: str = "./temp"
    
    # OCR
    tesseract_cmd: str = get_default_tesseract_path()

    # MongoDB (Atlas)
    mongodb_uri: str = ""
    mongodb_db: str = "documind"
    mongodb_collection: str = "processed_documents"
    
    # CORS
    allowed_origins: List[str] = ["http://localhost:5173", "http://localhost:3000", "http://localhost:8080"]
    allow_credentials: bool = True
    
    # API
    api_prefix: str = "/api"
    api_version: str = "v1"
    
    # Firebase
    firebase_service_account_path: str = "firebase-service-account.json"
    firebase_project_id: str = ""
    
    class Config:
        env_file = ".env"
        case_sensitive = False


settings = Settings()

