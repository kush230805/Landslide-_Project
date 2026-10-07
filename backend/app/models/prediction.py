from datetime import datetime

from sqlalchemy import (
    BigInteger,
    DateTime,
    Float,
    ForeignKey,
    Integer,
    String,
    UniqueConstraint,
    func,
)
from sqlalchemy.orm import Mapped, mapped_column

from backend.app.core.database import Base


class PredictionRun(Base):
    __tablename__ = "prediction_runs"

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True)

    started_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
    )

    completed_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True),
        nullable=True,
    )

    status: Mapped[str] = mapped_column(
        String(20),
        nullable=False,
    )

    total_cells: Mapped[int] = mapped_column(
        Integer,
        default=0,
        nullable=False,
    )

    successful_cells: Mapped[int] = mapped_column(
        Integer,
        default=0,
        nullable=False,
    )

    failed_cells: Mapped[int] = mapped_column(
        Integer,
        default=0,
        nullable=False,
    )

    model_version: Mapped[str | None] = mapped_column(
        String(100),
        nullable=True,
    )


class RiskPrediction(Base):
    __tablename__ = "risk_predictions"

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True)

    run_id: Mapped[int] = mapped_column(
        ForeignKey("prediction_runs.id"),
        nullable=False,
    )

    grid_id: Mapped[int] = mapped_column(
        ForeignKey("ner_grid.id"),
        nullable=False,
    )

    probability: Mapped[float] = mapped_column(
        Float,
        nullable=False,
    )

    risk_level: Mapped[str] = mapped_column(
        String(20),
        nullable=False,
    )

    predicted_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
    )

    rainfall_24h_mm: Mapped[float | None] = mapped_column(Float, nullable=True)

    soil_moisture: Mapped[float | None] = mapped_column(
        Float,
        nullable=True,
    )

    __table_args__ = (
        UniqueConstraint(
            "run_id",
            "grid_id",
            name="uq_prediction_run_grid",
        ),
    )