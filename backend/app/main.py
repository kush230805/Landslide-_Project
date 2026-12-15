from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from backend.app.models.ner_grid import NerGrid
from backend.app.models.ner_grid_dynamic import NerGridDynamic
from backend.app.models.prediction import (
    PredictionRun,
    RiskPrediction,
)
# email=kush2005@gmail.com 
# password=Kush2005


from backend.app.api.v1.predictions import (
    router as predictions_router,
)

from backend.app.api.v1.summary import (
    router as summary_router,
)

from backend.app.api.v1.health import (
    router as health_router,
)

from backend.app.api.v1.risk_map import (
    router as risk_map_router,
)

from backend.app.api.v1.status import (
    router as status_router,
)

from backend.app.api.v1.locations import (
    router as locations_router,
)
from backend.app.api.v1.auth import (
    router as auth_router,
)


app = FastAPI(
    title="Landslide Risk Monitoring System",
    description=(
        "A system to monitor and assess landslide risks "
        "using real-time data and predictive analytics."
    ),
    version="1.0.0",
)


# ---------------------------------------------------------------------------
# CORS
# ---------------------------------------------------------------------------

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "http://192.168.1.10:3000",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ---------------------------------------------------------------------------
# API routers
# ---------------------------------------------------------------------------

app.include_router(
    predictions_router
)

app.include_router(
    summary_router
)

app.include_router(
    risk_map_router
)

app.include_router(
    health_router
)

app.include_router(
    status_router,
    prefix="/api/v1",
)

app.include_router(
    locations_router
)
app.include_router(
    auth_router
)


# ---------------------------------------------------------------------------
# Root endpoints
# ---------------------------------------------------------------------------

@app.get("/")
def home():
    return {
        "message": (
            "Welcome to the Landslide Risk "
            "Monitoring System API!"
        )
    }


@app.get("/health")
def status():
    return {
        "status": "Ok"
    }