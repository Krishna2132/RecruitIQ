"""User-assisted Playwright browser discovery provider (visible Chromium, no CAPTCHA bypass)."""

import re
from datetime import UTC, datetime
from pathlib import Path
from urllib.parse import quote_plus

from app.providers.base import BaseJobProvider, ProviderFetchRequest
from app.schemas.provider import (
    NormalizedJobRecord,
    ProviderAvailabilityStatus,
    ProviderCapabilities,
    ProviderError,
    ProviderResult,
    ProviderType,
)

_SESSION_PATH = Path("session.json")
_EMAIL_RE = re.compile(r"[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}")


class PlaywrightBrowserProvider(BaseJobProvider):
    """Launch a visible Chromium browser for user-controlled LinkedIn post discovery."""

    @property
    def provider_type(self) -> ProviderType:
        return ProviderType.BROWSER

    def get_status(self) -> ProviderAvailabilityStatus:
        try:
            import playwright.sync_api  # noqa: F401

            return ProviderAvailabilityStatus.AVAILABLE
        except ImportError:
            return ProviderAvailabilityStatus.UNAVAILABLE

    def get_capabilities(self) -> ProviderCapabilities:
        return ProviderCapabilities(
            supports_live_search=True,
            supports_import=False,
            supports_24h_filter=True,
            supports_us_filter=True,
            requires_auth=True,
        )

    def fetch_jobs(self, request: ProviderFetchRequest) -> ProviderResult:
        try:
            from playwright.sync_api import sync_playwright
        except ImportError:
            return ProviderResult(
                source=self.provider_type,
                status=ProviderAvailabilityStatus.UNAVAILABLE,
                errors=[
                    ProviderError(
                        code="PLAYWRIGHT_MISSING",
                        message="Playwright is not installed in backend/.venv.",
                    )
                ],
            )

        from app.services.authentication.linkedin_browser_auth import LinkedInBrowserAuthService

        auth_service = LinkedInBrowserAuthService(session_path=_SESSION_PATH)
        if not auth_service.has_valid_session():
            return ProviderResult(
                source=self.provider_type,
                status=ProviderAvailabilityStatus.UNAVAILABLE,
                errors=[
                    ProviderError(
                        code="LINKEDIN_SESSION_REQUIRED",
                        message="LinkedIn browser session is missing or expired. Click 'Connect LinkedIn Browser' on the Integrations page.",
                    )
                ],
            )

        query_parts = [p for p in request.keywords if p] if request.keywords else []
        target_role = getattr(request, "target_role", None)
        if target_role and target_role.lower() not in " ".join(query_parts).lower():
            query_parts.insert(0, target_role)
        keywords = " ".join(query_parts) if query_parts else "Java Developer C2C"
        search_url = (
            "https://www.linkedin.com/search/results/content/"
            f"?keywords={quote_plus(keywords)}"
            "&datePosted=%22past-24h%22"
            "&sortBy=%22date_posted%22"
            "&geoUrn=%5B%22103644278%22%5D"
        )

        records: list[NormalizedJobRecord] = []
        try:
            with sync_playwright() as p:
                browser = p.chromium.launch(headless=False)
                context_kwargs = (
                    {"storage_state": str(_SESSION_PATH)} if _SESSION_PATH.exists() else {}
                )
                context = browser.new_context(**context_kwargs)
                page = context.new_page()
                page.goto(search_url, timeout=30000)

                # Handle expired session or security checkpoint gracefully without bypassing
                if any(t in page.url.lower() for t in ("/login", "/uas/login", "/checkpoint", "/authwall")):
                    browser.close()
                    return ProviderResult(
                        source=self.provider_type,
                        status=ProviderAvailabilityStatus.UNAVAILABLE,
                        errors=[
                            ProviderError(
                                code="LINKEDIN_CHECKPOINT_OR_EXPIRED",
                                message="LinkedIn session expired or hit a security checkpoint. Please reconnect on the Integrations page.",
                            )
                        ],
                    )

                context.storage_state(path=str(_SESSION_PATH))
                page.wait_for_timeout(4000)
                page.mouse.wheel(0, 1200)
                page.wait_for_timeout(2000)

                posts = page.locator(
                    'div.feed-shared-update-v2, div[data-urn*="activity"], li.reusable-search__result-container'
                ).all()[: request.max_records]
                raw_texts = [p_el.inner_text().strip() for p_el in posts]
                if not raw_texts and page.locator("main").count() > 0:
                    main_text = page.locator("main").inner_text()
                    raw_texts = [
                        c.strip() for c in main_text.split("Feed post") if len(c.strip()) > 80
                    ][: request.max_records]

                for idx, text in enumerate(raw_texts, start=1):
                    if not text:
                        continue
                    emails = _EMAIL_RE.findall(text)
                    first_line = text.splitlines()[0][:120] if text.splitlines() else "LinkedIn Post"
                    records.append(
                        NormalizedJobRecord(
                            external_id=f"browser-{idx}-{hash(text[:80])}",
                            source=self.provider_type,
                            title=first_line,
                            description=text[:2000],
                            country="US",
                            published_at=datetime.now(UTC),
                            recruiter_name=first_line,
                            recruiter_business_email=emails[0] if emails else None,
                            is_demo=False,
                        )
                    )
                browser.close()
        except Exception as exc:
            return ProviderResult(
                source=self.provider_type,
                status=ProviderAvailabilityStatus.RESTRICTED,
                errors=[
                    ProviderError(
                        code="BROWSER_DISCOVERY_ERROR",
                        message=f"Browser discovery stopped: {exc}",
                    )
                ],
            )

        return ProviderResult(
            source=self.provider_type,
            status=ProviderAvailabilityStatus.AVAILABLE,
            total_records=len(records),
            accepted_records=len(records),
            rejected_records=0,
            records=records,
        )
