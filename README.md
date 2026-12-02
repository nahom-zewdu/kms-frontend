# KMS Frontend

Next.js app for KMS: auth, multi-workspace onboarding through Ramp, legacy playbooks, and per-workspace integrations (Slack, GitHub App).

## Features

- Email/password auth (Supabase)
- Multiple companies per user; roles: admin / manager / member
- **Global** dashboard: overview, workspaces, plan status, personal account settings
- **Company** workspace: overview, Ramp, legacy playbooks, member access, workspace settings (name + integrations)
- Slack + GitHub App connection per company
- Collapsible context-aware sidebars (global vs company)

## Stack

- Next.js (App Router)
- Supabase Auth + Postgres (SSR cookies)
- Tailwind CSS

## Setup

```bash
npm install
cp .env.example .env.local   # if present
npm run dev
```

### Environment

```bash
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=

NEXT_PUBLIC_APP_URL=http://localhost:3000

# Slack OAuth (company connect)
SLACK_CLIENT_ID=
SLACK_CLIENT_SECRET=
SLACK_REDIRECT_URI=

# GitHub App
GITHUB_APP_ID=
GITHUB_APP_SLUG=
GITHUB_APP_CLIENT_ID=
GITHUB_APP_CLIENT_SECRET=
GITHUB_APP_PRIVATE_KEY_PATH=   # or GITHUB_APP_PRIVATE_KEY
GITHUB_WEBHOOK_URL=            # public Go /github/ URL (docs only; webhook is on the App)
```

Use the same public origin for GitHub App **Callback / Setup URL** as `NEXT_PUBLIC_APP_URL` (ngrok in local dev).

## Routes

| Path | Scope |
|------|--------|
| `/login`, `/signup` | Public |
| `/dashboard` | Workspace overview |
| `/dashboard/settings` | Personal profile and sign-in security |
| `/dashboard/switch/[companyId]` | Authenticated workspace switch and active-context update |
| `/dashboard/subscription` | Current plan status (billing disabled) |
| `/dashboard/c/[companyId]` | Company overview |
| `/dashboard/c/[companyId]/playbooks` | Legacy playbooks (read-only list) |
| `/dashboard/c/[companyId]/members` | Member roles and workspace removal (admin); invitation unavailable |
| `/dashboard/c/[companyId]/settings` | Workspace name and integrations (admin) |
| `/onboard/[slug]` | Legacy authenticated playbook viewer; uses the active workspace |

## Product boundaries

- Email invitations and invitation acceptance are not implemented; the UI does not report invitations as sent.
- Self-serve billing, checkout, invoices, and plan changes are not enabled.
- Workspace rename and personal profile/password updates are available; workspace deletion and owner transfer are intentionally not exposed.

## Integrations UX

1. Open company **Settings**.
2. **Connect Slack** → OAuth → store `team_id` on `company_integrations`.
3. **Connect GitHub** → GitHub App install (all or selected repos) → store `installation_id`.
4. Repo list reflects the App installation; change repos via “Configure on GitHub”.

Backend Go must receive GitHub/Slack webhooks and resolve `company_id` from those external IDs.

## Layout rules

- `/dashboard/*` (non-company): **GlobalSidebar** only  
- `/dashboard/c/[companyId]/*`: **CompanySidebar** only  
- Company chrome lives in `app/dashboard/c/[companyId]/layout.tsx`, not in `page.tsx`

## Scripts

```bash
npm run dev
npm run build
npm run start
```

## Related services

- Go API — webhooks and query enqueue  
- Python NLP — worker + playbook/visualizer/baseline HTTP API  

Point frontend API calls at those services as configured in your deployment.

## License

MIT
