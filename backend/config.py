
import os
from dotenv import load_dotenv
from pathlib import Path

ROOT_DIR = Path(__file__).parent.parent
load_dotenv(ROOT_DIR / ".env")


class Config:
    """Centralized configuration for the backend."""
    
    GEMINI_API_KEY: str = os.getenv("GEMINI_API_KEY", "")
    GEMINI_MODEL: str = os.getenv("GEMINI_MODEL", "gemini-2.5-flash")
    
    HOST: str = os.getenv("HOST", "0.0.0.0")
    PORT: int = int(os.getenv("PORT", "8000"))
    
    WORKFLOWS_DIR: Path = Path(__file__).parent / "workflows"
    
    @classmethod
    def validate(cls) -> None:
        """Validate required configuration values."""
        if not cls.GEMINI_API_KEY:
            raise ValueError(
                "GEMINI_API_KEY not found. Please set it in the .env file at the project root."
            )
    
    @classmethod
    def ensure_dirs(cls) -> None:
        """Ensure required directories exist."""
        cls.WORKFLOWS_DIR.mkdir(parents=True, exist_ok=True)


config = Config()
