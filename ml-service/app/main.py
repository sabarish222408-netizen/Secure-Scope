"""FastAPI endpoints for model health and URL-text predictions."""

from urllib.parse import urlsplit
from typing import Literal

from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, ConfigDict, Field, field_validator

from app.predictor import (
    MODEL_ARTIFACT_PATH,
    ModelUnavailableError,
    PredictionResult,
    predict_url,
)

MAX_URL_LENGTH = 2048


class PredictionRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    url: str = Field(min_length=1, max_length=MAX_URL_LENGTH)

    @field_validator("url")
    @classmethod
    def validate_http_url(cls, value: str) -> str:
        if any(ord(character) <= 0x20 or ord(character) == 0x7F for character in value):
            raise ValueError("URL must not contain whitespace or control characters.")

        try:
            parsed = urlsplit(value)
            hostname = parsed.hostname
            parsed.port
        except ValueError as error:
            raise ValueError("URL must be a valid HTTP or HTTPS URL.") from error

        if parsed.scheme.lower() not in {"http", "https"} or not hostname:
            raise ValueError("URL must be a valid HTTP or HTTPS URL.")
        return value


class PredictionResponse(BaseModel):
    risk_status: Literal["low_risk", "suspicious", "high_risk"]
    risk_score: int = Field(ge=0, le=100)
    prediction: Literal["phishing", "legitimate"]
    confidence: float = Field(ge=0, le=1)
    explanation: list[str]


app = FastAPI(
    title="SecureScope ML Service",
    description=(
        "URL-text-only phishing estimates. Submitted URLs are never visited "
        "or fetched by this service."
    ),
    version="0.2.0",
)


@app.get("/health")
def health_check() -> dict[str, str | bool]:
    model_available = MODEL_ARTIFACT_PATH.is_file()
    return {
        "status": "ok",
        "service": "securescope-ml",
        "model_status": "artifact_present" if model_available else "not_trained",
        "predict_enabled": model_available,
    }


@app.post("/predict", response_model=PredictionResponse)
def predict_url_endpoint(request: PredictionRequest) -> PredictionResult:
    try:
        return predict_url(request.url)
    except ModelUnavailableError as error:
        raise HTTPException(status_code=503, detail=str(error)) from error
