# TICKET-PLAT-05: Usage tracking with jacket

- **Area:** Platform
- **Released in:** _unreleased_
- **Traceability:** jacket's DESIGN.md § Integration, jacket ticket INT-2

## User story

As the owner, I want collections to report page views and API calls to my self-hosted tracker (jacket), so I can
see how the site is used without a third-party analytics service.

## Description

collections is jacket's first site: one script tag for page views, and jacket's Express middleware snippet around
the `/api` handler for API calls. Both switch on with `JACKET_URL`, so dev and a fresh checkout send nothing.

## Current situation (as-is)

- [root.tsx](../../../src/routes/root.tsx) renders `<head>` for every page; no tracking.
- [server.ts](../../../src/server.ts) hands `/api` paths (`isApiPath`) to the API handler; `/healthz` is answered
  before it.

## Desired result (to-be)

- `<script defer src="$JACKET_URL/s.js">` in `<head>` of `root.tsx`, rendered only when `JACKET_URL` is set
  (production).
- [src/lib/jacket.ts](../../../src/lib/jacket.ts): a copy of jacket's Express snippet, wrapped around the `/api`
  handler only, so page renders and static assets are not counted as API calls.
- `JACKET_URL`, `JACKET_TOKEN` in `/etc/collections.env` and in the deploy guide's variable table; a `collections`
  entry (origin + token) in jacket's `sites.json`.

## UI requirements

- None (no visible change).

## Acceptance criteria

- [ ] Opening two pages in production adds two `page` rows for `collections`.
- [x] An `/api` call adds an `api` row. The API is not Express-routed, so the route is the raw path; jacket turns
      id segments into `:id`. (Local jacket on :3918, `npm run dev` with `JACKET_URL` set: `/api/nothing` and
      `/api/items/42` landed as `api` rows `/api/nothing` 404 and `/api/items/:id` 404; `/healthz` stored nothing)
- [x] Dev (`localhost`, `JACKET_URL` unset) sends nothing: no script tag, no middleware work, no timer. (`/` has
      no `s.js` tag with it unset and `<script defer="" src="…/s.js">` with it set; the middleware's unset path is
      covered by jacket's `examples/express.test.ts`)
- [x] Stopping jacket does not slow or break collections (each flush has a 2 s timeout and drops the batch on
      failure; the buffer is capped at 500). (jacket killed, 20 `/api` calls, a flush later: `/healthz` 200 in 3 ms,
      `/api/x` in 3 ms)
- [ ] Verified via the fallow skill and coding-conventions skill. (Conventions checked; `npm run typecheck` clean,
      vitest 1147/1147. fallow is not installed in this environment, still to run)

## Notes

- Public pages stay free of the app's own JS and still never hydrate; `s.js` is a separate ~0.5 KB script that only
  sends a beacon.
- The snippet is copy-pasted, not a package: jacket's README is its source, and its tests live there.
