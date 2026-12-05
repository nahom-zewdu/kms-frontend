# KMS Frontend Reality Reconciliation

> Snapshot: `feat/ramp` at `a7be114` (2026-11-29 verification)

## Repository boundary

`kms-frontend` is a separate Next.js App Router repository. It owns the browser-facing application and does not contain the Go API or Python NLP worker.

## Current product surface

The current frontend README and recent `feat/ramp` work establish these surfaces:

- Supabase email/password authentication.
- Multiple companies per user.
- Company roles: `admin`, `manager`, `member`.
- Global dashboard: overview, companies, plan, account settings.
- Company workspace: overview, playbooks, members, settings/integrations, analytics navigation.
- Slack company connection through OAuth.
- GitHub App installation scoped to a company.
- Ramp/"First 7 Days" navigation and API routes for generating/fetching ramp plans.

## Architectural boundary

```text
Browser
  |
  v
Next.js (`kms-frontend`)
  |
  +--> Supabase Auth / browser data access
  |
  +--> authenticated frontend API routes
  |
  +--> Go API / Python NLP services
```

Company identity is a first-class routing concern under `/dashboard/c/[companyId]/*`.

## Important invariant

A company-scoped page must not infer authorization merely from a URL parameter. The authenticated user must be a member of the company, and server-side access must enforce that membership.

## Current documentation limitation

The frontend README documents the broad surface but is not a complete API contract or product specification. It should not be treated as proof that every listed feature is production-ready.

## Development direction

The frontend is now moving from infrastructure/setup toward validating customer-facing workflows. New work should prioritize complete user journeys over adding navigation shells or speculative dashboard features.


## Verification update — 2026-11-29

- Verified frontend branch: `feat/ramp`, HEAD `a7be114`, synchronized with its upstream and clean at the time of local verification.
- App root: `kms-frontend/`; dependency manifest and lockfile are `kms-frontend/package.json` and `kms-frontend/package-lock.json`.
- `npm run lint`: passed.
- `npm run build`: compilation, TypeScript, and page generation completed, then the build stopped because installed Next.js 16.4.3 is flagged by the November 2026 security release.
- The patched 16.x release is 16.4.5; the current stable 16.x release observed on 2026-11-29 is 16.4.6. Dependency and lockfile upgrade plus a clean build are required before frontend release.
- No test script or test runner is defined in `package.json`.
- The application uses Next.js 16's `proxy.ts` convention, not `middleware.ts`; the README has been corrected accordingly.

This is a repository/verification snapshot, not a claim that the frontend is production-ready.
