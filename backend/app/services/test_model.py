import pandas as pd
from sqlalchemy import text
from xgboost import XGBClassifier

from backend.app.core.database import SessionLocal
from backend.app.services.prediction_service import MODEL_PATH


FEATURE_COLUMNS = [
    "mean_elevation",
    "mean_slope",
    "aspect_sin",
    "aspect_cos",
    "historical_landslides",
    "rainfall_24h",
    "soil_moisture",
]


def main():

    # -----------------------------
    # 1. Load model
    # -----------------------------
    model = XGBClassifier()
    model.load_model(MODEL_PATH)

    print("Model loaded successfully")

    # -----------------------------
    # 2. Get 5 real rows from DB
    # -----------------------------
    db = SessionLocal()

    try:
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
            LIMIT 5
        """)

        df = pd.read_sql(query, db.connection())

    finally:
        db.close()

    # -----------------------------
    # 3. Check DB data
    # -----------------------------
    print("\nReal database rows:")
    print(df.to_string(index=False))

    # -----------------------------
    # 4. Prepare model input
    # -----------------------------
    X = df[FEATURE_COLUMNS]

    print("\nFeatures sent to model:")
    print(X.to_string(index=False))

    # -----------------------------
    # 5. Verify feature order
    # -----------------------------
    expected_features = list(model.feature_names_in_)
    actual_features = list(X.columns)

    print("\nModel expects:")
    print(expected_features)

    print("\nBackend sends:")
    print(actual_features)

    if actual_features != expected_features:
        raise ValueError(
            f"Feature mismatch!\n"
            f"Expected: {expected_features}\n"
            f"Received: {actual_features}"
        )

    # -----------------------------
    # 6. Predict
    # -----------------------------
    probabilities = model.predict_proba(X)[:, 1]

    print("\nPredictions:")

    for grid_id, probability in zip(
        df["grid_id"],
        probabilities
    ):
        print(
            f"Grid ID: {grid_id} | "
            f"Probability: {probability:.6f} | "
            f"Probability: {probability * 100:.2f}%"
        )


if __name__ == "__main__":
    main()