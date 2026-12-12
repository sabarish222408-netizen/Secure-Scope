"""Unit tests for dataset validation and domain-isolated splitting.

The small synthetic URLs in these tests are fixtures only; they are not a
training dataset and are never used to produce a model artifact.
"""

import tempfile
import unittest
from pathlib import Path

import pandas as pd

from training.dataset import (
    DatasetValidationError,
    load_dataset,
    registrable_domain,
    split_by_domain,
    validate_dataset,
)


class DatasetValidationTests(unittest.TestCase):
    def test_removes_missing_rows_and_exact_duplicate_urls(self) -> None:
        source = pd.DataFrame(
            [
                {"url": " https://legitimate.example.com/home ", "label": 0},
                {"url": "https://legitimate.example.com/home", "label": 0},
                {"url": None, "label": 1},
                {"url": "https://phishing.example.net/login", "label": 1},
                {"url": "  ", "label": 0},
            ]
        )

        cleaned = validate_dataset(source)

        self.assertEqual(len(cleaned), 2)
        self.assertEqual(set(cleaned["label"]), {0, 1})
        self.assertEqual(
            cleaned.iloc[0]["url"],
            "https://legitimate.example.com/home",
        )

    def test_rejects_missing_or_extra_columns(self) -> None:
        with self.assertRaisesRegex(DatasetValidationError, "exactly the url,label"):
            validate_dataset(pd.DataFrame({"url": ["https://example.com"]}))

        with self.assertRaisesRegex(DatasetValidationError, "unexpected columns"):
            validate_dataset(
                pd.DataFrame(
                    {
                        "url": ["https://example.com"],
                        "label": [0],
                        "domain": ["example.com"],
                    }
                )
            )

    def test_rejects_invalid_and_conflicting_labels(self) -> None:
        with self.assertRaisesRegex(DatasetValidationError, "0 \\(legitimate\\)"):
            validate_dataset(
                pd.DataFrame(
                    [
                        {"url": "https://example.com", "label": 2},
                        {"url": "https://phish.test", "label": 1},
                    ]
                )
            )

        with self.assertRaisesRegex(DatasetValidationError, "conflicting labels"):
            validate_dataset(
                pd.DataFrame(
                    [
                        {"url": "https://example.com", "label": 0},
                        {"url": "https://example.com", "label": 1},
                    ]
                )
            )

    def test_rejects_non_http_urls(self) -> None:
        with self.assertRaisesRegex(DatasetValidationError, "valid HTTP or HTTPS"):
            validate_dataset(
                pd.DataFrame(
                    [
                        {"url": "file:///etc/passwd", "label": 0},
                        {"url": "https://example.com", "label": 1},
                    ]
                )
            )

    def test_header_only_csv_stops_before_training(self) -> None:
        with tempfile.TemporaryDirectory() as temporary_directory:
            path = Path(temporary_directory) / "urls.csv"
            path.write_text("url,label\n", encoding="utf-8")

            with self.assertRaisesRegex(DatasetValidationError, "no labeled URL rows"):
                load_dataset(path)


class DomainSplitTests(unittest.TestCase):
    def test_registrable_domain_includes_multilevel_suffix(self) -> None:
        self.assertEqual(
            registrable_domain("https://login.shop.example.co.uk/path"),
            "example.co.uk",
        )

    def test_domains_never_cross_train_and_test_partitions(self) -> None:
        rows = []
        for index in range(10):
            domain = f"sample{index}.com"
            rows.extend(
                [
                    {"url": f"https://{domain}/account", "label": 0},
                    {"url": f"https://sub.{domain}/verify", "label": 1},
                ]
            )
        data = validate_dataset(pd.DataFrame(rows))

        training_data, test_data = split_by_domain(data)

        training_domains = {
            registrable_domain(url) for url in training_data["url"]
        }
        test_domains = {registrable_domain(url) for url in test_data["url"]}
        self.assertTrue(training_domains.isdisjoint(test_domains))
        self.assertEqual(set(training_data["label"]), {0, 1})
        self.assertEqual(set(test_data["label"]), {0, 1})


if __name__ == "__main__":
    unittest.main()
