from pathlib import Path
import pandas as pd
from sqlalchemy import text
from sqlalchemy.orm import Session
from xgboost import XGBClassifier


FEATURE_COLUMNS = [
    "mean_elevation",
    "mean_slope",
    "aspect_sin",
    "aspect_cos",
    "historical_landslides",
    "rainfall_24h",
    "soil_moisture",
]


MODEL_PATH = (
    Path(__file__).resolve().parents[3]
    / "ml"
    / "landslide_model.json"
)


def fetch_prediction_dataframe(db: Session) -> pd.DataFrame:
    query = text("""
        SELECT
            ng.id AS grid_id,
            ng.latitude,
            ng.longitude,
            ng.mean_elevation,
            ng.mean_slope,
            ng.aspect_sin,
            ng.aspect_cos,
            ng.historical_landslides,
            d.rainfall_24h_mm AS rainfall_24h,
            d.soil_moisture
        FROM ner_grid AS ng
        JOIN ner_grid_dynamic AS d
            ON ng.id = d.grid_id
    """)

    df = pd.read_sql(query, db.connection())

    return df


def validate_dataframe(df: pd.DataFrame):
    required_columns = [
        "grid_id",
        "latitude",
        "longitude",
        *FEATURE_COLUMNS,
    ]

    missing_columns = [
        column
        for column in required_columns
        if column not in df.columns
    ]

    if missing_columns:
        raise ValueError(
            f"Missing columns: {missing_columns}"
        )

    if df.empty:
        raise ValueError("Prediction dataframe is empty.")

    duplicate_ids = df["grid_id"].duplicated().sum()

    if duplicate_ids > 0:
        raise ValueError(
            f"Found {duplicate_ids} duplicate grid IDs."
        )

    missing_values = df[FEATURE_COLUMNS].isna().sum()

    missing_features = (
        missing_values[missing_values > 0].to_dict()
    )

    if missing_features:
        raise ValueError(
            f"Missing feature values: {missing_features}"
        )


def prepare_model_input(df: pd.DataFrame):
    return df[FEATURE_COLUMNS].copy()


def load_model():
    if not MODEL_PATH.exists():
        raise FileNotFoundError(
            f"ML model not found at: {MODEL_PATH}"
        )

    model = XGBClassifier()
    model.load_model(MODEL_PATH)

    return model


def predict_probabilities(X: pd.DataFrame):
    model = load_model()

    expected_features = list(model.feature_names_in_)
    actual_features = list(X.columns)

    if actual_features != expected_features:
        raise ValueError(
            f"Model feature mismatch.\n"
            f"Expected: {expected_features}\n"
            f"Received: {actual_features}"
        )

    probabilities = model.predict_proba(X)[:, 1]

    return probabilities


def classify_risk(probability: float) -> str:
    if probability >= 0.90:
        return "critical"
    elif probability >= 0.70:
        return "high"
    elif probability >= 0.40:
        return "normal"
    else:
        return "low"