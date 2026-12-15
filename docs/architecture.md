# RecruitIQ — System Architecture

## 1. High-Level Architecture (Modular Monolith)
RecruitIQ uses a layered modular monolith so both the **Flagship Web UI** and the **Interactive Python CLI** share the exact same application services, domain rules, and persistence layer:
1. **Presentation Layer:** React/Vite/TS Web App & Rich CLI.
2. **REST API Layer:** FastAPI (`/api/v1/*`) with Pydantic validation and OpenAPI/Swagger docs.
3. **Application Services:** Discovery orchestration, Qualification runner, Candidate matching, Outreach workflow, Reply sync, Analytics.
4. **Domain & Business Rules:** Deterministic qualification rules, timestamp normalization, contact validation, compatibility scoring.
5. **Repository & Persistence:** SQLAlchemy 2.x + SQLite + Alembic migrations.
6. **External Integration Providers (Replaceable Interfaces):** Auth, Job Discovery, Email Delivery (SMTP), Inbox Sync (IMAP), AI Generation (Gemini), Document Processing (`python-docx`).

## 2. End-to-End Data Flow
```mermaid
flowchart LR
    UI["Web UI / Rich CLI"] --> API["FastAPI (/api/v1)"]
    API --> Auth["Auth & Provider Manager"]
    API --> Disc["Job Discovery"]
    Disc --> Qual["Explainable Qualification Engine"]
    Qual --> Rec["Recruiter Intelligence"]
    Qual --> Match["Candidate Matching"]
    Match --> Res["AI Resume Intelligence"]
    Res --> Draft["Email Draft Generation"]
    Draft --> Review["Operator Review & Approval"]
    Review --> Send["Email Delivery (Preview/Test/Live)"]
    Send --> Reply["IMAP Reply Sync & Follow-ups"]
    Reply --> Analytics["Analytics & Reporting"]
```

## 3. Replaceable Provider Interfaces
- `AuthProvider`: LinkedIn OAuth / session status, token expiry, revocation.
- `DiscoveryProvider`: `DemoDiscoveryProvider`, `ImportDiscoveryProvider` (CSV/JSON), and `LinkedInDiscoveryProvider` (blocked/pending approved access).
- `EmailDeliveryProvider`: `PreviewEmailProvider`, `GmailSMTPProvider` (STARTTLS:587 / SSL:465).
- `InboxSyncProvider`: `GmailIMAPProvider` (read-only `INBOX` sync).
- `AIProvider`: `GeminiProvider` (optional; core app works without it).
- `DocumentProvider`: `DocxDocumentProvider` (`python-docx` XML preservation).

## 4. Database Planning (SQLite + SQLAlchemy + Alembic)
Planned core entities:
- `JobPost`, `SearchExecution`, `QualificationResult`
- `Recruiter`, `SuppressedContact`
- `Candidate`, `CandidateSkill`, `CandidateMatch`, `Resume`
- `EmailTemplate`, `OutreachDraft`, `OutreachHistory`, `RecruiterReply`, `FollowUp`
- `AuditEvent`

CSV compatibility will be maintained for `recruiters.csv` and `email_sent_history.csv`.

## 5. REST API Planning (`/api/v1`)
- `GET /health`, `GET /connections`
- `POST /discovery/search`, `GET /discovery/history`
- `POST /jobs/import`, `GET /jobs`, `GET /jobs/{id}`, `POST /jobs/qualify`
- `GET /recruiters`, `GET /recruiters/{id}`
- `POST /candidates`, `GET /candidates`, `GET /candidates/{id}`, `POST /matching`
- `POST /resumes/upload`, `POST /resumes/tailor`
- `POST /outreach/preview`, `POST /outreach/approve`, `POST /outreach/send`, `GET /outreach/history`
- `POST /replies/sync`, `GET /replies`
- `GET /analytics`, `GET /export`, `GET /activity`

## 6. Security Boundaries
- Secrets stored only in `.env` (excluded from Git); never exposed to frontend.
- Strict CORS, parameterized SQLAlchemy queries, file type/size validation, path traversal prevention.
- Live email delivery disabled by default (`ENABLE_LIVE_EMAIL=false`); automated tests never contact real recruiters.
- Uploaded resumes and external job posts treated as untrusted data.
