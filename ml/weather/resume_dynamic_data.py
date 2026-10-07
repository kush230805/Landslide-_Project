import time
import os

import requests
from dotenv import load_dotenv
from sqlalchemy import create_engine, text


# ============================================================
# CONFIGURATION
# ============================================================

load_dotenv()

DATABASE_URL = os.getenv("DATABASE_URL")

if not DATABASE_URL:
    raise ValueError("DATABASE_URL not found in .env file")


OPEN_METEO_URL = "https://api.open-meteo.com/v1/forecast"

# Start with 50.
# If this works reliably, you can increase it later.
BATCH_SIZE = 50

# Delay between API requests
REQUEST_DELAY = 1


# ============================================================
# DATABASE
# ============================================================

engine = create_engine(
    DATABASE_URL,
    pool_pre_ping=True
)


# ============================================================
# GET ONLY UNFILLED GRID CELLS
# ============================================================

def get_remaining_grid_cells():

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

    with engine.connect() as connection:
        result = connection.execute(query)
        rows = result.mappings().all()

    return rows


# ============================================================
# FETCH WEATHER
# ============================================================

def fetch_weather(grid_batch):

    latitudes = ",".join(
        str(row["latitude"])
        for row in grid_batch
    )

    longitudes = ",".join(
        str(row["longitude"])
        for row in grid_batch
    )

    params = {
        "latitude": latitudes,
        "longitude": longitudes,

        # Previous 24 hours
        "past_hours": 24,

        "hourly": (
            "precipitation,"
            "soil_moisture_0_to_7cm,"
            "soil_moisture_7_to_28cm,"
            "soil_moisture_28_to_100cm"
        ),

        "timezone": "Asia/Kolkata"
    }

    max_retries = 3

    for attempt in range(1, max_retries + 1):

        try:

            response = requests.get(
                OPEN_METEO_URL,
                params=params,
                timeout=60
            )

            response.raise_for_status()

            data = response.json()

            if isinstance(data, dict):
                data = [data]

            return data

        except requests.RequestException as e:

            print(
                f"API attempt {attempt}/{max_retries} failed: {e}"
            )

            if attempt < max_retries:

                wait_time = attempt * 5

                print(
                    f"Retrying in {wait_time} seconds..."
                )

                time.sleep(wait_time)

            else:
                raise


# ============================================================
# CALCULATE FEATURES
# ============================================================

def calculate_features(weather):

    hourly = weather["hourly"]

    # --------------------------------------------------------
    # 24-HOUR RAINFALL
    # --------------------------------------------------------

    precipitation = hourly.get(
        "precipitation",
        []
    )

    valid_rainfall = [
        value
        for value in precipitation
        if value is not None
    ]

    rainfall_24h_mm = sum(valid_rainfall)


    # --------------------------------------------------------
    # SOIL MOISTURE
    # --------------------------------------------------------

    sm_0_7 = hourly.get(
        "soil_moisture_0_to_7cm",
        []
    )

    sm_7_28 = hourly.get(
        "soil_moisture_7_to_28cm",
        []
    )

    sm_28_100 = hourly.get(
        "soil_moisture_28_to_100cm",
        []
    )

    hourly_moisture = []

    for a, b, c in zip(
        sm_0_7,
        sm_7_28,
        sm_28_100
    ):

        values = [
            value
            for value in [a, b, c]
            if value is not None
        ]

        if values:

            hourly_average = (
                sum(values) / len(values)
            )

            hourly_moisture.append(
                hourly_average
            )

    if hourly_moisture:

        soil_moisture = (
            sum(hourly_moisture)
            / len(hourly_moisture)
        )

    else:

        soil_moisture = None


    return {
        "rainfall_24h_mm": rainfall_24h_mm,
        "soil_moisture": soil_moisture
    }


# ============================================================
# UPDATE DATABASE
# ============================================================

def update_database(updates):

    if not updates:
        return

    query = text("""
        UPDATE ner_grid_dynamic
        SET
            rainfall_24h_mm = :rainfall_24h_mm,
            soil_moisture = :soil_moisture,
            updated_at = NOW()
        WHERE grid_id = :grid_id
    """)

    with engine.begin() as connection:

        connection.execute(
            query,
            updates
        )


# ============================================================
# RESUME UPDATE
# ============================================================

def resume_update():

    print("\n" + "=" * 70)
    print("RESUMING NER DYNAMIC DATA UPDATE")
    print("=" * 70)

    # --------------------------------------------------------
    # GET REMAINING CELLS
    # --------------------------------------------------------

    grid_cells = get_remaining_grid_cells()

    total_cells = len(grid_cells)

    print(
        f"Remaining cells: {total_cells:,}"
    )

    if total_cells == 0:

        print("\nAll cells are already filled.")
        return


    total_batches = (
        total_cells + BATCH_SIZE - 1
    ) // BATCH_SIZE

    print(
        f"Batch size: {BATCH_SIZE}"
    )

    print(
        f"Total batches: {total_batches:,}"
    )


    successful = 0
    failed = 0


    # --------------------------------------------------------
    # PROCESS BATCHES
    # --------------------------------------------------------

    for batch_number, start in enumerate(
        range(0, total_cells, BATCH_SIZE),
        start=1
    ):

        batch = grid_cells[
            start:start + BATCH_SIZE
        ]

        grid_ids = [
            row["id"]
            for row in batch
        ]

        print(
            f"\nBatch {batch_number}/{total_batches}"
            f" | Grid IDs {grid_ids[0]} - {grid_ids[-1]}"
        )


        try:

            # ------------------------------------------------
            # API
            # ------------------------------------------------

            weather_results = fetch_weather(
                batch
            )


            # ------------------------------------------------
            # PREPARE UPDATES
            # ------------------------------------------------

            updates = []

            for row, weather in zip(
                batch,
                weather_results
            ):

                features = calculate_features(
                    weather
                )

                updates.append({
                    "grid_id": row["id"],

                    "rainfall_24h_mm":
                        features["rainfall_24h_mm"],

                    "soil_moisture":
                        features["soil_moisture"]
                })


            # ------------------------------------------------
            # DATABASE
            # ------------------------------------------------

            update_database(updates)


            successful += len(updates)

            print(
                f"SUCCESS: {len(updates)} cells updated"
            )


        except Exception as e:

            failed += len(batch)

            print(
                f"FAILED: batch {batch_number}"
            )

            print(
                "Error:",
                str(e)
            )


        # Small delay
        time.sleep(REQUEST_DELAY)


    # --------------------------------------------------------
    # FINISHED
    # --------------------------------------------------------

    print("\n" + "=" * 70)
    print("RESUME UPDATE FINISHED")
    print("=" * 70)

    print(
        f"Successful: {successful:,}"
    )

    print(
        f"Failed: {failed:,}"
    )

    print("=" * 70)


# ============================================================
# MAIN
# ============================================================

if __name__ == "__main__":

    resume_update()