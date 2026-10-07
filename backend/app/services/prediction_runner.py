from datetime import datetime, timezone

import pandas as pd
from sqlalchemy import insert, update
from sqlalchemy.orm import Session

from backend.app.models.prediction import (
    PredictionRun,
    RiskPrediction,
)

from backend.app.services.prediction_service import (
    fetch_prediction_dataframe,
    validate_dataframe,
    prepare_model_input,
    predict_probabilities,
    classify_risk,
)


BATCH_SIZE = 5000


def run_full_grid_prediction(
    db: Session,
    model_version: str | None = None,
):
    """
    Run prediction for every grid cell that has
    both static and dynamic data.
    """

    # --------------------------------------------------
    # 1. Create a prediction run
    # --------------------------------------------------

    prediction_run = PredictionRun(
        status="running",
        model_version=model_version,
    )

    db.add(prediction_run)
    db.commit()
    db.refresh(prediction_run)

    run_id = prediction_run.id

    try:

        # --------------------------------------------------
        # 2. Fetch DB data
        # --------------------------------------------------

        df = fetch_prediction_dataframe(db)

        # --------------------------------------------------
        # 3. Validate data
        # --------------------------------------------------

        validate_dataframe(df)

        total_cells = len(df)

        prediction_run.total_cells = total_cells
        db.commit()

        # --------------------------------------------------
        # 4. Prepare ML input
        # --------------------------------------------------

        X = prepare_model_input(df)

        # --------------------------------------------------
        # 5. Get probabilities from ML model
        # --------------------------------------------------

        probabilities = predict_probabilities(X)

        if len(probabilities) != total_cells:
            raise ValueError(
                f"Model returned {len(probabilities)} predictions "
                f"for {total_cells} grid cells."
            )

        # --------------------------------------------------
        # 6. Add predictions to DataFrame
        # --------------------------------------------------

        df["probability"] = probabilities

        df["risk_level"] = [
            classify_risk(float(probability))
            for probability in probabilities
        ]

        # --------------------------------------------------
        # 7. Save predictions in batches
        # --------------------------------------------------

        successful_cells = 0

        for start in range(0, total_cells, BATCH_SIZE):

            end = min(
                start + BATCH_SIZE,
                total_cells
            )

            batch = df.iloc[start:end]

            records = [
                {
                    "run_id": run_id,
                    "grid_id": int(row.grid_id),
                    "probability": float(row.probability),
                    "risk_level": row.risk_level,
                    "rainfall_24h_mm": (
                        float(row.rainfall_24h)
                        if pd.notna(row.rainfall_24h)
                        else None
                    ),
                    "soil_moisture": (
                        float(row.soil_moisture)
                        if pd.notna(row.soil_moisture)
                        else None
                    ),
                }
                for row in batch.itertuples()
            ]

            db.execute(
                insert(RiskPrediction),
                records
            )

            db.commit()

            successful_cells += len(records)

        # --------------------------------------------------
        # 8. Mark run completed
        # --------------------------------------------------

        prediction_run.status = "completed"

        prediction_run.completed_at = datetime.now(
            timezone.utc
        )

        prediction_run.successful_cells = successful_cells
        prediction_run.failed_cells = 0

        db.commit()

        return {
            "run_id": run_id,
            "status": "completed",
            "total_cells": total_cells,
            "successful_cells": successful_cells,
            "failed_cells": 0,
        }

    except Exception:

        # Roll back any failed transaction first
        db.rollback()

        # Update the run using its ID instead of relying
        # on the potentially expired ORM object.
        db.execute(
            update(PredictionRun)
            .where(PredictionRun.id == run_id)
            .values(
                status="failed",
                completed_at=datetime.now(timezone.utc),
            )
        )

        db.commit()

        raise