# SecureScope ML Service

## Current stages

This directory is an independent Python service. Stage 1 created the FastAPI
scaffold and `GET /health`. Stage 2 adds dataset validation, a character-level
TF-IDF and Logistic Regression training pipeline, and a registrable-domain
grouped train/test split. Stage 3 adds held-out evaluation metrics. Prediction
is available through the Stage 4 FastAPI endpoint.

The checked-in dataset file contains only its header. No model is currently
trained or included. Training exits with a clear message until real labeled
data is supplied and passes validation. A model artifact is saved only after
the training partition has successfully fitted.

## Requirements

- Python 3.10 or newer
- pip

## Create an environment and install dependencies

From the project root in PowerShell:

```powershell
cd ml-service
py -3 -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
python -m pip install -r requirements.txt
```

If PowerShell cannot find `py`, use the installed Python executable to create
the virtual environment instead.

## Run the service

From the `ml-service` directory:

```powershell
python -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

In another PowerShell terminal, verify the health endpoint:

```powershell
Invoke-RestMethod -Uri http://127.0.0.1:8000/health
```

It should report that the service is running while also making clear that no
trained model is available. `POST /predict` accepts URL text and returns HTTP
503 until a compatible model artifact has been trained. Invalid requests are
rejected with HTTP 422.

The prediction service never fetches or opens submitted URLs. It uses URL text
only. `risk_score` is the model's phishing probability rounded to 0-100;
`risk_status` is `low_risk` below 35, `suspicious` from 35 through 69, and
`high_risk` at 70 or above. These thresholds label an estimate, not a guarantee
of website safety.

## Express backend integration

Set `ML_SERVICE_URL=http://127.0.0.1:8000` in `backend/.env` (the same
non-secret setting is included in `backend/.env.example`). The Express
`POST /api/url-check` endpoint validates the URL, sends only its text to
`POST /predict`, and returns a formatted estimate. Express applies a five
second timeout and reports a clear service error if the model is unavailable.
It limits URL checks to 30 requests per client IP per 60 seconds using an
in-memory per-process store. For multiple backend instances, configure a
shared rate-limit store. Do not put this backend setting in the Vite frontend
environment.

## Dataset and training

`dataset/urls.csv` must contain exactly two columns:

- `url`: a valid HTTP or HTTPS URL, used as the model's only feature.
- `label`: `0` for legitimate or `1` for phishing.

Use only a real, appropriately licensed dataset. The loader removes rows with
missing values, trims URLs, rejects malformed URLs and non-binary labels,
removes exact duplicate URLs, and rejects duplicate URLs with conflicting
labels. It reports class counts and requires both classes.

The split groups by registrable domain (including multi-label public suffixes)
so subdomains of one site cannot appear in both partitions. The public suffix
helper is configured not to fetch a suffix list. Five-fold stratified grouped
splitting requires at least five distinct registrable domains in each class
and both classes in the selected train and test partitions. Only the training
partition is passed to model fitting; the held-out partition is reserved for
Stage 3 evaluation.

From the `ml-service` directory, after adding real data:

```powershell
python -m training.train
```

The saved pipeline is `models/url_tfidf_logreg.joblib`. Its vectorizer uses
character n-grams from URL text, followed by balanced Logistic Regression.
Evaluation metrics are not reported by the training command.

Run the Stage 3 evaluation command from `ml-service`:

```powershell
python -m training.evaluate
```

It fits the same baseline pipeline on the training partition and reports
accuracy, precision, recall, F1-score, the confusion matrix, and
false-positive rate for the held-out partition. The held-out rows are never
passed to `fit`. The command does not create or overwrite a model artifact.
Run it only with an appropriately licensed real dataset; no performance
results are available while `urls.csv` is header-only. Metrics are estimates,
not guarantees of real-world detection performance.

Run the unit tests from `ml-service`:

```powershell
python -m unittest discover -s tests -v
```

The test fixtures are synthetic and are never used to train or save a model.

## Dataset and model artifacts

Do not treat the header-only `dataset/urls.csv` file as training data. The
`models` directory is reserved for an artifact generated from the real
training partition.
