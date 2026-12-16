"""Recruiter intelligence API endpoints."""

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import desc, select
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.models.job_post import JobPost
from app.models.recruiter import Recruiter
from app.models.recruiter_job import RecruiterJob
from app.schemas.recruiter import ContactStatus, RecruiterSummary, RecruiterUpdateRequest

router = APIRouter(prefix="/recruiters", tags=["recruiters"])


def _to_summary(rec: Recruiter) -> RecruiterSummary:
    return RecruiterSummary(
        id=rec.id,
        full_name=rec.full_name,
        company_name=rec.company_name,
        business_email=rec.business_email,
        profile_url=rec.profile_url,
        contact_status=ContactStatus(rec.contact_status),
        contact_completeness=rec.contact_completeness,
        is_demo=rec.is_demo,
        is_suppressed=rec.is_suppressed,
        created_at=rec.created_at,
    )


@router.get("", response_model=list[RecruiterSummary])
def list_recruiters(
    limit: int = 50,
    db: Session = Depends(get_db),  # noqa: B008
) -> list[RecruiterSummary]:
    """List extracted recruiter profiles."""
    rows = db.scalars(
        select(Recruiter)
        .where(Recruiter.is_demo.is_(False))
        .order_by(desc(Recruiter.created_at))
        .limit(limit)
    ).all()
    return [_to_summary(r) for r in rows]


@router.post("/extract")
def extract_recruiters_from_jobs(
    db: Session = Depends(get_db),  # noqa: B008
) -> dict[str, int]:
    """Extract and deduplicate recruiter profiles from persisted job posts."""
    jobs = db.scalars(select(JobPost).where(JobPost.is_demo.is_(False))).all()
    created = 0
    linked = 0

    for job in jobs:
        if not job.recruiter_business_email and not job.recruiter_name:
            continue

        email = job.recruiter_business_email.lower() if job.recruiter_business_email else None
        existing = (
            db.scalar(select(Recruiter).where(Recruiter.business_email == email))
            if email
            else None
        )
        if existing is None:
            status = (
                ContactStatus.DEMO_ONLY.value
                if job.is_demo
                else (ContactStatus.AVAILABLE.value if email else ContactStatus.MISSING.value)
            )
            completeness = (40 if job.recruiter_name else 0) + (60 if email else 0)
            existing = Recruiter(
                full_name=job.recruiter_name,
                company_name=job.recruiter_company or job.company_name,
                business_email=email,
                profile_url=job.recruiter_profile_url,
                contact_status=status,
                contact_completeness=completeness,
                is_demo=job.is_demo,
            )
            db.add(existing)
            db.flush()
            created += 1

        link = db.scalar(
            select(RecruiterJob).where(
                RecruiterJob.recruiter_id == existing.id,
                RecruiterJob.job_post_id == job.id,
            )
        )
        if link is None:
            db.add(
                RecruiterJob(
                    recruiter_id=existing.id,
                    job_post_id=job.id,
                    source_url=job.source_url,
                )
            )
            linked += 1

    db.commit()
    return {"recruiters_created": created, "jobs_linked": linked}


@router.post("/{recruiter_id}/suppress", response_model=RecruiterSummary)
def suppress_recruiter(
    recruiter_id: int,
    db: Session = Depends(get_db),  # noqa: B008
) -> RecruiterSummary:
    """Mark a recruiter as suppressed (opt-out)."""
    rec = db.get(Recruiter, recruiter_id)
    if rec is None:
        raise HTTPException(status_code=404, detail="Recruiter not found.")
    rec.is_suppressed = True
    rec.contact_status = ContactStatus.SUPPRESSED.value
    db.commit()
    db.refresh(rec)
    return _to_summary(rec)


@router.patch("/{recruiter_id}", response_model=RecruiterSummary)
def update_recruiter(
    recruiter_id: int,
    payload: RecruiterUpdateRequest,
    db: Session = Depends(get_db),  # noqa: B008
) -> RecruiterSummary:
    """Update recruiter profile fields."""
    rec = db.get(Recruiter, recruiter_id)
    if rec is None:
        raise HTTPException(status_code=404, detail="Recruiter not found.")
    if payload.full_name is not None:
        rec.full_name = payload.full_name
    if payload.company_name is not None:
        rec.company_name = payload.company_name
    if payload.is_suppressed is not None:
        rec.is_suppressed = payload.is_suppressed
    db.commit()
    db.refresh(rec)
    return _to_summary(rec)
