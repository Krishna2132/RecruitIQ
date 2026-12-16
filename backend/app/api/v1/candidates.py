"""Candidate profile management API endpoints."""

import json

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import desc, select
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.models.candidate import Candidate
from app.schemas.candidate import CandidateCreateRequest, CandidateStatus, CandidateSummary
from app.services.candidates.skill_normalizer import normalize_skills

router = APIRouter(prefix="/candidates", tags=["candidates"])


def _to_summary(cand: Candidate) -> CandidateSummary:
    return CandidateSummary(
        id=cand.id,
        full_name=cand.full_name,
        email=cand.email,
        current_location=cand.current_location,
        professional_title=cand.professional_title,
        years_experience=cand.years_experience,
        skills=json.loads(cand.skills),
        preferred_engagement=cand.preferred_engagement,
        status=CandidateStatus(cand.status),
        consent_outreach=cand.consent_outreach,
        is_demo=cand.is_demo,
        created_at=cand.created_at,
    )


@router.post("", response_model=CandidateSummary, status_code=201)
def create_candidate(
    payload: CandidateCreateRequest,
    db: Session = Depends(get_db),  # noqa: B008
) -> CandidateSummary:
    """Create a new candidate profile with normalized skills."""
    existing = db.scalar(select(Candidate).where(Candidate.email == payload.email.lower()))
    if existing is not None:
        raise HTTPException(status_code=409, detail="Candidate with this email already exists.")

    cand = Candidate(
        full_name=payload.full_name,
        email=payload.email.lower(),
        phone=payload.phone,
        current_location=payload.current_location,
        professional_title=payload.professional_title,
        years_experience=payload.years_experience,
        skills=json.dumps(normalize_skills(payload.skills)),
        preferred_engagement=payload.preferred_engagement,
        remote_preference=payload.remote_preference,
        consent_outreach=payload.consent_outreach,
        consent_resume_processing=payload.consent_resume_processing,
        is_demo=False,
    )
    db.add(cand)
    db.commit()
    db.refresh(cand)
    return _to_summary(cand)


@router.get("", response_model=list[CandidateSummary])
def list_candidates(
    db: Session = Depends(get_db),  # noqa: B008
) -> list[CandidateSummary]:
    """List candidate profiles."""
    rows = db.scalars(
        select(Candidate).where(Candidate.is_demo.is_(False)).order_by(desc(Candidate.created_at))
    ).all()
    return [_to_summary(c) for c in rows]


@router.get("/{candidate_id}", response_model=CandidateSummary)
def get_candidate(
    candidate_id: int,
    db: Session = Depends(get_db),  # noqa: B008
) -> CandidateSummary:
    """Return a single candidate profile."""
    cand = db.get(Candidate, candidate_id)
    if cand is None:
        raise HTTPException(status_code=404, detail="Candidate not found.")
    return _to_summary(cand)


@router.post("/{candidate_id}/archive", response_model=CandidateSummary)
def archive_candidate(
    candidate_id: int,
    db: Session = Depends(get_db),  # noqa: B008
) -> CandidateSummary:
    """Archive a candidate profile."""
    cand = db.get(Candidate, candidate_id)
    if cand is None:
        raise HTTPException(status_code=404, detail="Candidate not found.")
    cand.status = CandidateStatus.ARCHIVED.value
    db.commit()
    db.refresh(cand)
    return _to_summary(cand)


@router.delete("/{candidate_id}", status_code=204)
def delete_candidate(
    candidate_id: int,
    db: Session = Depends(get_db),  # noqa: B008
) -> None:
    """Permanently delete a candidate and their associated resumes."""
    cand = db.get(Candidate, candidate_id)
    if cand is None:
        raise HTTPException(status_code=404, detail="Candidate not found.")
    db.delete(cand)
    db.commit()
