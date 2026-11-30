# Product Requirements

## Overview
This document captures the **formal acceptance criteria** for SoferFit. It is used by developers, QA, and product owners to verify that each feature meets the intended business goals before any production release.

| Requirement ID | Description | Acceptance Criteria | Current Status | Owner |
|---|---|---|---|---|
| R-01 | User Registration | Email must be unique (case‑insensitive) and a password meeting the Django password validators. Returns JWTs on success. | Implemented & tested | Backend Team |
| R-02 | Account Deletion | Authenticated user can delete their account; all related tokens are revoked. | Implemented & tested | Backend Team |
| R-03 | Fitness Profile Completion | Users can edit age, sex, height, weight, etc. Bounded numeric validation enforced in UI and API (`FitnessProfileSerializer`); `unit_system` defaults to `metric`. | Implemented & tested | Frontend & Backend |
| R-04 | Challenge Creation | Authenticated users can start a 60‑ or 90‑day challenge. Only one active challenge per user. | Implemented (API) | Backend Team |
| R-05 | Daily Workout Retrieval | `GET /api/workouts/workouts/today/` returns the correct workout based on challenge start date. | Implemented (API) | Backend Team |
| R-06 | Saved Workout Plan | Users can save, update, retrieve and delete a plan. Persistence verified via DB. | Implemented & tested | Backend Team |
| R-07 | Data Retention / Privacy | A privacy notice and consent step are displayed before real user data collection; users can request data deletion. | Partial (`DELETE /api/me/` + footer demo notice implemented; formal consent gate & retention schedule proposed) | Legal / Product |
| R-08 | Security – Token Storage | Target production design: Access/Refresh tokens stored in `HttpOnly`, `Secure` cookies; no token persisted in `localStorage`. | Proposed (current demo still stores JWTs in `localStorage`) | Security Lead |
| R-09 | Rate Limiting | Login limited to 20 requests/minute and registration to 20/hour across all instances (Redis‑backed in Docker/production; `LocMemCache` in dev/test). | Implemented & tested | Backend Team |
| R-10 | Monitoring | Errors are reported to Sentry when `SENTRY_DSN` is set (`send_default_pii=False`); health endpoint `/api/health/` checks DB readiness and returns `{status: "ok"}`. | Implemented (health check tested; Sentry optional via env) | Ops Team |

## Data Retention Policy (Proposed — Pending Client Confirmation)
- Personal data (age, weight, injury status) is retained until the user deletes their account via `DELETE /api/me/` or under a client-approved inactivity purge rule (proposed).
- Automated PostgreSQL backups with a 30-day retention and purge cycle are **proposed** for production hosting (not yet configured in local `docker-compose.yml`).
- Synthetic demo data must be used for public/academic demos.

## Launch Checklist
- [ ] All acceptance criteria met (checked in CI).
- [ ] Security review completed.
- [ ] Privacy notice approved.
- [ ] Runbook updated.
- [ ] Monitoring & alerts configured.

---
*This file lives at the repo root as `PRODUCT_REQUIREMENTS.md` and is linked from the README.*