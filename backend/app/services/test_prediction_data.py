from backend.app.core.database import SessionLocal
from backend.app.services.prediction_service import (
    fetch_prediction_dataframe,
    validate_dataframe,
    prepare_model_input,
)


def main():

    db = SessionLocal()

    try:

        print("Fetching data...")

        df = fetch_prediction_dataframe(db)

        print("\nDataFrame shape:")
        print(df.shape)

        print("\nColumns:")
        print(df.columns.tolist())

        validate_dataframe(df)

        print("\nData validation: PASSED")

        X = prepare_model_input(df)

        print("\nModel input shape:")
        print(X.shape)

        print("\nModel features:")
        print(X.columns.tolist())

        print("\nFirst 5 rows:")
        print(X.head())

    finally:
        db.close()


if __name__ == "__main__":
    main()