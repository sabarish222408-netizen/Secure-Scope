"""Dataset validation and registrable-domain-aware train/test splitting."""

import ipaddress
from pathlib import Path
from urllib.parse import urlsplit

import pandas as pd
import tldextract
from sklearn.model_selection import StratifiedGroupKFold

REQUIRED_COLUMNS = {"url", "label"}
SPLIT_COUNT = 5

# An empty suffix-list URL tuple prevents tldextract from fetching data.
_DOMAIN_EXTRACTOR = tldextract.TLDExtract(suffix_list_urls=())


class DatasetValidationError(ValueError):
    """Raised when the labeled URL dataset cannot be used safely."""


def _is_http_url(value: str) -> bool:
    if len(value) > 2048 or any(
        ord(character) <= 0x20 or ord(character) == 0x7F
        for character in value
    ):
        return False

    try:
        parsed = urlsplit(value)
        hostname = parsed.hostname
        parsed.port
    except ValueError:
        return False

    return parsed.scheme.lower() in {"http", "https"} and bool(hostname)


def validate_dataset(data: pd.DataFrame) -> pd.DataFrame:
    missing_columns = REQUIRED_COLUMNS - set(data.columns)
    extra_columns = set(data.columns) - REQUIRED_COLUMNS
    if missing_columns or extra_columns:
        details = []
        if missing_columns:
            details.append(f"missing columns: {', '.join(sorted(missing_columns))}")
        if extra_columns:
            details.append(f"unexpected columns: {', '.join(sorted(extra_columns))}")
        raise DatasetValidationError(
            "CSV must contain exactly the url,label columns (" + "; ".join(details) + ")."
        )

    if data.empty:
        raise DatasetValidationError(
            "The dataset has a header but no labeled URL rows."
        )

    cleaned = data.loc[:, ["url", "label"]].copy()
    cleaned["url"] = cleaned["url"].astype("string").str.strip()
    cleaned["label"] = cleaned["label"].replace(r"^\s*$", pd.NA, regex=True)

    numeric_labels = pd.to_numeric(cleaned["label"], errors="coerce")
    malformed_labels = cleaned["label"].notna() & numeric_labels.isna()
    if malformed_labels.any():
        raise DatasetValidationError("Labels must be numeric 0 or 1 values.")
    cleaned["label"] = numeric_labels

    missing_rows = (
        cleaned["url"].isna()
        | cleaned["url"].eq("")
        | cleaned["label"].isna()
    )
    cleaned = cleaned.loc[~missing_rows].copy()
    if cleaned.empty:
        raise DatasetValidationError(
            "No usable rows remain after removing missing URL or label values."
        )

    invalid_labels = ~cleaned["label"].isin([0, 1])
    if invalid_labels.any():
        raise DatasetValidationError("Labels must be 0 (legitimate) or 1 (phishing).")
    cleaned["label"] = cleaned["label"].astype("int8")

    invalid_urls = [
        row_number + 2
        for row_number, url in cleaned["url"].items()
        if not _is_http_url(str(url))
    ]
    if invalid_urls:
        preview = ", ".join(str(row) for row in invalid_urls[:5])
        raise DatasetValidationError(
            "Every URL must be a valid HTTP or HTTPS URL no longer than 2048 "
            f"characters. Invalid CSV row(s): {preview}."
        )

    conflicting_duplicates = (
        cleaned.groupby("url", sort=False)["label"].nunique().gt(1)
    )
    if conflicting_duplicates.any():
        raise DatasetValidationError(
            "An identical URL has conflicting labels; resolve these rows before training."
        )

    cleaned = cleaned.drop_duplicates(subset=["url"], keep="first")
    if set(cleaned["label"].unique()) != {0, 1}:
        raise DatasetValidationError(
            "The cleaned dataset must contain both label classes: 0 and 1."
        )

    return cleaned.reset_index(drop=True)


def load_dataset(path: Path) -> pd.DataFrame:
    try:
        raw_data = pd.read_csv(path)
    except FileNotFoundError as error:
        raise DatasetValidationError(f"Dataset file not found: {path}") from error
    except pd.errors.EmptyDataError as error:
        raise DatasetValidationError(
            f"Dataset file is empty and needs url,label columns: {path}"
        ) from error

    cleaned = validate_dataset(raw_data)
    removed_rows = len(raw_data) - len(cleaned)
    print(
        f"Validated {len(cleaned)} rows; removed {removed_rows} missing or duplicate rows."
    )
    return cleaned


def registrable_domain(url: str) -> str:
    hostname = urlsplit(url).hostname
    if not hostname:
        raise DatasetValidationError("Could not extract a hostname from a URL.")

    hostname = hostname.lower()
    try:
        ipaddress.ip_address(hostname)
        return hostname
    except ValueError:
        pass

    extracted = _DOMAIN_EXTRACTOR(hostname)
    return extracted.top_domain_under_public_suffix or hostname


def split_by_domain(
    data: pd.DataFrame,
    *,
    n_splits: int = SPLIT_COUNT,
    random_state: int = 42,
) -> tuple[pd.DataFrame, pd.DataFrame]:
    if n_splits < 2:
        raise ValueError("n_splits must be at least 2.")

    labels = data["label"].to_numpy(dtype="int8")
    groups = data["url"].map(registrable_domain).to_numpy()

    groups_per_class = (
        pd.DataFrame({"label": labels, "domain": groups})
        .groupby("label")["domain"]
        .nunique()
    )
    if any(groups_per_class.get(label, 0) < n_splits for label in (0, 1)):
        raise DatasetValidationError(
            f"A {n_splits}-fold domain-grouped split needs at least "
            f"{n_splits} distinct registrable domains in each class."
        )

    splitter = StratifiedGroupKFold(
        n_splits=n_splits,
        shuffle=True,
        random_state=random_state,
    )

    for train_indices, test_indices in splitter.split(
        data["url"],
        labels,
        groups,
    ):
        train_labels = set(labels[train_indices])
        test_labels = set(labels[test_indices])
        if train_labels != {0, 1} or test_labels != {0, 1}:
            continue

        train_groups = set(groups[train_indices])
        test_groups = set(groups[test_indices])
        if train_groups.isdisjoint(test_groups):
            return (
                data.iloc[train_indices].reset_index(drop=True),
                data.iloc[test_indices].reset_index(drop=True),
            )

    raise DatasetValidationError(
        "Could not create a domain-isolated split containing both classes in "
        "train and test. Add more distinct domains to each class."
    )
