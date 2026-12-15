"""LinkedIn Browser authentication manager using visible Playwright."""

from __future__ import annotations

import json
import threading
import time
from pathlib import Path
from typing import Any

SESSION_FILE = Path("session.json")


class LinkedInBrowserAuthService:
    """Manages visible Chromium login and session.json persistence for LinkedIn."""

    def __init__(self, session_path: Path = SESSION_FILE) -> None:
        self._session_path = session_path
        self._lock = threading.Lock()
        self._in_progress = False
        self._cancel_event = threading.Event()
        self._last_error: str | None = None
        self._started_at: float | None = None
        self._timeout_seconds = 300

    def has_valid_session(self) -> bool:
        """Return True if session.json exists and contains an active li_at cookie."""
        if not self._session_path.exists():
            return False
        try:
            data = json.loads(self._session_path.read_text(encoding="utf-8"))
            cookies = data.get("cookies", [])
            now = time.time()
            for cookie in cookies:
                if cookie.get("name") == "li_at" and cookie.get("value"):
                    expires = cookie.get("expires", -1)
                    if expires == -1 or expires > now:
                        return True
        except Exception:
            return False
        return False

    def get_status(self) -> dict[str, Any]:
        """Return separate authentication and discovery authorization statuses."""
        with self._lock:
            in_progress = self._in_progress
            last_error = self._last_error
            remaining = 0
            if in_progress and self._started_at is not None:
                remaining = max(0, int(self._timeout_seconds - (time.time() - self._started_at)))

        authenticated = self.has_valid_session()
        if in_progress:
            auth_status = "IN_PROGRESS"
            message = f"Waiting for manual LinkedIn login in Chromium ({remaining}s remaining)."
        elif authenticated:
            auth_status = "AUTHENTICATED"
            message = "LinkedIn browser session is active and saved."
        else:
            auth_status = "NOT_AUTHENTICATED"
            message = last_error or "No active LinkedIn browser session."

        return {
            "authenticated": authenticated,
            "auth_status": auth_status,
            "discovery_authorized": authenticated,
            "discovery_status": "AUTHORIZED" if authenticated else "REQUIRES_LOGIN",
            "in_progress": in_progress,
            "remaining_seconds": remaining,
            "message": message,
        }

    def start_login(self, timeout_seconds: int = 300) -> dict[str, Any]:
        """Launch visible Chromium for manual LinkedIn login (5-minute default timeout)."""
        with self._lock:
            if self._in_progress:
                return self.get_status()
            self._in_progress = True
            self._cancel_event.clear()
            self._last_error = None
            self._started_at = time.time()
            self._timeout_seconds = timeout_seconds

        thread = threading.Thread(
            target=self._run_login_browser,
            args=(timeout_seconds,),
            daemon=True,
        )
        thread.start()
        return self.get_status()

    def cancel_login(self) -> dict[str, Any]:
        """Cancel an in-progress browser authentication."""
        self._cancel_event.set()
        with self._lock:
            self._in_progress = False
            self._last_error = "LinkedIn browser authentication was cancelled."
        return self.get_status()

    def disconnect(self) -> None:
        """Remove saved LinkedIn browser session."""
        self._cancel_event.set()
        if self._session_path.exists():
            self._session_path.unlink()
        with self._lock:
            self._in_progress = False
            self._last_error = None

    def _run_login_browser(self, timeout_seconds: int) -> None:
        from playwright.sync_api import sync_playwright

        browser = None
        try:
            with sync_playwright() as p:
                browser = p.chromium.launch(headless=False)
                context = browser.new_context()
                page = context.new_page()
                page.goto("https://www.linkedin.com/login", wait_until="domcontentloaded", timeout=30000)

                deadline = time.time() + timeout_seconds
                while time.time() < deadline:
                    if self._cancel_event.is_set():
                        break

                    url = page.url.lower()
                    cookies = context.cookies()
                    has_li_at = any(c.get("name") == "li_at" and c.get("value") for c in cookies)
                    on_auth_wall = any(
                        token in url for token in ("/login", "/uas/login", "/checkpoint", "/authwall")
                    )

                    if has_li_at and not on_auth_wall:
                        context.storage_state(path=str(self._session_path))
                        with self._lock:
                            self._in_progress = False
                            self._last_error = None
                        return

                    time.sleep(1.5)

                with self._lock:
                    self._in_progress = False
                    if not self._cancel_event.is_set():
                        self._last_error = "LinkedIn login timed out after 5 minutes."
        except Exception as exc:
            with self._lock:
                self._in_progress = False
                self._last_error = f"Browser login error: {exc}"
        finally:
            if browser is not None:
                try:
                    browser.close()
                except Exception:
                    pass
