"""Integration connection and LinkedIn OAuth endpoints."""

import imaplib
import smtplib
import ssl

import httpx
from fastapi import APIRouter, HTTPException, Query
from fastapi.responses import RedirectResponse

from app.core.config import get_settings

from app.providers.registry import ProviderRegistry
from app.schemas.authentication import (
    ConnectionsOverviewResponse,
    IntegrationConnectionInfo,
    LinkedInAuthorizeResponse,
    LinkedInDisconnectResponse,
)
from app.services.authentication.linkedin_auth import LinkedInAuthService
from app.services.authentication.linkedin_browser_auth import LinkedInBrowserAuthService
from app.services.connections import ConnectionsService

router = APIRouter(prefix="/connections", tags=["connections"])

_linkedin_auth = LinkedInAuthService()
_linkedin_browser_auth = LinkedInBrowserAuthService()
_registry = ProviderRegistry()
_connections_service = ConnectionsService(linkedin_auth=_linkedin_auth, registry=_registry)


@router.get("", response_model=ConnectionsOverviewResponse)
def get_connections() -> ConnectionsOverviewResponse:
    """Return connection statuses for all configured integrations."""
    return _connections_service.get_overview()


@router.get("/linkedin/authorize", response_model=LinkedInAuthorizeResponse)
def linkedin_authorize() -> LinkedInAuthorizeResponse:
    """Generate LinkedIn OAuth authorization URL with single-use state."""
    try:
        url, state, expires_at = _linkedin_auth.create_authorization_url()
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    return LinkedInAuthorizeResponse(authorization_url=url, state=state, expires_at=expires_at)


@router.get("/linkedin/callback")
def linkedin_callback(
    code: str | None = Query(default=None),
    state: str | None = Query(default=None),
    error: str | None = Query(default=None),
    error_description: str | None = Query(default=None),
) -> RedirectResponse:
    """Handle LinkedIn OAuth callback and redirect back to Integrations UI."""
    frontend_url = get_settings().frontend_origin.rstrip("/")
    if error:
        reason = error_description or error
        return RedirectResponse(url=f"{frontend_url}/integrations?linkedin=error&reason={reason}")
    if not code or not state:
        return RedirectResponse(
            url=f"{frontend_url}/integrations?linkedin=error&reason=Missing+code+or+state"
        )
    try:
        _linkedin_auth.exchange_code(code=code, state=state)
        return RedirectResponse(url=f"{frontend_url}/integrations?linkedin=connected")
    except ValueError as exc:
        return RedirectResponse(url=f"{frontend_url}/integrations?linkedin=error&reason={exc}")


@router.post("/linkedin/disconnect", response_model=LinkedInDisconnectResponse)
def linkedin_disconnect() -> LinkedInDisconnectResponse:
    """Disconnect the current server-side LinkedIn OAuth session."""
    _linkedin_auth.disconnect()
    return LinkedInDisconnectResponse(
        disconnected=True,
        message="LinkedIn session disconnected.",
    )


@router.post("/gemini/verify")
def verify_gemini_connection() -> dict[str, str]:
    """Verify Gemini API key using a minimal non-sensitive models list request."""
    settings = get_settings()
    if not settings.gemini_api_key:
        return {
            "status": "NOT_CONFIGURED",
            "message": "GEMINI_API_KEY is not configured in backend/.env.",
        }
    try:
        with httpx.Client(timeout=10.0) as client:
            resp = client.get(
                "https://generativelanguage.googleapis.com/v1beta/models",
                params={"key": settings.gemini_api_key},
            )
            if resp.status_code == 200:
                return {"status": "CONNECTED", "message": "Gemini API verified successfully."}
            if resp.status_code in {401, 403}:
                return {"status": "INVALID_CREDENTIALS", "message": "Invalid Gemini API key."}
            if resp.status_code == 429:
                return {"status": "RATE_LIMITED", "message": "Gemini API rate limit exceeded."}
            return {"status": "CONNECTION_FAILED", "message": f"Gemini returned {resp.status_code}."}
    except Exception:
        return {"status": "CONNECTION_FAILED", "message": "Unable to reach Gemini API."}


@router.post("/gmail/verify")
def verify_gmail_connection() -> dict[str, str]:
    """Verify Gmail SMTP authentication without sending any email."""
    settings = get_settings()
    if not settings.gmail_email or not settings.gmail_app_password:
        return {
            "status": "NOT_CONFIGURED",
            "message": "GMAIL_EMAIL or GMAIL_APP_PASSWORD is not configured in backend/.env.",
        }
    try:
        context = ssl.create_default_context()
        with smtplib.SMTP_SSL("smtp.gmail.com", 465, timeout=10, context=context) as server:
            server.login(settings.gmail_email, settings.gmail_app_password)
        return {"status": "CONNECTED", "message": "Gmail SMTP authenticated successfully."}
    except smtplib.SMTPAuthenticationError:
        return {"status": "AUTHENTICATION_FAILED", "message": "Invalid Gmail App Password."}
    except Exception:
        return {"status": "CONNECTION_FAILED", "message": "Unable to connect to Gmail SMTP."}


@router.post("/imap/verify")
def verify_imap_connection() -> dict[str, str]:
    """Verify Gmail IMAP read-only authentication without modifying mailbox."""
    settings = get_settings()
    if not settings.gmail_email or not settings.gmail_app_password:
        return {
            "status": "NOT_CONFIGURED",
            "message": "GMAIL_EMAIL or GMAIL_APP_PASSWORD is not configured in backend/.env.",
        }
    try:
        context = ssl.create_default_context()
        with imaplib.IMAP4_SSL("imap.gmail.com", 993, timeout=10, ssl_context=context) as mail:
            mail.login(settings.gmail_email, settings.gmail_app_password)
            mail.select("INBOX", readonly=True)
        return {"status": "CONNECTED", "message": "Gmail IMAP (read-only INBOX) verified."}
    except imaplib.IMAP4.error:
        return {"status": "AUTHENTICATION_FAILED", "message": "Invalid Gmail IMAP credentials."}
    except Exception:
        return {"status": "CONNECTION_FAILED", "message": "Unable to connect to Gmail IMAP."}


@router.get("/linkedin/browser/status")
def linkedin_browser_status() -> dict:
    """Return LinkedIn browser authentication and discovery authorization status."""
    return _linkedin_browser_auth.get_status()


@router.post("/linkedin/browser/connect")
def linkedin_browser_connect() -> dict:
    """Launch visible Chromium for manual LinkedIn authentication (5-minute timeout)."""
    return _linkedin_browser_auth.start_login(timeout_seconds=300)


@router.post("/linkedin/browser/cancel")
def linkedin_browser_cancel() -> dict:
    """Cancel an in-progress LinkedIn browser authentication."""
    return _linkedin_browser_auth.cancel_login()


@router.post("/linkedin/browser/disconnect")
def linkedin_browser_disconnect() -> dict:
    """Disconnect the saved LinkedIn browser session."""
    _linkedin_browser_auth.disconnect()
    return _linkedin_browser_auth.get_status()
