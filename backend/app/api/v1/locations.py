from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import text
from sqlalchemy.orm import Session

from backend.app.core.database import get_db
from backend.app.schemas.location import LocationRequest


router = APIRouter(
    prefix="/api/v1/locations",
    tags=["Locations"],
)


@router.post("/predict")
def predict_location(
    location: LocationRequest,
    db: Session = Depends(get_db),
):
    """
    Find the 1 km x 1 km NER grid containing the requested
    latitude/longitude and return its latest completed risk prediction.
    """

    query = text(
        """
        SELECT
            ng.id AS grid_id,
            ng.latitude,
            ng.longitude,
            ng.mean_elevation,
            ng.mean_slope,
            ng.aspect_sin,
            ng.aspect_cos,
            ng.historical_landslides,

            rp.probability,
            rp.risk_level,
            rp.predicted_at,
            rp.rainfall_24h_mm,
            rp.soil_moisture,

            rp.run_id

        FROM ner_grid ng

        JOIN risk_predictions rp
            ON rp.grid_id = ng.id

        JOIN prediction_runs pr
            ON pr.id = rp.run_id

        WHERE
            ST_Contains(
                ng.geom,
                ST_Transform(
                    ST_SetSRID(
                        ST_Point(:longitude, :latitude),
                        4326
                    ),
                    7771
                )
            )
            AND pr.status = 'completed'

        ORDER BY
            pr.completed_at DESC,
            rp.predicted_at DESC

        LIMIT 1
        """
    )

    result = db.execute(
        query,
        {
            "latitude": location.latitude,
            "longitude": location.longitude,
        },
    ).mappings().first()

    if result is None:
        raise HTTPException(
            status_code=404,
            detail="No completed risk prediction found for this location.",
        )

    return {
        "grid_id": result["grid_id"],
        "latitude": result["latitude"],
        "longitude": result["longitude"],
        "probability": result["probability"],
        "risk_level": result["risk_level"],
        "mean_elevation": result["mean_elevation"],
        "mean_slope": result["mean_slope"],
        "historical_landslides": result["historical_landslides"],
        "rainfall_24h_mm": result["rainfall_24h_mm"],
        "soil_moisture": result["soil_moisture"],
    }
