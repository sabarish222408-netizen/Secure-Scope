"""Tests for probability-to-risk formatting without a trained model artifact."""

import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

from app.predictor import ModelUnavailableError, predict_url


class StubClassifier:
    classes_ = [0, 1]

    def predict_proba(self, urls: list[str]) -> list[list[float]]:
        return [[0.35, 0.65] for _ in urls]

    def predict(self, urls: list[str]) -> list[int]:
        return [1 for _ in urls]


class PredictorTests(unittest.TestCase):
    def test_missing_model_fails_clearly(self) -> None:
        with tempfile.TemporaryDirectory() as temporary_directory:
            missing_model = Path(temporary_directory) / "missing.joblib"
            with patch("app.predictor.MODEL_ARTIFACT_PATH", missing_model):
                with self.assertRaisesRegex(ModelUnavailableError, "No trained URL model"):
                    predict_url("https://example.com")

    def test_converts_phishing_probability_to_risk_result(self) -> None:
        with patch("app.predictor._load_model", return_value=StubClassifier()):
            result = predict_url("https://example.com/login")

        self.assertEqual(result["risk_status"], "suspicious")
        self.assertEqual(result["risk_score"], 65)
        self.assertEqual(result["prediction"], "phishing")
        self.assertAlmostEqual(result["confidence"], 0.65)
        self.assertIn("URL text only", result["explanation"][1])


if __name__ == "__main__":
    unittest.main()
