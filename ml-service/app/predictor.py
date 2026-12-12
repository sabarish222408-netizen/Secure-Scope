"""Load the local URL model and return URL-text-only predictions."""

import math
from functools import lru_cache
from pathlib import Path
from typing import Any, Literal, TypedDict

import joblib

MODEL_ARTIFACT_PATH = (
    Path(__file__).resolve().parents[1]
    / "models"
    / "url_tfidf_logreg.joblib"
)


class ModelUnavailableError(RuntimeError):
    """Raised when a usable trained model is not available."""


class PredictionResult(TypedDict):
    risk_status: Literal["low_risk", "suspicious", "high_risk"]
    risk_score: int
    prediction: Literal["phishing", "legitimate"]
    confidence: float
    explanation: list[str]


@lru_cache(maxsize=1)
def _load_model() -> Any:
    if not MODEL_ARTIFACT_PATH.is_file():
        raise ModelUnavailableError(
            "No trained URL model is available. Train a model from validated "
            "labeled data before requesting predictions."
        )

    model = joblib.load(MODEL_ARTIFACT_PATH)
    classes = getattr(model, "classes_", None)
    if (
        classes is None
        or set(classes) != {0, 1}
        or not callable(getattr(model, "predict", None))
        or not callable(getattr(model, "predict_proba", None))
    ):
        raise ModelUnavailableError(
            "The URL model artifact is not a compatible trained binary classifier."
        )
    return model


def predict_url(url: str) -> PredictionResult:
    model = _load_model()
    class_labels = [int(label) for label in model.classes_]
    probabilities = model.predict_proba([url])[0]
    predicted_label = int(model.predict([url])[0])

    if predicted_label not in class_labels:
        raise ModelUnavailableError("The URL model returned an unsupported class.")

    phishing_probability = float(probabilities[class_labels.index(1)])
    confidence = float(probabilities[class_labels.index(predicted_label)])
    if (
        not math.isfinite(phishing_probability)
        or not math.isfinite(confidence)
        or not 0 <= phishing_probability <= 1
        or not 0 <= confidence <= 1
    ):
        raise ModelUnavailableError("The URL model returned invalid probabilities.")

    risk_score = round(phishing_probability * 100)
    if risk_score >= 70:
        risk_status: Literal["low_risk", "suspicious", "high_risk"] = "high_risk"
    elif risk_score >= 35:
        risk_status = "suspicious"
    else:
        risk_status = "low_risk"

    prediction: Literal["phishing", "legitimate"] = (
        "phishing" if predicted_label == 1 else "legitimate"
    )
    return {
        "risk_status": risk_status,
        "risk_score": risk_score,
        "prediction": prediction,
        "confidence": confidence,
        "explanation": [
            f"The model classified the URL text as {prediction}.",
            "This is an estimate based on URL text only; the website was not visited or inspected.",
        ],
    }
