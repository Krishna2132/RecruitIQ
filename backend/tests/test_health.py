"""Tests for application health endpoint and configuration."""

from fastapi.testclient import TestClient

from app.main import app


def test_health_endpoint_returns_ok() -> None:
    """GET /api/v1/health should return 200 with expected fields."""
    client = TestClient(app)
    response = client.get("/api/v1/health")
    assert response.status_code == 200
    payload = response.json()
    assert payload["app_name"] == "RecruitIQ"
    assert payload["status"] in {"ok", "degraded"}
    assert payload["discovery_provider"] == "demo"
    assert payload["email_delivery_mode"] == "preview"
