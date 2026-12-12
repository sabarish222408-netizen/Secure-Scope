"""Evaluate the URL baseline on its domain-isolated held-out partition."""

from dataclasses import dataclass
from pathlib import Path
from typing import Sequence

from sklearn.metrics import (
    accuracy_score,
    confusion_matrix,
    f1_score,
    precision_score,
    recall_score,
)

from training.dataset import (
    DatasetValidationError,
    load_dataset,
    split_by_domain,
)
from training.train import DATASET_PATH, build_pipeline


@dataclass(frozen=True)
class EvaluationMetrics:
    accuracy: float
    precision: float
    recall: float
    f1_score: float
    confusion_matrix: tuple[tuple[int, int], tuple[int, int]]
    false_positive_rate: float


def calculate_metrics(
    y_true: Sequence[int],
    y_pred: Sequence[int],
) -> EvaluationMetrics:
    if len(y_true) == 0 or len(y_true) != len(y_pred):
        raise ValueError("Expected equally sized, non-empty label sequences.")
    if set(y_true) != {0, 1}:
        raise ValueError("Evaluation labels must contain both classes 0 and 1.")
    if not set(y_pred).issubset({0, 1}):
        raise ValueError("Predictions must contain only class labels 0 and 1.")

    raw_matrix = confusion_matrix(y_true, y_pred, labels=[0, 1])
    true_negatives, false_positives = (
        int(value) for value in raw_matrix[0]
    )
    false_negatives, true_positives = (
        int(value) for value in raw_matrix[1]
    )
    negative_count = true_negatives + false_positives

    return EvaluationMetrics(
        accuracy=float(accuracy_score(y_true, y_pred)),
        precision=float(
            precision_score(y_true, y_pred, pos_label=1, zero_division=0)
        ),
        recall=float(recall_score(y_true, y_pred, pos_label=1, zero_division=0)),
        f1_score=float(f1_score(y_true, y_pred, pos_label=1, zero_division=0)),
        confusion_matrix=(
            (true_negatives, false_positives),
            (false_negatives, true_positives),
        ),
        false_positive_rate=false_positives / negative_count,
    )


def evaluate_model(dataset_path: Path = DATASET_PATH) -> EvaluationMetrics:
    data = load_dataset(dataset_path)
    training_data, test_data = split_by_domain(data)

    model = build_pipeline()
    model.fit(
        training_data["url"].tolist(),
        training_data["label"].to_numpy(dtype="int8"),
    )
    predictions = model.predict(test_data["url"].tolist()).tolist()

    print(
        f"Fitted on {len(training_data)} training rows; "
        f"evaluating on {len(test_data)} held-out rows."
    )
    return calculate_metrics(
        test_data["label"].tolist(),
        predictions,
    )


def print_metrics(metrics: EvaluationMetrics) -> None:
    true_negatives, false_positives = metrics.confusion_matrix[0]
    false_negatives, true_positives = metrics.confusion_matrix[1]

    print("Held-out evaluation (class 1 = phishing)")
    print(f"Accuracy:             {metrics.accuracy:.4f}")
    print(f"Precision:            {metrics.precision:.4f}")
    print(f"Recall:               {metrics.recall:.4f}")
    print(f"F1-score:             {metrics.f1_score:.4f}")
    print(
        "Confusion matrix [true rows: legitimate, phishing; "
        "predicted columns: legitimate, phishing]:"
    )
    print(f"[[{true_negatives}, {false_positives}],")
    print(f" [{false_negatives}, {true_positives}]]")
    print(f"False-positive rate:  {metrics.false_positive_rate:.4f}")


def main() -> None:
    try:
        metrics = evaluate_model()
    except DatasetValidationError as error:
        raise SystemExit(f"Evaluation stopped: {error}") from error

    print_metrics(metrics)


if __name__ == "__main__":
    main()
