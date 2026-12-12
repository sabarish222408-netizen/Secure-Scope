"""Character-level URL text vectorization shared by training and inference."""

import numpy as np
from sklearn.feature_extraction.text import TfidfVectorizer


def build_url_vectorizer() -> TfidfVectorizer:
    return TfidfVectorizer(
        analyzer="char",
        ngram_range=(2, 5),
        lowercase=True,
        sublinear_tf=True,
        max_features=100_000,
        dtype=np.float32,
    )
