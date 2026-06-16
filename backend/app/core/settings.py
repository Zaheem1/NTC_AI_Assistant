from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    app_env: str = "dev"
    log_json: bool = True
    log_file: str = "./logs/ntc.log"
    # Use 127.0.0.1 (not localhost) on Windows to avoid IPv6 hangs. Or sqlite:///./ntc.db for dev.
    database_url: str = "postgresql+psycopg://ntc:ntc@127.0.0.1:5432/ntc"
    redis_url: str = "redis://localhost:6379/0"
    qdrant_url: str = "http://localhost:6333"
    qdrant_collection: str = "ntc_documents"

    upload_dir: str = "./uploads"
    max_upload_mb: int = 25

    jwt_secret_key: str = "change-me-in-production"
    jwt_algorithm: str = "HS256"
    jwt_access_token_minutes: int = 10080  # 7 days

    ollama_base_url: str | None = None
    ollama_model: str = "qwen2.5:3b"

    cors_origins: list[str] = [
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ]
