from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from backend.app.core.database import get_db

from backend.app.services.prediction_runner import (
    run_full_grid_prediction,
)


router = APIRouter(
    prefix="/predictions",
    tags=["Predictions"]
)


@router.post("/run")
def run_prediction(
    db: Session = Depends(get_db),
):
    return run_full_grid_prediction(db)