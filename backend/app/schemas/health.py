"""Pydantic schemas for application health checks."""

from pydantic import BaseModel


class HealthResponse(BaseModel):
    """Response payload for GET /api/v1/health."""

    status: str
    app_name: str
    environment: str
    database: str
    discovery_provider: str
    email_delivery_mode: str
