# RecruitIQ — Development Roadmap

1. **Phase 0 — Foundation (Current):** Git setup, requirements, architecture, UI/UX design system, traceability matrix, roadmap, and `.env.example` templates.
2. **Phase 1 — Backend Foundation:** Python `.venv`, FastAPI, Pydantic Settings, SQLite/SQLAlchemy/Alembic, structured logging, `/api/v1/health`, error handling, and Pytest setup.
3. **Phase 2 — Authentication & Providers:** Provider interfaces, connection status, CSV/JSON import provider, synthetic demo provider, and authorized LinkedIn OAuth scaffold.
4. **Phase 3 — Discovery & Qualification:** Search orchestration, UTC timestamp normalization, 24h boundary rules, US location rules, C2C/W2/Bench/Hotlist qualification engine, and TDD unit tests.
5. **Phase 4 — Recruiters & Candidates:** Contact validation, suppression, candidate profiles, explainable matching, and CSV compatibility.
6. **Phase 5 — Email Outreach:** Replaceable templates, preview/approval queue, Gmail SMTP (`Test` & `Live` modes), duplicate prevention, and outreach history.
7. **Phase 6 — Flagship Frontend:** React + Vite + TS + Tailwind + shadcn/ui, custom design system, Command Center, Discovery Studio, Qualification Workspace, Recruiter & Candidate workspaces, Outreach Workspace, `Ctrl+K` palette, and visual verification.
8. **Phase 7 — AI Resume Intelligence:** `python-docx` parsing, Gemini integration, factual consistency checks, diff viewer, and optional PDF export.
9. **Phase 8 — Replies & Analytics:** Gmail IMAP sync, 7-day threaded follow-ups, analytics API, US map visualization, and Live Activity Console.
10. **Phase 9 — Quality Assurance:** End-to-end tests, security audit, performance review, and documentation verification.
11. **Phase 10 — Final Submission:** Synthetic demo dataset, screenshots, 5–7 min demo video, GitHub push, and HR submission email.
