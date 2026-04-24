from pydantic_settings import BaseSettings
from pydantic import Field


class Settings(BaseSettings):
    # Anthropic
    anthropic_api_key: str = Field(..., env="ANTHROPIC_API_KEY")
    ai_model: str = Field("claude-sonnet-4-6", env="AI_MODEL")
    ai_max_tokens: int = Field(4096, env="AI_MAX_TOKENS")

    # Recruitee
    recruitee_api_token: str = Field("mock", env="RECRUITEE_API_TOKEN")
    recruitee_company_id: str = Field("mock", env="RECRUITEE_COMPANY_ID")
    recruitee_base_url: str = "https://api.recruitee.com/c"
    recruitee_use_mock: bool = Field(True, env="RECRUITEE_USE_MOCK")

    # Optionele integraties
    power_automate_webhook_url: str | None = Field(None, env="POWER_AUTOMATE_WEBHOOK_URL")
    agency_intake_webhook_secret: str | None = Field(None, env="AGENCY_INTAKE_WEBHOOK_SECRET")

    # Logging
    log_level: str = Field("INFO", env="LOG_LEVEL")

    model_config = {"env_file": ".env", "env_file_encoding": "utf-8"}

    @property
    def recruitee_api_url(self) -> str:
        return f"{self.recruitee_base_url}/{self.recruitee_company_id}"


settings = Settings()
