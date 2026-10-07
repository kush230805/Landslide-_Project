"""
SPATIAL WEATHER COLLECTOR

Purpose:
    Collect weather for the remaining incomplete NER grid cells
    using representative ~0.1-degree weather cells.

Architecture:

    ner_grid
        |
        | 255k 1-km cells
        v
    group cells by rounded 0.1-degree lat/lon
        |
        | much fewer weather locations
        v
    Open-Meteo Historical Forecast API
        |
        v
    weather for representative locations
        |
        v
    map weather back to all grid cells
        |
        v
    CSV file
        |
        v
    PostgreSQL import

IMPORTANT:
    This script does NOT modify ner_grid_dynamic.

Run:
    python ml/weather/spatial_weather_collector.py
"""

import csv
import os
import time
from pathlib import Path

import requests
from dotenv import load_dotenv
from sqlalchemy import create_engine, text


# ============================================================
# CONFIGURATION
# ============================================================

load_dotenv()

DATABASE_URL = os.getenv("DATABASE_URL")

if not DATABASE_URL:
    raise RuntimeError(
        "DATABASE_URL not found in .env"
    )


# ------------------------------------------------------------
# Spatial resolution
# ------------------------------------------------------------

# Approximately 0.1 degree.
#
# This is deliberately much coarser than your 1 km grid because
# the underlying weather-model data itself is much coarser.
#
# Every NER grid cell in the same 0.1-degree bucket will receive
# the same weather value.

SPATIAL_PRECISION = 1


# ------------------------------------------------------------
# API
# ------------------------------------------------------------

API_URL = (
    "https://historical-forecast-api.open-meteo.com/v1/forecast"
)

# Number of representative weather locations per request.
API_BATCH_SIZE = 25

REQUEST_TIMEOUT = 60

# Retry delays after 429.
RETRY_DELAYS = [30, 60, 120]


# ------------------------------------------------------------
# Output
# ------------------------------------------------------------

OUTPUT_DIR = Path(
    "ml/weather/spatial_weather_output"
)

OUTPUT_DIR.mkdir(
    parents=True,
    exist_ok=True
)

WEATHER_FILE = (
    OUTPUT_DIR / "spatial_weather.csv"
)

FINAL_FILE = (
    OUTPUT_DIR / "weather_for_ner_grid.csv"
)


# ============================================================
# DATABASE
# ============================================================

engine = create_engine(
    DATABASE_URL,
    pool_pre_ping=True,
)


# ============================================================
# GET INCOMPLETE GRID CELLS
# ============================================================

def get_incomplete_grid_cells():

    query = text("""
        SELECT
            ng.id,
            ng.latitude,
            ng.longitude
        FROM ner_grid ng
        JOIN ner_grid_dynamic d
            ON d.grid_id = ng.id
        WHERE d.rainfall_24h_mm IS NULL
           OR d.soil_moisture IS NULL
        ORDER BY ng.id
    """)

    with engine.connect() as conn:

        rows = conn.execute(
            query
        ).mappings().all()

    return rows


# ============================================================
# CREATE SPATIAL WEATHER GROUPS
# ============================================================

def make_weather_groups(grid_rows):

    groups = {}

    for row in grid_rows:

        lat_key = round(
            float(row["latitude"]),
            SPATIAL_PRECISION
        )

        lon_key = round(
            float(row["longitude"]),
            SPATIAL_PRECISION
        )

        key = (
            lat_key,
            lon_key
        )

        if key not in groups:

            groups[key] = {
                "latitude": lat_key,
                "longitude": lon_key,
                "grid_ids": []
            }

        groups[key]["grid_ids"].append(
            row["id"]
        )

    return groups


# ============================================================
# FETCH WEATHER
# ============================================================

def fetch_weather(group_batch):

    latitudes = ",".join(
        str(group["latitude"])
        for group in group_batch
    )

    longitudes = ",".join(
        str(group["longitude"])
        for group in group_batch
    )

    params = {

        "latitude": latitudes,

        "longitude": longitudes,

        "past_hours": 24,

        "hourly": (
            "precipitation,"
            "soil_moisture_0_to_7cm,"
            "soil_moisture_7_to_28cm,"
            "soil_moisture_28_to_100cm"
        ),

        "timezone": "Asia/Kolkata",

    }

    for attempt in range(3):

        try:

            response = requests.get(
                API_URL,
                params=params,
                timeout=REQUEST_TIMEOUT
            )

            # ------------------------------------------------
            # Rate limiting
            # ------------------------------------------------

            if response.status_code == 429:

                if attempt == 2:

                    raise RuntimeError(
                        "Open-Meteo returned 429 "
                        "after 3 attempts."
                    )

                wait_time = RETRY_DELAYS[attempt]

                print(
                    f"429 received. "
                    f"Waiting {wait_time}s..."
                )

                time.sleep(wait_time)

                continue

            response.raise_for_status()

            data = response.json()

            # Multiple coordinates => list response
            if isinstance(data, dict):
                data = [data]

            if len(data) != len(group_batch):

                raise RuntimeError(
                    f"Expected {len(group_batch)} weather "
                    f"responses but received {len(data)}"
                )

            results = []

            for group, weather in zip(
                group_batch,
                data
            ):

                hourly = weather.get(
                    "hourly",
                    {}
                )

                precipitation = hourly.get(
                    "precipitation",
                    []
                )

                soil_0_7 = hourly.get(
                    "soil_moisture_0_to_7cm",
                    []
                )

                soil_7_28 = hourly.get(
                    "soil_moisture_7_to_28cm",
                    []
                )

                soil_28_100 = hourly.get(
                    "soil_moisture_28_to_100cm",
                    []
                )

                # ============================================
                # RAINFALL
                # ============================================

                valid_precipitation = [
                    float(value)
                    for value in precipitation
                    if value is not None
                ]

                if valid_precipitation:

                    rainfall_24h_mm = sum(
                        valid_precipitation
                    )

                else:

                    rainfall_24h_mm = None

                # ============================================
                # SOIL MOISTURE
                # ============================================

                hourly_soil = []

                max_length = max(
                    len(soil_0_7),
                    len(soil_7_28),
                    len(soil_28_100)
                )

                for i in range(max_length):

                    layers = []

                    if (
                        i < len(soil_0_7)
                        and soil_0_7[i] is not None
                    ):
                        layers.append(
                            float(soil_0_7[i])
                        )

                    if (
                        i < len(soil_7_28)
                        and soil_7_28[i] is not None
                    ):
                        layers.append(
                            float(soil_7_28[i])
                        )

                    if (
                        i < len(soil_28_100)
                        and soil_28_100[i] is not None
                    ):
                        layers.append(
                            float(soil_28_100[i])
                        )

                    if layers:

                        hourly_soil.append(
                            sum(layers) / len(layers)
                        )

                if hourly_soil:

                    soil_moisture = (
                        sum(hourly_soil)
                        / len(hourly_soil)
                    )

                else:

                    soil_moisture = None

                results.append({

                    "latitude": group["latitude"],

                    "longitude": group["longitude"],

                    "rainfall_24h_mm":
                        rainfall_24h_mm,

                    "soil_moisture":
                        soil_moisture,

                })

            return results

        except requests.RequestException as exc:

            if attempt == 2:

                raise RuntimeError(
                    f"API failed after 3 attempts: "
                    f"{exc}"
                )

            wait_time = RETRY_DELAYS[attempt]

            print(
                f"API error: {exc}"
            )

            print(
                f"Retrying in {wait_time}s..."
            )

            time.sleep(wait_time)


# ============================================================
# SAVE WEATHER GROUP DATA
# ============================================================

def save_weather_groups(results):

    with WEATHER_FILE.open(
        "w",
        newline="",
        encoding="utf-8"
    ) as file:

        writer = csv.DictWriter(
            file,
            fieldnames=[
                "latitude",
                "longitude",
                "rainfall_24h_mm",
                "soil_moisture"
            ]
        )

        writer.writeheader()

        writer.writerows(results)


# ============================================================
# MAP WEATHER BACK TO GRID CELLS
# ============================================================

def generate_final_grid_file(
    grid_rows,
    weather_results
):

    weather_lookup = {}

    for weather in weather_results:

        key = (
            float(weather["latitude"]),
            float(weather["longitude"])
        )

        weather_lookup[key] = weather

    print(
        f"Weather groups available: "
        f"{len(weather_lookup)}"
    )

    results = []

    missing_weather = 0

    for row in grid_rows:

        lat_key = round(
            float(row["latitude"]),
            SPATIAL_PRECISION
        )

        lon_key = round(
            float(row["longitude"]),
            SPATIAL_PRECISION
        )

        key = (
            lat_key,
            lon_key
        )

        weather = weather_lookup.get(key)

        if weather is None:

            missing_weather += 1

            continue

        rainfall = weather[
            "rainfall_24h_mm"
        ]

        soil = weather[
            "soil_moisture"
        ]

        # Both fields must exist.
        #
        # rainfall = 0 is VALID.
        #
        # None means API did not return the value.

        if rainfall is None or soil is None:

            missing_weather += 1

            continue

        results.append({

            "grid_id":
                row["id"],

            "latitude":
                row["latitude"],

            "longitude":
                row["longitude"],

            "rainfall_24h_mm":
                rainfall,

            "soil_moisture":
                soil

        })

    print(
        f"Final rows generated: "
        f"{len(results)}"
    )

    print(
        f"Rows without usable weather: "
        f"{missing_weather}"
    )

    with FINAL_FILE.open(
        "w",
        newline="",
        encoding="utf-8"
    ) as file:

        writer = csv.DictWriter(
            file,
            fieldnames=[
                "grid_id",
                "latitude",
                "longitude",
                "rainfall_24h_mm",
                "soil_moisture"
            ]
        )

        writer.writeheader()

        writer.writerows(results)

    return results


# ============================================================
# IMPORT INTO DATABASE
# ============================================================

def import_into_database(results):

    if not results:

        raise RuntimeError(
            "No weather rows available for import."
        )

    print()
    print("=" * 70)
    print("IMPORTING INTO POSTGRESQL")
    print("=" * 70)

    create_table = text("""
        CREATE TEMP TABLE weather_import (
            grid_id BIGINT PRIMARY KEY,
            rainfall_24h_mm DOUBLE PRECISION,
            soil_moisture DOUBLE PRECISION
        ) ON COMMIT DROP
    """)

    insert_rows = text("""
        INSERT INTO weather_import (
            grid_id,
            rainfall_24h_mm,
            soil_moisture
        )
        VALUES (
            :grid_id,
            :rainfall_24h_mm,
            :soil_moisture
        )
    """)

    update_rows = text("""
        UPDATE ner_grid_dynamic d

        SET
            rainfall_24h_mm =
                w.rainfall_24h_mm,

            soil_moisture =
                w.soil_moisture,

            updated_at = NOW()

        FROM weather_import w

        WHERE d.grid_id = w.grid_id
    """)

    values = [

        {
            "grid_id":
                row["grid_id"],

            "rainfall_24h_mm":
                row["rainfall_24h_mm"],

            "soil_moisture":
                row["soil_moisture"]

        }

        for row in results

    ]

    with engine.begin() as conn:

        conn.execute(
            create_table
        )

        conn.execute(
            insert_rows,
            values
        )

        result = conn.execute(
            update_rows
        )

        updated = result.rowcount

    print(
        f"Database rows updated: {updated}"
    )


# ============================================================
# MAIN
# ============================================================

def main():

    print("=" * 70)
    print("SPATIAL NER WEATHER COLLECTION")
    print("=" * 70)

    # --------------------------------------------------------
    # 1. Read incomplete rows
    # --------------------------------------------------------

    grid_rows = get_incomplete_grid_cells()

    print(
        f"Incomplete grid cells: "
        f"{len(grid_rows)}"
    )

    if not grid_rows:

        print(
            "There are no incomplete rows."
        )

        return

    # --------------------------------------------------------
    # 2. Group cells spatially
    # --------------------------------------------------------

    groups = make_weather_groups(
        grid_rows
    )

    print(
        f"Unique weather locations: "
        f"{len(groups)}"
    )

    print(
        f"Reduction factor: "
        f"{len(grid_rows) / len(groups):.1f}x"
    )

    # --------------------------------------------------------
    # 3. Convert groups into batches
    # --------------------------------------------------------

    group_list = list(
        groups.values()
    )

    batches = [

        group_list[i:i + API_BATCH_SIZE]

        for i in range(
            0,
            len(group_list),
            API_BATCH_SIZE
        )

    ]

    print(
        f"API requests required: "
        f"{len(batches)}"
    )

    print()

    # --------------------------------------------------------
    # 4. Fetch weather
    # --------------------------------------------------------

    all_weather = []

    for index, batch in enumerate(
        batches,
        start=1
    ):

        print(
            f"API batch "
            f"{index}/{len(batches)} "
            f"({len(batch)} locations)"
        )

        try:

            results = fetch_weather(
                batch
            )

            all_weather.extend(
                results
            )

            print(
                f"  received: "
                f"{len(results)}"
            )

        except Exception as exc:

            print(
                f"  FAILED: {exc}"
            )

            print(
                "Stopping collection. "
                "No PostgreSQL update will be performed."
            )

            return

    # --------------------------------------------------------
    # 5. Save representative weather
    # --------------------------------------------------------

    save_weather_groups(
        all_weather
    )

    print(
        f"\nSaved weather groups to:"
    )

    print(
        WEATHER_FILE
    )

    # --------------------------------------------------------
    # 6. Map weather to every grid cell
    # --------------------------------------------------------

    final_results = generate_final_grid_file(
        grid_rows,
        all_weather
    )

    # --------------------------------------------------------
    # 7. Safety check
    # --------------------------------------------------------

    if len(final_results) != len(grid_rows):

        print()
        print(
            "WARNING:"
        )

        print(
            f"Expected {len(grid_rows)} rows"
        )

        print(
            f"Generated {len(final_results)} rows"
        )

        print(
            "PostgreSQL import CANCELLED."
        )

        return

    # --------------------------------------------------------
    # 8. Import
    # --------------------------------------------------------

    import_into_database(
        final_results
    )

    print()
    print("=" * 70)
    print("ALL DONE")
    print("=" * 70)


# ============================================================
# ENTRY POINT
# ============================================================

if __name__ == "__main__":

    main()