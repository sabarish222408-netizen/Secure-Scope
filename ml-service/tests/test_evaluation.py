"""Tests for held-out metric calculations; these are not model results."""

import unittest

from training.evaluate import calculate_metrics


class EvaluationMetricTests(unittest.TestCase):
    def test_calculates_binary_metrics_and_confusion_matrix(self) -> None:
        metrics = calculate_metrics(
            y_true=[0, 0, 1, 1],
            y_pred=[0, 1, 1, 1],
        )

        self.assertAlmostEqual(metrics.accuracy, 0.75)
        self.assertAlmostEqual(metrics.precision, 2 / 3)
        self.assertAlmostEqual(metrics.recall, 1.0)
        self.assertAlmostEqual(metrics.f1_score, 0.8)
        self.assertEqual(metrics.confusion_matrix, ((1, 1), (0, 2)))
        self.assertAlmostEqual(metrics.false_positive_rate, 0.5)

    def test_rejects_missing_class_and_mismatched_labels(self) -> None:
        with self.assertRaisesRegex(ValueError, "both classes"):
            calculate_metrics([0, 0], [0, 1])

        with self.assertRaisesRegex(ValueError, "equally sized"):
            calculate_metrics([0, 1], [1])


if __name__ == "__main__":
    unittest.main()
