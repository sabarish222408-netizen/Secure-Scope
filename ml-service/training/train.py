"""Train the character-level URL baseline from the local labeled dataset."""

from pathlib import Path

import joblib
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import Pipeline

from app.feature_extractor import build_url_vectorizer
from training.dataset import (
    DatasetValidationError,
    load_dataset,
    split_by_domain,
)

SERVICE_ROOT = Path(__file__).resolve().parents[1]
DATASET_PATH = SERVICE_ROOT / "dataset" / "urls.csv"
MODEL_PATH = SERVICE_ROOT / "models" / "url_tfidf_logreg.joblib"


def _print_class_balance(name: str, labels: object) -> None:
    counts = labels.value_counts().reindex([0, 1], fill_value=0)
    total = int(counts.sum())
    print(
        f"{name} class balance: "
        f"legitimate={int(counts.loc[0])}, phishing={int(counts.loc[1])}, "
        f"total={total}"
    )


def build_pipeline() -> Pipeline:
    return Pipeline(
        steps=[
            ("url_tfidf", build_url_vectorizer()),
            (
                "classifier",
                LogisticRegression(
                    class_weight="balanced",
                    max_iter=1000,
                    random_state=42,
                ),
            ),
        ]
    )


def train_model(
    dataset_path: Path = DATASET_PATH,
    model_path: Path = MODEL_PATH,
) -> Path:
    data = load_dataset(dataset_path)
    _print_class_balance("Full dataset", data["label"])

    training_data, test_data = split_by_domain(data)
    _print_class_balance("Training partition", training_data["label"])
    _print_class_balance("Held-out test partition", test_data["label"])

    model = build_pipeline()
    model.fit(
        training_data["url"].tolist(),
        training_data["label"].to_numpy(dtype="int8"),
    )

    model_path.parent.mkdir(parents=True, exist_ok=True)
    joblib.dump(model, model_path)
    print(f"Trained pipeline saved to: {model_path}")
    print(
        "Only the training partition was used for fitting; the held-out test "
        "partition is reserved for Stage 3 evaluation."
    )
    return model_path


def main() -> None:
    try:
        train_model()
    except DatasetValidationError as error:
        raise SystemExit(f"Training stopped: {error}") from error


if __name__ == "__main__":
    main()
