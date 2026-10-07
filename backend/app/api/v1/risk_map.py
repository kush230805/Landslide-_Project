from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import text
from sqlalchemy.orm import Session
import json

from backend.app.core.database import get_db


router = APIRouter(
    prefix="/api/v1/risk-map",
    tags=["Risk Map"],
)


# Maximum number of actual 1-km cells returned for a detailed view.
MAX_DETAIL_CELLS = 15000


@router.get("/latest")
def get_latest_risk_map(
    min_lat: float = Query(..., ge=-90, le=90),
    min_lon: float = Query(..., ge=-180, le=180),
    max_lat: float = Query(..., ge=-90, le=90),
    max_lon: float = Query(..., ge=-180, le=180),

    # Leaflet will send the current zoom level.
    zoom: int = Query(7, ge=0, le=22),

    db: Session = Depends(get_db),
):
    """
    Return the latest completed risk map.

    Map behaviour:

    Zoom <= 7:
        Aggregate 10x10 one-km cells into coarse cells.
        This allows the entire NER to be displayed.

    Zoom 8:
        Aggregate 5x5 cells.

    Zoom >= 9:
        Return detailed 1-km cells for the requested viewport.

    The database still contains the complete 255,025-cell grid.
    Aggregation only changes what is sent to the browser.
    """

    # --------------------------------------------------
    # Validate bounding box
    # --------------------------------------------------

    if min_lat >= max_lat:
        raise HTTPException(
            status_code=400,
            detail="min_lat must be smaller than max_lat.",
        )

    if min_lon >= max_lon:
        raise HTTPException(
            status_code=400,
            detail="min_lon must be smaller than max_lon.",
        )

    # --------------------------------------------------
    # Find latest completed prediction run
    # --------------------------------------------------

    latest_run_query = text(
        """
        SELECT id
        FROM prediction_runs
        WHERE status = 'completed'
        ORDER BY completed_at DESC
        LIMIT 1
        """
    )

    latest_run = db.execute(
        latest_run_query
    ).scalar_one_or_none()

    if latest_run is None:
        raise HTTPException(
            status_code=404,
            detail="No completed prediction run available.",
        )

    # --------------------------------------------------
    # Decide map resolution
    # --------------------------------------------------

    if zoom <= 7:
        aggregation_factor = 10
        map_mode = "aggregated"

    elif zoom == 8:
        aggregation_factor = 5
        map_mode = "aggregated"

    else:
        aggregation_factor = 1
        map_mode = "detailed"

    # --------------------------------------------------
    # Aggregated map
    # --------------------------------------------------

    if aggregation_factor > 1:

        query = text(
            """
            WITH viewport AS (
                SELECT ST_Transform(
                    ST_MakeEnvelope(
                        :min_lon,
                        :min_lat,
                        :max_lon,
                        :max_lat,
                        4326
                    ),
                    7771
                ) AS geom
            ),

            grouped_cells AS (
                SELECT
                    rp.grid_id,

                    ng.row_index,
                    ng.col_index,

                    ng.latitude,
                    ng.longitude,

                    ng.mean_elevation,
                    ng.mean_slope,
                    ng.aspect_sin,
                    ng.aspect_cos,
                    ng.historical_landslides,

                    rp.rainfall_24h_mm,
                    rp.soil_moisture,

                    rp.probability,
                    rp.risk_level,

                    rp.predicted_at,

                    ng.geom

                FROM risk_predictions AS rp

                INNER JOIN ner_grid AS ng
                    ON rp.grid_id = ng.id

                CROSS JOIN viewport

                WHERE
                    rp.run_id = :run_id
                    AND ng.geom && viewport.geom
                    AND ST_Intersects(
                        ng.geom,
                        viewport.geom
                    )
            ),

            aggregated AS (
                SELECT

                    FLOOR(
                        row_index::numeric / :factor
                    ) AS group_row,

                    FLOOR(
                        col_index::numeric / :factor
                    ) AS group_col,

                    AVG(latitude) AS latitude,
                    AVG(longitude) AS longitude,

                    AVG(mean_elevation)
                        AS mean_elevation,

                    AVG(mean_slope)
                        AS mean_slope,

                    AVG(aspect_sin)
                        AS aspect_sin,

                    AVG(aspect_cos)
                        AS aspect_cos,

                    SUM(historical_landslides)
                        AS historical_landslides,

                    AVG(rainfall_24h_mm)
                        AS rainfall_24h_mm,

                    AVG(soil_moisture)
                        AS soil_moisture,

                    AVG(probability)
                        AS probability,

                    MAX(
                        CASE
                            WHEN LOWER(risk_level) = 'critical'
                                THEN 4

                            WHEN LOWER(risk_level) = 'high'
                                THEN 3

                            WHEN LOWER(risk_level) = 'normal'
                                THEN 2

                            WHEN LOWER(risk_level) = 'low'
                                THEN 1

                            ELSE 0
                        END
                    ) AS risk_rank,

                    MAX(predicted_at)
                        AS predicted_at,

                    ST_SetSRID(
                        ST_Envelope(
                            ST_Extent(geom) 
                        ),
                        7771
                    ) AS geometry

                FROM grouped_cells

                GROUP BY
                    FLOOR(
                        row_index::numeric / :factor
                    ),
                    FLOOR(
                        col_index::numeric / :factor
                    )
            )

            SELECT
                group_row,
                group_col,

                latitude,
                longitude,

                mean_elevation,
                mean_slope,
                aspect_sin,
                aspect_cos,
                historical_landslides,

                rainfall_24h_mm,
                soil_moisture,

                probability,

                CASE
                    WHEN risk_rank = 4
                        THEN 'critical'

                    WHEN risk_rank = 3
                        THEN 'high'

                    WHEN risk_rank = 2
                        THEN 'normal'

                    WHEN risk_rank = 1
                        THEN 'low'

                    ELSE 'low'
                END AS risk_level,

                predicted_at,

                ST_AsGeoJSON(
                    ST_Transform(
                        geometry,
                        4326
                    )
                ) AS geometry

            FROM aggregated

            ORDER BY
                group_row,
                group_col
            """
        )

        result = db.execute(
            query,
            {
                "run_id": latest_run,
                "min_lat": min_lat,
                "min_lon": min_lon,
                "max_lat": max_lat,
                "max_lon": max_lon,
                "factor": aggregation_factor,
            },
        )

    # --------------------------------------------------
    # Detailed 1-km map
    # --------------------------------------------------

    else:

        query = text(
            """
            WITH viewport AS (
                SELECT ST_Transform(
                    ST_MakeEnvelope(
                        :min_lon,
                        :min_lat,
                        :max_lon,
                        :max_lat,
                        4326
                    ),
                    7771
                ) AS geom
            )

            SELECT
                rp.grid_id,

                ng.latitude,
                ng.longitude,

                ng.mean_elevation,
                ng.mean_slope,
                ng.aspect_sin,
                ng.aspect_cos,
                ng.historical_landslides,

                rp.rainfall_24h_mm,
                rp.soil_moisture,

                rp.probability,
                rp.risk_level,
                rp.predicted_at,

                ST_AsGeoJSON(
                    ST_Transform(
                        ng.geom,
                        4326
                    )
                ) AS geometry

            FROM risk_predictions AS rp

            INNER JOIN ner_grid AS ng
                ON rp.grid_id = ng.id

            CROSS JOIN viewport

            WHERE
                rp.run_id = :run_id
                AND ng.geom && viewport.geom
                AND ST_Intersects(
                    ng.geom,
                    viewport.geom
                )

            ORDER BY rp.grid_id

            LIMIT :max_cells
            """
        )

        result = db.execute(
            query,
            {
                "run_id": latest_run,
                "min_lat": min_lat,
                "min_lon": min_lon,
                "max_lat": max_lat,
                "max_lon": max_lon,
                "max_cells": MAX_DETAIL_CELLS,
            },
        )

    rows = result.mappings().all()

    # --------------------------------------------------
    # Convert to GeoJSON
    # --------------------------------------------------

    features = []

    for row in rows:

        geometry = row["geometry"]

        if geometry is None:
            continue

        feature = {
            "type": "Feature",
            "geometry": json.loads(geometry),
            "properties": {
                "grid_id": row.get("grid_id"),

                "latitude": row["latitude"],
                "longitude": row["longitude"],

                "mean_elevation": row["mean_elevation"],
                "mean_slope": row["mean_slope"],

                "aspect_sin": row["aspect_sin"],
                "aspect_cos": row["aspect_cos"],

                "historical_landslides":
                    row["historical_landslides"],

                "rainfall_24h_mm":
                    row["rainfall_24h_mm"],

                "soil_moisture":
                    row["soil_moisture"],

                "probability":
                    row["probability"],

                "risk_level":
                    row["risk_level"],

                "predicted_at":
                    row["predicted_at"],
            },
        }

        features.append(feature)

    # --------------------------------------------------
    # Response
    # --------------------------------------------------

    return {
        "type": "FeatureCollection",
        "run_id": latest_run,
        "features": features,
        "cell_count": len(features),

        "zoom": zoom,
        "map_mode": map_mode,

        "aggregation_factor":
            aggregation_factor,
    }