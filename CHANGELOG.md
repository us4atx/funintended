# FunIntended releases

Bump `apps/backend/api/version.mjs` with every change to the client sites, and add a line here.
Each version is rolled out to client sites one by one from the backend (Admin panel → Releases).

## 1.2.3 — 2026-12-27
- Fixed "Update next site" on the Releases page: every site was put back to its old version, because the check ran before
  the switch was saved. Backend only; the client sites are the same as in 1.2.2.

## 1.2.2 — 2026-12-26
- Visits to the backend and to every client site are counted in Pulse (pulse.us4atx.com, our own cookie-free analytics).
  Invite and password-reset links are left out, because their address holds a one-time code.

## 1.2.1 — 2026-12-24
- New clients' addresses work through one wildcard instead of a per-client set-up on the server. Backend only; the client
  sites are the same as in 1.2.0.

## 1.2.0 — 2026-12-24
- Trials and subscriptions: plans, Stripe, welcome and reminder emails, an hourly trial check, and pausing that switches a
  client's sites off without deleting anything.
- The admin screens moved to US4's Fun Intended Admin (us4-app-fun.us4atx.com). This backend stays as the API; the old
  panel can redirect there (`FI_ADMIN_REDIRECT=1`).

## 1.1.0 — 2026-11-28
- Hosting on our own VPS (no Netlify). New clients get their two sites set up automatically.
- Versioned releases with site-by-site rollout and rollback from the backend.

## 1.0.0 — 2026-11-25
- First version running on the VPS (demo + beta1 sites).
