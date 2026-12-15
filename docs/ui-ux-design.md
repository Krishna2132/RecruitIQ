# RecruitIQ — Flagship UI/UX Design System

## 1. Design Philosophy & Brand Identity
RecruitIQ is designed as an original enterprise SaaS platform inspired by the precision and speed of Linear, Vercel, Attio, Raycast, and Stripe Dashboard.
- **Custom SVG Brand Mark:** Represents intelligent discovery, recruitment connectivity, and data-driven decision-making, used consistently across navigation, auth, loading states, and favicon.

## 2. Color Tokens (Dark-First + Dedicated Light Theme)
| Token | Hex | Usage |
| :--- | :--- | :--- |
| `--bg-obsidian` | `#080B12` | Primary application background |
| `--surface-navy` | `#101620` | Primary cards & panels |
| `--surface-elevated` | `#151D2A` | Modals, drawers, hover states |
| `--border-slate` | `#1E293B` | Fine 1px structural borders |
| `--accent-teal` | `#2DD4BF` | Primary actions & active indicators |
| `--accent-violet` | `#A78BFA` | AI Resume Studio & intelligence |
| `--accent-blue` | `#60A5FA` | Discovery & search accents |
| `--status-emerald` | `#34D399` | Qualified / Success |
| `--status-amber` | `#FBBF24` | Needs Review / Warning |
| `--status-coral` | `#FB7185` | Rejected / Error |
| `--text-ice` | `#F8FAFC` | Primary text |
| `--text-muted` | `#94A3B8` | Secondary text |

## 3. Typography
- **UI Font:** `Inter` / `Geist` with tabular numerals for metrics.
- **Monospace Font:** `JetBrains Mono` / `Geist Mono` for logs, timestamps, API responses, and technical IDs.

## 4. Application Shell & Core Screens
- **Shell:** Animated collapsible sidebar, grouped navigation, breadcrumbs, integration health pills, notification center, theme switcher, and Raycast-inspired `Ctrl+K` command palette.
- **Recruitment Command Center:** Asymmetric bento dashboard with KPIs, interactive funnel, discovery trends, pending approvals, and live activity timeline.
- **Job Discovery Studio (Signature):** Advanced search builder with animated keyword chips, provider selector, and real-time execution stage tracker.
- **Explainable Qualification Workspace:** `Qualified` / `Rejected` / `Needs Review` tabs, TanStack Table, and right-side rule evaluation drawer.
- **Recruiter Intelligence:** Split-pane CRM directory with contact validation, source attribution, suppression status, and outreach history.
- **Candidate Workspace:** Table/card views, skill visualization, and explainable compatibility breakdown.
- **AI Resume Studio (Signature):** Side-by-side original vs. tailored diff viewer, factual consistency warnings, and violet AI accents.
- **Outreach Workspace:** 3-panel email workspace (Queues | Records | Composer) clearly distinguishing `Preview`, `Test`, and `Live` modes.
- **Analytics Intelligence & Live Activity Console:** Interactive funnel, US job distribution map, and Vercel-inspired monospaced event stream.

## 5. Motion, Accessibility & Verification
- **Motion:** `120–250ms` transitions using `motion/react`, respecting `prefers-reduced-motion`.
- **Accessibility:** Keyboard navigation, visible focus rings, semantic HTML, non-color status indicators.
- **Visual Verification:** Every screen must be verified on desktop and mobile with real API data—no fake buttons or simulated progress.
