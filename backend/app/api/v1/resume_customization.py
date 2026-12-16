"""AI Resume Customization & Alignment API endpoints."""

import json
from pathlib import Path
import uuid

import httpx
from docx import Document
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from reportlab.lib.pagesizes import letter
from reportlab.pdfgen import canvas
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.database import get_db
from app.models.candidate import Candidate
from app.models.job_post import JobPost
from app.models.resume import Resume
from app.schemas.ai import AIProviderStatus
from app.services.resume.keyword_alignment import calculate_keyword_alignment

router = APIRouter(prefix="/resumes/customizations", tags=["resume-customization"])


class AlignmentPreviewRequest(BaseModel):
    """Request payload for computing candidate-to-job keyword alignment."""

    candidate_id: int
    job_post_id: int


@router.get("/status")
def get_ai_customization_status() -> dict[str, str]:
    """Return current Gemini AI customization availability using live verification."""
    settings = get_settings()
    if not settings.gemini_api_key:
        return {
            "status": AIProviderStatus.NOT_CONFIGURED.value,
            "message": "Gemini API key is not configured. Alignment analysis remains available.",
        }
    try:
        with httpx.Client(timeout=8.0) as client:
            resp = client.get(
                "https://generativelanguage.googleapis.com/v1beta/models",
                params={"key": settings.gemini_api_key},
            )
            if resp.status_code == 200:
                return {
                    "status": "VERIFIED",
                    "message": "Gemini API verified and ready for live resume customization.",
                }
    except Exception:
        pass
    return {
        "status": AIProviderStatus.CONFIGURED_UNVERIFIED.value,
        "message": "Gemini API key configured; live verification failed.",
    }


@router.post("/alignment")
def compute_alignment(
    payload: AlignmentPreviewRequest,
    db: Session = Depends(get_db),  # noqa: B008
) -> dict[str, object]:
    """Compute deterministic keyword alignment between a candidate and a job."""
    cand = db.get(Candidate, payload.candidate_id)
    if cand is None:
        raise HTTPException(status_code=404, detail="Candidate not found.")
    job = db.get(JobPost, payload.job_post_id)
    if job is None:
        raise HTTPException(status_code=404, detail="Job post not found.")

    cand_skills = json.loads(cand.skills)
    req_skills = json.loads(job.required_skills)
    alignment = calculate_keyword_alignment(cand_skills, req_skills)
    return {
        "candidate_id": cand.id,
        "candidate_name": cand.full_name,
        "job_post_id": job.id,
        "job_title": job.title,
        **alignment,
    }


class CustomizeResumeRequest(BaseModel):
    candidate_id: int
    job_post_id: int
    resume_id: int | None = None


class GenerateDocumentsRequest(BaseModel):
    candidate_id: int
    job_post_id: int
    customized_summary: str
    tailored_bullets: list[str] = []


@router.post("/customize")
def customize_resume_with_gemini(
    payload: CustomizeResumeRequest,
    db: Session = Depends(get_db),  # noqa: B008
) -> dict[str, object]:
    """Generate factual, job-specific resume customization using Gemini API."""
    settings = get_settings()
    if not settings.gemini_api_key:
        raise HTTPException(status_code=400, detail="GEMINI_API_KEY is not configured.")
    cand = db.get(Candidate, payload.candidate_id)
    if cand is None:
        raise HTTPException(status_code=404, detail="Candidate not found.")
    job = db.get(JobPost, payload.job_post_id)
    if job is None:
        raise HTTPException(status_code=404, detail="Job post not found.")

    resume_text = ""
    if payload.resume_id:
        res = db.get(Resume, payload.resume_id)
        if res and res.extracted_text:
            resume_text = res.extracted_text[:3000]

    cand_skills = json.loads(cand.skills)
    prompt = (
        "You are an expert technical resume editor. Tailor the candidate's professional summary "
        "and 3 experience bullet points to align with the target job description.\n"
        "STRICT RULE: Use ONLY factual skills and experience from the candidate profile/resume. "
        "Do NOT fabricate any new skills, employers, or years of experience.\n"
        "Return valid JSON with keys: customized_summary (string), tailored_bullets (list of 3 strings), "
        "highlighted_changes (list of 2-3 short strings explaining what was tailored).\n\n"
        f"Candidate: {cand.full_name} ({cand.professional_title}, {cand.years_experience} yrs)\n"
        f"Skills: {', '.join(cand_skills)}\n"
        f"Resume Excerpt: {resume_text or cand.professional_title}\n\n"
        f"Target Job: {job.title} at {getattr(job, 'company_name', None) or 'Client'}\n"
        f"Job Description: {(job.description or '')[:2000]}"
    )

    models_to_try = ("gemini-3.5-flash-lite", "gemini-3.8-flash", "gemini-2.5-flash-lite")
    used_model = models_to_try[0]
    resp = None
    with httpx.Client(timeout=25.0) as client:
        for m in models_to_try:
            used_model = m
            url = f"https://generativelanguage.googleapis.com/v1beta/models/{m}:generateContent"
            resp = client.post(
                url,
                params={"key": settings.gemini_api_key},
                json={
                    "contents": [{"parts": [{"text": prompt}]}],
                    "generationConfig": {"responseMimeType": "application/json"},
                },
            )
            if resp.status_code == 200 or resp.status_code not in (429, 503, 404):
                break
    assert resp is not None
    if resp.status_code != 200:
        raise HTTPException(
            status_code=502,
            detail=f"Gemini API error ({resp.status_code}): {resp.text[:200]}",
        )
    data = resp.json()
    raw_text = (
        data.get("candidates", [{}])[0]
        .get("content", {})
        .get("parts", [{}])[0]
        .get("text", "{}")
    )
    parsed = json.loads(raw_text)
    return {
        "candidate_id": cand.id,
        "job_post_id": job.id,
        "model": "gemini-3.5-flash-lite",
        "original_summary": f"{cand.professional_title} with {cand.years_experience} years of experience in {', '.join(cand_skills[:8])}.",
        "customized_summary": parsed.get("customized_summary", ""),
        "tailored_bullets": parsed.get("tailored_bullets", []),
        "highlighted_changes": parsed.get("highlighted_changes", []),
    }


@router.post("/generate-documents")
def generate_customized_documents(
    payload: GenerateDocumentsRequest,
    db: Session = Depends(get_db),  # noqa: B008
) -> dict[str, object]:
    """Generate downloadable DOCX and PDF files for an approved customized resume."""
    cand = db.get(Candidate, payload.candidate_id)
    if cand is None:
        raise HTTPException(status_code=404, detail="Candidate not found.")
    job = db.get(JobPost, payload.job_post_id)
    if job is None:
        raise HTTPException(status_code=404, detail="Job post not found.")

    out_dir = Path(__file__).resolve().parents[3] / "resumes"
    out_dir.mkdir(parents=True, exist_ok=True)
    stem = f"cand_{cand.id}_job_{job.id}_{uuid.uuid4().hex[:6]}"
    docx_name = f"{stem}.docx"
    pdf_name = f"{stem}.pdf"
    docx_path = out_dir / docx_name
    pdf_path = out_dir / pdf_name

    doc = Document()
    doc.add_heading(cand.full_name, level=1)
    doc.add_paragraph(f"{cand.professional_title} | {cand.email}")
    doc.add_heading("Tailored Professional Summary", level=2)
    doc.add_paragraph(payload.customized_summary)
    if payload.tailored_bullets:
        doc.add_heading("Relevant Experience Highlights", level=2)
        for b in payload.tailored_bullets:
            doc.add_paragraph(b, style="List Bullet")
    doc.save(str(docx_path))

    c = canvas.Canvas(str(pdf_path), pagesize=letter)
    y = 750
    c.setFont("Helvetica-Bold", 16)
    c.drawString(50, y, cand.full_name)
    y -= 20
    c.setFont("Helvetica", 10)
    c.drawString(50, y, f"{cand.professional_title} | {cand.email}")
    y -= 30
    c.setFont("Helvetica-Bold", 12)
    c.drawString(50, y, "Tailored Professional Summary")
    y -= 18
    c.setFont("Helvetica", 10)
    for line in [payload.customized_summary[i : i + 90] for i in range(0, len(payload.customized_summary), 90)]:
        c.drawString(50, y, line)
        y -= 14
    if payload.tailored_bullets:
        y -= 12
        c.setFont("Helvetica-Bold", 12)
        c.drawString(50, y, "Relevant Experience Highlights")
        y -= 18
        c.setFont("Helvetica", 10)
        for b in payload.tailored_bullets:
            for line in [f"- {b}"[i : i + 90] for i in range(0, len(b) + 2, 90)]:
                c.drawString(50, y, line)
                y -= 14
    c.save()

    pdf_record = Resume(
        candidate_id=cand.id,
        original_filename=f"{cand.full_name.replace(' ', '_')}_{job.title[:20].replace(' ', '_')}_Tailored.pdf",
        storage_identifier=pdf_name,
        file_type="pdf",
        file_size=pdf_path.stat().st_size,
        file_hash=uuid.uuid4().hex,
        extraction_status="COMPLETED",
        extracted_text=payload.customized_summary,
    )
    docx_record = Resume(
        candidate_id=cand.id,
        original_filename=f"{cand.full_name.replace(' ', '_')}_{job.title[:20].replace(' ', '_')}_Tailored.docx",
        storage_identifier=docx_name,
        file_type="docx",
        file_size=docx_path.stat().st_size,
        file_hash=uuid.uuid4().hex,
        extraction_status="COMPLETED",
        extracted_text=payload.customized_summary,
    )
    db.add(pdf_record)
    db.add(docx_record)
    db.commit()
    db.refresh(pdf_record)
    db.refresh(docx_record)

    return {
        "pdf_resume_id": pdf_record.id,
        "docx_resume_id": docx_record.id,
        "pdf_download_url": f"/api/v1/resumes/{pdf_record.id}/download",
        "docx_download_url": f"/api/v1/resumes/{docx_record.id}/download",
    }
