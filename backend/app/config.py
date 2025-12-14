"""
Application Configuration
"""
from pydantic_settings import BaseSettings
from typing import List


class Settings(BaseSettings):
    """Application settings"""
    
    # Qdrant Configuration
    QDRANT_URL: str = "http://localhost:6333"
    QDRANT_API_KEY: str = ""
    
    # Gemini API Configuration
    GEMINI_API_KEY: str = ""
    
    # Freepik API Configuration
    FREEPIK_API_KEY: str = ""
    
    # Database Configuration - Use SQLite for local dev, PostgreSQL for Docker
    DATABASE_URL: str = "sqlite:///./marketing_ai.db"
    
    # Security
    SECRET_KEY: str = "your-secret-key-change-in-production"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 30
    
    # Server Configuration
    HOST: str = "0.0.0.0"
    PORT: int = 8000
    
    # CORS
    CORS_ORIGINS: List[str] = ["http://localhost:3000", "http://localhost:3001"]
    
    # Application Settings
    EMBEDDING_MODEL: str = "models/text-embedding-004"
    TEXT_GENERATION_MODEL: str = "gemini-2.0-flash"
    IMAGE_GENERATION_MODEL: str = "gemini-2.5-flash-image"
    VECTOR_SIZE: int = 768
    
    class Config:
        env_file = ".env"
        case_sensitive = True


settings = Settings()

