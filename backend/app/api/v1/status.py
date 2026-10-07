from fastapi import APIRouter, Depends
from sqlalchemy import text
from sqlalchemy.orm import Session

from backend.app.core.database import get_db
from backend.app.core.dependencies import get_current_user
from backend.app.models.users import User


router = APIRouter(
    prefix="/predictions",
    tags=["Prediction Status"]
)


@router.get("/status")
def get_prediction_status(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):

    query = text("""
        SELECT
            id,
            started_at,
            completed_at,
            status,
            total_cells,
            successful_cells,
            failed_cells,
            model_version
        FROM prediction_runs
        ORDER BY started_at DESC
        LIMIT 1
    """)

    run = db.execute(query).mappings().first()

    if run is None:
        return {
            "status": "no_runs",
            "message": "No prediction runs have been created yet."
        }

    return {
        "run_id": run["id"],
        "status": run["status"],
        "started_at": run["started_at"],
        "completed_at": run["completed_at"],
        "total_cells": run["total_cells"],
        "successful_cells": run["successful_cells"],
        "failed_cells": run["failed_cells"],
        "model_version": run["model_version"],
    }