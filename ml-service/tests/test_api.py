"""Tests for URL request validation and the unavailable-model API response."""

import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

from fastapi import HTTPException
from pydantic import ValidationError

from app.main import PredictionRequest, health_check, predict_url_endpoint
from app.predictor import ModelUnavailableError


class PredictionRequestTests(unittest.TestCase):
    def test_accepts_http_and_https_urls(self) -> None:
        self.assertEqual(
            PredictionRequest(url="https://example.com/path").url,
            "https://example.com/path",
        )
        self.assertEqual(
            PredictionRequest(url="http://example.com").url,
            "http://example.com",
        )

    def test_rejects_invalid_schemes_malformed_urls_and_overlong_values(self) -> None:
        for url in (
            "ftp://example.com/file",
            "https://",
            "https://example.com/\npath",
            "https://example.com/" + ("a" * 2048),
        ):
            with self.subTest(url=url[:40]):
                with self.assertRaises(ValidationError):
                    PredictionRequest(url=url)


class PredictionEndpointTests(unittest.TestCase):
    def test_health_reports_prediction_disabled_without_model(self) -> None:
        with tempfile.TemporaryDirectory() as temporary_directory:
            missing_model = Path(temporary_directory) / "missing.joblib"
            with patch("app.main.MODEL_ARTIFACT_PATH", missing_model):
                health = health_check()

        self.assertEqual(health["model_status"], "not_trained")
        self.assertFalse(health["predict_enabled"])

    def test_missing_model_returns_service_unavailable(self) -> None:
        with patch(
            "app.main.predict_url",
            side_effect=ModelUnavailableError("No trained URL model is available."),
        ):
            with self.assertRaises(HTTPException) as raised:
                predict_url_endpoint(PredictionRequest(url="https://example.com"))

        self.assertEqual(raised.exception.status_code, 503)
        self.assertIn("No trained URL model", raised.exception.detail)


if __name__ == "__main__":
    unittest.main()
