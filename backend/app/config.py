from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Config(BaseSettings):
    """Deployment configuration (secrets and wiring). Business rules live in the Settings table."""

    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    database_url: str = "sqlite:///./dev.db"
    auto_create_tables: bool = True  # auto-initializes tables on cloud startup if not present
    cors_origins: str = "http://localhost:5173,http://localhost:3000"
    public_app_url: str = "http://localhost:5173"

    jwt_secret: str = "change-me"
    jwt_minutes: int = 480
    admin_email: str = ""
    admin_password: str = ""

    # Webhook route for external form tools (e.g. Fillout). Disabled while the token is empty.
    intake_webhook_token: str = ""
    public_rate_limit_per_minute: int = 10
    max_upload_mb: int = 25

    storage_dir: str = "./storage"

    ai_provider: str = "fake"  # gemini | fake
    gemini_api_key: str = ""
    gemini_model: str = "gemini-2.5-flash"  # verify the current Flash vision model name in Google AI Studio

    email_provider: str = "console"  # console | smtp
    smtp_host: str = ""
    smtp_port: int = 587
    smtp_user: str = ""
    smtp_password: str = ""
    smtp_from: str = ""

    whatsapp_provider: str = "console"  # console | twilio
    twilio_account_sid: str = ""
    twilio_auth_token: str = ""
    twilio_whatsapp_from: str = "+14155238886"  # Twilio sandbox number

    scheduler_enabled: bool = True
    retry_interval_minutes: int = 2
    max_retries: int = 3
    retry_backoff_seconds: int = 60
    stale_processing_minutes: int = 10
    notify_retry_delays: str = "1,3,9"  # seconds between delivery attempts


@lru_cache
def get_config() -> Config:
    return Config()
