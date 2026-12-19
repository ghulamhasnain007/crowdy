import math
from functools import lru_cache

from pydantic import Field, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Config(BaseSettings):
    """Deployment configuration (secrets and wiring). Business rules live in the Settings table."""

    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    database_url: str = "postgresql+psycopg://localhost/leadcrm"
    cors_origins: str = "http://localhost:5173,http://localhost:3000"
    public_app_url: str = "http://localhost:5173"

    jwt_secret: str = "change-me"
    jwt_minutes: int = 480
    admin_email: str = ""
    admin_password: str = ""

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
    job_poll_interval_seconds: int = Field(default=2, gt=0)
    retry_interval_minutes: int = Field(default=2, ge=0)
    max_retries: int = Field(default=3, ge=0)
    retry_backoff_seconds: int = Field(default=60, ge=0)
    stale_processing_minutes: int = Field(default=10, gt=0)
    notify_retry_delays: str = "1,3,9"  # seconds between delivery attempts

    @field_validator("notify_retry_delays")
    @classmethod
    def validate_notify_retry_delays(cls, value: str) -> str:
        try:
            delays = [float(item.strip()) for item in value.split(",") if item.strip()]
        except ValueError as exc:
            raise ValueError("notify_retry_delays must contain comma-separated numbers") from exc
        if any(not math.isfinite(delay) or delay < 0 for delay in delays):
            raise ValueError("notify_retry_delays must contain non-negative finite numbers")
        return value


@lru_cache
def get_config() -> Config:
    return Config()
