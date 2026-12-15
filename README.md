# RecruitIQ

**Discover. Qualify. Connect.**  
*Intelligent C2C Recruitment & Outreach Automation*

## Overview
RecruitIQ is a modular recruitment intelligence platform designed for US staffing workflows. It helps discover relevant Corp-to-Corp (C2C) hiring opportunities, qualify job posts with explainable deterministic rules, manage recruiter contacts, match candidates, customize resumes, and track outreach communications through both a flagship web application and an interactive CLI.

## Current Status
- **Phase 0 — Foundation (In Progress):** Repository setup, requirements analysis, architecture planning, UI/UX design system, traceability matrix, and environment templates.
- Backend, frontend, CLI, and external integrations are planned for upcoming phases and are not yet implemented.

## Planned Architecture & Tech Stack
- **Backend:** Python 3.11+, FastAPI, Uvicorn, SQLAlchemy 2.x, SQLite, Alembic, Pydantic, Pytest, Ruff
- **Frontend:** React, Vite, TypeScript, Tailwind CSS, shadcn/ui, Radix UI, TanStack Table & Query, Motion, Recharts, Vitest
- **CLI:** Rich-based interactive Python CLI sharing core application services
- **Integrations (Replaceable Providers):** Authorized LinkedIn OAuth (pending approved access), CSV/JSON import, synthetic demo provider, Gmail SMTP/IMAP, Gemini API, `python-docx`

## Planned Repository Structure
```text
recruitiq/
├── backend/          # FastAPI app, domain rules, repositories, providers, tests
├── frontend/         # React + Vite + TypeScript flagship UI
├── cli/              # Interactive Python CLI
├── templates/        # Configurable email templates
├── demo/             # Synthetic demonstration datasets
├── scripts/          # Utility scripts
└── docs/             # Requirements, architecture, UI/UX design, roadmap, traceability
```

## Developer
**Krishna Israni** (`krishnaisrani2132k@gmail.com`)  
*API C2C Internship Hiring Assessment*
