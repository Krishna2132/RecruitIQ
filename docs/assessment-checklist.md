# RecruitIQ — Assessment Requirement Traceability Matrix

Statuses: `Pending` | `In Progress` | `Implemented` | `Verified` | `Blocked` | `Deferred`

| ID | Requirement | Category | Status | Source / Endpoint | Tests | Notes / Blockers |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| REQ-01 | Authorized LinkedIn Authentication | Mandatory | Pending | `TBD` | `TBD` | Needs approved LinkedIn OAuth credentials |
| REQ-02 | Approved LinkedIn Post Discovery | Mandatory | Blocked | `TBD` | `TBD` | Basic OAuth lacks post search; CSV/Demo providers planned |
| REQ-03 | Keyword-Based Search (`Java Developer`, `C2C`, `Bench`, `Sales`, `W2`, `Full-Time`, `Hotlist`) | Mandatory | Pending | `TBD` | `TBD` | Two-stage discovery + qualification |
| REQ-04 | Last-24-Hours Publication Filtering (UTC) | Mandatory | Pending | `TBD` | `TBD` | Needs 24h boundary & missing timestamp tests |
| REQ-05 | US-Based Job Filtering | Mandatory | Pending | `TBD` | `TBD` | Deterministic US/non-US rules |
| REQ-06 | Recruiter Business Contact Extraction | Mandatory | Pending | `TBD` | `TBD` | Regex + validation + suppression |
| REQ-07 | Email Template-Based Outreach | Mandatory | Pending | `TBD` | `TBD` | Official template unavailable; temporary replaceable template |
| REQ-08 | Approved Email Delivery (Preview/Test/Live) | Mandatory | Pending | `TBD` | `TBD` | Live disabled by default |
| REQ-09 | Demonstration Video (5–7 min) | Mandatory | Pending | `TBD` | `N/A` | Phase 10 deliverable |
| DOC-01 | Multiple Candidate Profiles & Matching | Company Doc | Pending | `TBD` | `TBD` | Phase 4 |
| DOC-02 | CSV Compatibility (`recruiters.csv`, `email_sent_history.csv`) | Company Doc | Pending | `TBD` | `TBD` | Phase 4 & 5 |
| DOC-03 | AI Resume Customization (DOCX/PDF) | Company Doc | Pending | `TBD` | `TBD` | Optional Gemini/Word; Phase 7 |
| DOC-04 | Gmail IMAP Reply Sync & 7-Day Follow-ups | Company Doc | Pending | `TBD` | `TBD` | Phase 8 |
| DOC-05 | Interactive Rich CLI | Company Doc | Pending | `TBD` | `TBD` | Shares core services |
