# RecruitIQ — Requirements Specification

## 1. Confirmed Mandatory Assessment Requirements
1. **Authorized LinkedIn Authentication:** OAuth/approved session management, connection status, token expiration, logout/revocation.
2. **Relevant LinkedIn Post Discovery:** Approved post discovery with replaceable provider interface.
3. **Keyword-Based Searching:** Required keywords: `Java Developer`, `C2C`, `Bench`, `Sales`, `W2`, `Full-Time`, `Hotlist`.
4. **Last-24-Hours Publication Filtering:** Separate actual publication timestamp from ingestion timestamp; normalize to UTC; flag missing/unverifiable timestamps as `Needs Review`.
5. **US-Based Job Filtering:** Deterministic US location validation and non-US exclusion.
6. **Recruiter Business Contact Extraction:** Extract, validate, normalize, and store hiring-related business emails explicitly provided in authorized/user-supplied data.
7. **Email Template-Based Outreach:** Configurable, replaceable template (temporary template used until official company template is provided).
8. **Approved Email Delivery:** Human-in-the-loop approval queue; Preview, Test, and Live modes (Live disabled by default).
9. **Traceability & Demonstration:** Requirement traceability matrix and 5–7 minute demonstration video.

## 2. Additional Company Documentation Requirements (`C2C_project_documentation.pdf`)
- Multiple candidate profiles (`CANDIDATE_ROLES`, `CLIENTS`) and role-specific search configuration.
- Strict job qualification (bench marketing, candidate sales, hotlist, W2-only, Full-Time-only, domain mismatch).
- Recruiter contact management and CSV compatibility (`recruiters.csv`, `email_sent_history.csv`).
- Duplicate outreach prevention per candidate/recruiter.
- AI resume customization (Gemini primary, fallback chains) with DOCX XML formatting preservation and optional PDF export.
- Personalized email hooks using JD keywords.
- Gmail SMTP (STARTTLS/SSL) and Gmail IMAP (read-only inbox sync).
- Threaded follow-ups (`In-Reply-To`, `References`, default 7-day interval).
- Analytics reporting (HTML/CSV exports).
- Interactive Rich CLI and `.env` configuration.

## 3. Proposed Enhancements (Beyond Base Documentation)
- **Modular Monolith:** FastAPI REST API + SQLite/SQLAlchemy/Alembic + React/Vite/TS flagship web UI sharing core services with the CLI.
- **Explainable Qualification Engine:** Deterministic rule evaluations with `rule_id`, `result`, `explanation`, `supporting_evidence`, and `evaluated_at`.
- **Two-Stage Discovery & Qualification:** Resolves the keyword conflict (see Section 4).
- **Flagship UI/UX:** Dark-first enterprise SaaS interface, `Ctrl+K` command palette, Live Activity Console, and US geographic analytics.

## 4. Requirement Conflict Resolution
- **Conflict:** Assessment requires `Bench`, `Sales`, `W2`, `Full-Time`, and `Hotlist` as search keywords, while company documentation excludes posts containing bench/hotlist/full-time concepts.
- **Resolution:** Separate **Discovery Stage** (retrieves posts using all required keywords) from **Qualification Stage** (evaluates actual hiring intent, contract eligibility, location, role, and 24h window). Posts are never blindly rejected solely for containing a keyword.

## 5. Assumptions, Missing Assets & External Restrictions
- **Missing Credentials:** LinkedIn OAuth, Gmail App Password, and Gemini API keys are not yet provisioned.
- **Missing Official Template:** Official company email template is unavailable; a clearly labelled temporary template will be used.
- **LinkedIn API Restrictions:** Basic OAuth does not grant arbitrary post-search access; Playwright scraping must not bypass CAPTCHA, MFA, or rate limits. Live discovery remains `Blocked/Pending` until approved access is available; CSV/JSON import and synthetic demo providers will be fully functional.
- **Reference Video:** `https://youtu.be/CGZ1gUukQm8` could not be accessed in this environment.
