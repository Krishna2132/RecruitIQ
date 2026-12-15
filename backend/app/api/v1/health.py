"""Health check API endpoint."""

from fastapi import APIRouter

from app.core.config import get_settings
from app.core.database import check_database_health
from app.schemas.health import HealthResponse

router = APIRouter(tags=["health"])


@router.get("/health", response_model=HealthResponse)
def health_check() -> HealthResponse:
    """Return service health, database status, and active provider modes."""
    settings = get_settings()
    db_ok = check_database_health()
    return HealthResponse(
        status="ok" if db_ok else "degraded",
        app_name=settings.app_name,
        environment=settings.app_env,
        database="connected" if db_ok else "unavailable",
        discovery_provider=settings.discovery_provider,
        email_delivery_mode=settings.email_delivery_mode,
    )
