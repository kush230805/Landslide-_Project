from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import text
from sqlalchemy.orm import Session

from backend.app.core.database import get_db


router = APIRouter(
    prefix="/api/v1/summary",
    tags=["Summary"],
)


@router.get("/latest")
def get_latest_summary(
    db: Session = Depends(get_db),
):
    # ---------------------------------------------------------
    # Find the latest completed prediction run
    # ---------------------------------------------------------
    latest_run_query = text(
        """
        SELECT
            id,
            completed_at,
            total_cells,
            successful_cells,
            failed_cells,
            model_version
        FROM prediction_runs
        WHERE status = 'completed'
        ORDER BY completed_at DESC
        LIMIT 1
        """
    )

    latest_run = db.execute(
        latest_run_query
    ).mappings().first()

    if latest_run is None:
        raise HTTPException(
            status_code=404,
            detail="No completed prediction run available.",
        )

    # ---------------------------------------------------------
    # Calculate statistics ONLY from the latest completed run
    #
    # DISTINCT grid_id prevents duplicate prediction rows from
    # artificially increasing dashboard numbers.
    # ---------------------------------------------------------
    stats_query = text(
        """
        SELECT
            COUNT(DISTINCT grid_id) AS monitored_cells,

            COUNT(DISTINCT grid_id) FILTER (
                WHERE risk_level IN ('high', 'critical')
            ) AS risk_zones,

            COUNT(DISTINCT grid_id) FILTER (
                WHERE risk_level = 'high'
            ) AS high_risk_cells,

            COUNT(DISTINCT grid_id) FILTER (
                WHERE risk_level = 'critical'
            ) AS critical_cells,

            COUNT(DISTINCT grid_id) FILTER (
                WHERE risk_level = 'normal'
            ) AS normal_cells,

            COUNT(DISTINCT grid_id) FILTER (
                WHERE risk_level = 'low'
            ) AS low_cells,

            AVG(probability) AS average_probability

        FROM risk_predictions
        WHERE run_id = :run_id
        """
    )

    stats = db.execute(
        stats_query,
        {
            "run_id": latest_run["id"],
        },
    ).mappings().first()

    return {
        "run_id": latest_run["id"],

        # Total cells that actually have predictions
        "total_cells": stats["monitored_cells"],

        # High + Critical
        "risk_zones": stats["risk_zones"],

        # Individual risk categories
        "high_cells": stats["high_risk_cells"],
        "critical_cells": stats["critical_cells"],
        "normal_cells": stats["normal_cells"],
        "low_cells": stats["low_cells"],

        "average_probability":
            stats["average_probability"],

        "successful_cells":
            latest_run["successful_cells"],

        "failed_cells":
            latest_run["failed_cells"],

        "completed_at":
            latest_run["completed_at"],

        "model_version":
            latest_run["model_version"],
    }