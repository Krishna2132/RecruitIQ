"""Shared Pydantic data contracts for job discovery and import providers."""

from datetime import UTC, datetime
from enum import StrEnum

from pydantic import BaseModel, Field


class ProviderType(StrEnum):
    """Supported job discovery and import provider identifiers."""

    LINKEDIN = "linkedin"
    CSV = "csv"
    JSON = "json"
    DEMO = "demo"


class ProviderAvailabilityStatus(StrEnum):
    """Operational availability of a provider."""

    AVAILABLE = "available"
    RESTRICTED = "restricted"
    NOT_CONFIGURED = "not_configured"
    UNAVAILABLE = "unavailable"


class ProviderCapabilities(BaseModel):
    """Capabilities supported by a job provider."""

    supports_live_search: bool = False
    supports_import: bool = False
    supports_24h_filter: bool = False
    supports_us_filter: bool = False
    requires_auth: bool = False


class ProviderError(BaseModel):
    """Row-level or operation-level provider error."""

    code: str
    message: str
    row_number: int | None = None
    field: str | None = None


class NormalizedJobRecord(BaseModel):
    """Standardized job record returned by all providers."""

    external_id: str | None = None
    source: ProviderType
    source_url: str | None = None
    title: str = Field(min_length=1)
    description: str = Field(min_length=1)
    company_name: str | None = None
    location: str | None = None
    country: str | None = None
    employment_type: str | None = None
    engagement_type: str | None = None
    published_at: datetime | None = None
    imported_at: datetime = Field(default_factory=lambda: datetime.now(UTC))
    recruiter_name: str | None = None
    recruiter_company: str | None = None
    recruiter_business_email: str | None = None
    recruiter_profile_url: str | None = None
    required_skills: list[str] = Field(default_factory=list)
    raw_text: str | None = None
    is_demo: bool = False


class ProviderResult(BaseModel):
    """Standardized result returned by provider fetch or import operations."""

    source: ProviderType
    status: ProviderAvailabilityStatus
    total_records: int = 0
    accepted_records: int = 0
    rejected_records: int = 0
    records: list[NormalizedJobRecord] = Field(default_factory=list)
    errors: list[ProviderError] = Field(default_factory=list)
