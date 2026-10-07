"""
Parallel weather collector for NER landslide project.

Purpose
-------
Collect missing dynamic weather data into local CSV chunk files first.
It does NOT modify PostgreSQL while collecting.

After collection is complete, run the importer section/file separately.

Important:
- Existing complete rows are skipped.
- A row is incomplete if rainfall OR soil_moisture is NULL.
- rainfall = 0 is valid and is NOT treated as missing.
- Each worker writes its own CSV file.
- The number of workers is deliberately limited to reduce HTTP 429 errors.

Run:
    python ml/weather/parallel_weather_collector.py

Stop safely:
    Ctrl+C

You can restart later. Existing completed chunk files are skipped.
"""

import csv
import os
import time
from concurrent.futures import ThreadPoolExecutor, as_completed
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
    raise RuntimeError("DATABASE_URL not found in .env")

# Keep this moderate. More workers can cause more 429 responses.
NUM_WORKERS = 3

# Number of grid cells handled by one API request.
# 50 is intentionally conservative.
CHUNK_SIZE = 50

# Delay before retrying a rate-limited request.
RETRY_DELAYS = [20, 40, 60]

REQUEST_TIMEOUT = 60

OUTPUT_DIR = Path("ml/weather/weather_chunks")
OUTPUT_DIR.mkdir(parents=True, exist_ok=True)

FAILED_FILE = OUTPUT_DIR / "failed_grid_ids.csv"

API_URL = "https://api.open-meteo.com/v1/forecast"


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
    """
    Get only rows whose dynamic data is incomplete.

    0 rainfall is VALID.
    Only NULL means missing.
    """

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
        rows = conn.execute(query).mappings().all()

    return rows


# ============================================================
# WEATHER API
# ============================================================

def fetch_weather(grid_rows):
    """
    Fetch Open-Meteo data for one chunk.

    Returns:
        list of dictionaries
    """

    latitudes = ",".join(str(row["latitude"]) for row in grid_rows)
    longitudes = ",".join(str(row["longitude"]) for row in grid_rows)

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
                timeout=REQUEST_TIMEOUT,
            )

            # Explicit handling for rate limiting.
            if response.status_code == 429:
                wait_time = RETRY_DELAYS[attempt]

                print(
                    f"429 rate limit | retry {attempt + 1}/3 "
                    f"| waiting {wait_time}s"
                )

                if attempt < 2:
                    time.sleep(wait_time)
                    continue

                raise RuntimeError("Open-Meteo rate limit after 3 attempts")

            response.raise_for_status()

            data = response.json()

            # Open-Meteo returns a list when multiple coordinates
            # are supplied.
            if isinstance(data, dict):
                data = [data]

            results = []

            for row, weather in zip(grid_rows, data):

                hourly = weather.get("hourly", {})

                precipitation = hourly.get("precipitation", [])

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

                # ----------------------------
                # Rainfall
                # ----------------------------

                valid_precip = [
                    float(x)
                    for x in precipitation
                    if x is not None
                ]

                rainfall_24h_mm = (
                    sum(valid_precip)
                    if valid_precip
                    else None
                )

                # ----------------------------
                # Soil moisture
                # ----------------------------

                hourly_soil = []

                max_len = max(
                    len(soil_0_7),
                    len(soil_7_28),
                    len(soil_28_100),
                    default=0,
                )

                for i in range(max_len):

                    layers = []

                    for layer in (
                        soil_0_7,
                        soil_7_28,
                        soil_28_100,
                    ):
                        if i < len(layer) and layer[i] is not None:
                            layers.append(float(layer[i]))

                    if layers:
                        hourly_soil.append(
                            sum(layers) / len(layers)
                        )

                soil_moisture = (
                    sum(hourly_soil) / len(hourly_soil)
                    if hourly_soil
                    else None
                )

                results.append({
                    "grid_id": row["id"],
                    "latitude": row["latitude"],
                    "longitude": row["longitude"],
                    "rainfall_24h_mm": rainfall_24h_mm,
                    "soil_moisture": soil_moisture,
                })

            return results

        except requests.RequestException as exc:

            if attempt == 2:
                raise RuntimeError(
                    f"API failed after 3 attempts: {exc}"
                ) from exc

            wait_time = RETRY_DELAYS[attempt]

            print(
                f"API error | retry {attempt + 1}/3 "
                f"| {exc} | waiting {wait_time}s"
            )

            time.sleep(wait_time)

    raise RuntimeError("Unexpected API failure")


# ============================================================
# SAVE CHUNK
# ============================================================

def save_chunk(chunk_number, results):

    output_file = OUTPUT_DIR / f"chunk_{chunk_number:05d}.csv"

    temp_file = output_file.with_suffix(".tmp")

    fieldnames = [
        "grid_id",
        "latitude",
        "longitude",
        "rainfall_24h_mm",
        "soil_moisture",
    ]

    # Write temp file first.
    # This prevents a partially written CSV from looking complete.
    with temp_file.open(
        "w",
        newline="",
        encoding="utf-8",
    ) as f:

        writer = csv.DictWriter(
            f,
            fieldnames=fieldnames,
        )

        writer.writeheader()
        writer.writerows(results)

    temp_file.replace(output_file)

    return output_file


# ============================================================
# WORKER
# ============================================================

def process_chunk(chunk_number, grid_rows):

    output_file = OUTPUT_DIR / f"chunk_{chunk_number:05d}.csv"

    # Resume support:
    # if the chunk already exists, do not call the API again.
    if output_file.exists():

        return {
            "chunk": chunk_number,
            "status": "already_done",
            "count": len(grid_rows),
            "file": str(output_file),
        }

    results = fetch_weather(grid_rows)

    # Make sure every requested grid row produced a result.
    returned_ids = {r["grid_id"] for r in results}
    requested_ids = {r["id"] for r in grid_rows}

    missing_ids = requested_ids - returned_ids

    if missing_ids:
        raise RuntimeError(
            f"API returned {len(missing_ids)} missing grid IDs"
        )

    # Do not mark a chunk complete if the API returned missing
    # dynamic values. It will be retried on the next run.
    incomplete_results = [
        r for r in results
        if r["rainfall_24h_mm"] is None
        or r["soil_moisture"] is None
    ]

    if incomplete_results:
        raise RuntimeError(
            f"{len(incomplete_results)} rows returned incomplete "
            f"weather data"
        )

    output_file = save_chunk(
        chunk_number,
        results,
    )

    return {
        "chunk": chunk_number,
        "status": "completed",
        "count": len(results),
        "file": str(output_file),
    }



# ============================================================
# IMPORT COLLECTED FILES INTO POSTGRESQL
# ============================================================

def get_chunk_files():
    return sorted(
        OUTPUT_DIR.glob("chunk_*.csv")
    )


def import_to_database(expected_grid_ids):
    """
    Import all completed CSV chunks in one controlled DB transaction.

    Data is first loaded into a temporary staging table and then
    ner_grid_dynamic is updated by matching grid_id.

    PostgreSQL remains untouched if validation fails.
    """

    files = get_chunk_files()

    if not files:
        raise RuntimeError("No completed chunk files found.")

    print()
    print("=" * 70)
    print("VALIDATING COLLECTED FILES")
    print("=" * 70)

    expected_ids = set(expected_grid_ids)
    collected = {}

    for file in files:

        with file.open(
            "r",
            newline="",
            encoding="utf-8",
        ) as f:

            reader = csv.DictReader(f)

            required = {
                "grid_id",
                "latitude",
                "longitude",
                "rainfall_24h_mm",
                "soil_moisture",
            }

            if not required.issubset(reader.fieldnames or []):
                raise RuntimeError(
                    f"{file} has invalid columns."
                )

            for row in reader:

                grid_id = int(row["grid_id"])

                if grid_id in collected:
                    raise RuntimeError(
                        f"Duplicate grid_id found: {grid_id}"
                    )

                if row["rainfall_24h_mm"] == "":
                    raise RuntimeError(
                        f"Missing rainfall for grid_id {grid_id}"
                    )

                if row["soil_moisture"] == "":
                    raise RuntimeError(
                        f"Missing soil moisture for grid_id {grid_id}"
                    )

                collected[grid_id] = {
                    "grid_id": grid_id,
                    "rainfall_24h_mm": float(
                        row["rainfall_24h_mm"]
                    ),
                    "soil_moisture": float(
                        row["soil_moisture"]
                    ),
                }

    collected_ids = set(collected)

    missing = expected_ids - collected_ids
    unexpected = collected_ids - expected_ids

    print(f"Expected rows:   {len(expected_ids)}")
    print(f"Collected rows:  {len(collected_ids)}")
    print(f"Missing rows:    {len(missing)}")
    print(f"Unexpected rows: {len(unexpected)}")

    if missing:
        raise RuntimeError(
            f"Cannot import: {len(missing)} expected grid IDs are missing."
        )

    if unexpected:
        raise RuntimeError(
            f"Cannot import: {len(unexpected)} unexpected grid IDs found."
        )

    print("Validation passed.")
    print()

    # --------------------------------------------------------
    # PostgreSQL transaction
    # --------------------------------------------------------

    print("=" * 70)
    print("IMPORTING INTO POSTGRESQL")
    print("=" * 70)

    create_staging = text("""
        CREATE TEMP TABLE weather_import (
            grid_id BIGINT PRIMARY KEY,
            rainfall_24h_mm DOUBLE PRECISION,
            soil_moisture DOUBLE PRECISION
        ) ON COMMIT DROP
    """)

    insert_staging = text("""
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

    update_dynamic = text("""
        UPDATE ner_grid_dynamic d
        SET
            rainfall_24h_mm = w.rainfall_24h_mm,
            soil_moisture = w.soil_moisture,
            updated_at = NOW()
        FROM weather_import w
        WHERE d.grid_id = w.grid_id
    """)

    with engine.begin() as conn:

        conn.execute(create_staging)

        # SQLAlchemy executemany; PostgreSQL handles the batch insert.
        conn.execute(
            insert_staging,
            list(collected.values()),
        )

        result = conn.execute(update_dynamic)

        updated = result.rowcount

    print(f"Database rows updated: {updated}")

    if updated != len(collected):
        raise RuntimeError(
            f"Expected to update {len(collected)} rows, "
            f"but PostgreSQL updated {updated}."
        )

    print("PostgreSQL import completed successfully.")



# ============================================================
# MAIN COLLECTION
# ============================================================

def main():

    print("=" * 70)
    print("PARALLEL NER WEATHER COLLECTION")
    print("=" * 70)

    rows = get_incomplete_grid_cells()

    total = len(rows)

    print(f"Incomplete grid cells: {total}")
    print(f"Workers: {NUM_WORKERS}")
    print(f"Chunk size: {CHUNK_SIZE}")
    print(f"Output: {OUTPUT_DIR}")
    print()

    if total == 0:
        print("No incomplete rows found.")
        return

    chunks = [
        rows[i:i + CHUNK_SIZE]
        for i in range(0, total, CHUNK_SIZE)
    ]

    total_chunks = len(chunks)

    print(f"Chunks required: {total_chunks}")
    print()
    print("Starting collection...")
    print("Press Ctrl+C to stop safely.")
    print()

    completed = 0
    failed = 0

    try:

        with ThreadPoolExecutor(
            max_workers=NUM_WORKERS
        ) as executor:

            future_map = {
                executor.submit(
                    process_chunk,
                    index + 1,
                    chunk,
                ): index + 1
                for index, chunk in enumerate(chunks)
            }

            for future in as_completed(future_map):

                chunk_number = future_map[future]

                try:

                    result = future.result()

                    completed += 1

                    print(
                        f"[{completed + failed}/{total_chunks}] "
                        f"Chunk {chunk_number}: "
                        f"{result['status']} "
                        f"({result['count']} rows)"
                    )

                except Exception as exc:

                    failed += 1

                    print(
                        f"[FAILED] Chunk {chunk_number}: {exc}"
                    )

                    with FAILED_FILE.open(
                        "a",
                        newline="",
                        encoding="utf-8",
                    ) as f:

                        writer = csv.writer(f)

                        writer.writerow([
                            chunk_number,
                            str(exc),
                        ])

    except KeyboardInterrupt:

        print()
        print("=" * 70)
        print("STOPPED BY USER")
        print("=" * 70)
        print("Completed chunk files have been preserved.")
        print("Run the same command again to resume.")
        print()

        # Do not delete completed files.
        return

    print()
    print("=" * 70)
    print("COLLECTION FINISHED")
    print("=" * 70)
    print(f"Completed chunks: {completed}")
    print(f"Failed chunks:    {failed}")
    print(f"Output directory: {OUTPUT_DIR}")
    print()

    if failed:
        print(
            "Some chunks failed. PostgreSQL was NOT modified."
        )
        print(
            "Run the same command again later. Existing successful "
            "chunk files will be skipped."
        )
        return

    # --------------------------------------------------------
    # Final validation + DB import
    # --------------------------------------------------------

    try:
        import_to_database(
            expected_grid_ids=[
                row["id"] for row in rows
            ]
        )

    except Exception as exc:
        print()
        print("=" * 70)
        print("IMPORT NOT COMPLETED")
        print("=" * 70)
        print(str(exc))
        print(
            "Collected files were preserved. "
            "PostgreSQL was not partially modified if validation failed."
        )


if __name__ == "__main__":
    main()
