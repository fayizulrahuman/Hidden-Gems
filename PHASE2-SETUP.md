# Hidden Gems — Phase 2 Travel Toolkit (v20)

This is an additive upgrade, not a replacement project. Tested against the Phase 1 package and subsequent saved updates through v19. Your local edits may differ. Back up the current project before installation. No environment secrets are included.

## Installation on Windows

1. Stop the backend (Ctrl+C). Extract the ZIP into the existing `hidden-gems` root, preserving the folder structure. The archive contains new files only.
2. Open that root in VS Code. Run `node install-phase2.js`. It registers the new backend module, includes the new frontend assets, and updates the existing service worker cache list/version. The original contents of changed files are backed up to `.hg2-backup-<timestamp>`. Keep backups outside Git. The installer checks expected anchors and aborts before writes if an anchor is missing. Running it twice should make no further changes.
3. Run `node --test tests/*.test.js` (PowerShell wildcard support varies; if needed use `node --test tests/phase1.test.js tests/phase1-location.test.js tests/phase1-route.test.js tests/phase2.test.js` or just `node --test tests/phase2.test.js`). Then `npm start`. Existing dependencies and credentials are reused; no new npm dependencies.
4. In another terminal `py -m http.server 8080 --directory public`. Open `http://localhost:8080` and sign in. Check `http://localhost:3000/api/phase2/health` -> `{ "ok": true, "version": 2 }`.
5. Open **Travel toolkit** in Home, sidebar, or mobile More. Hard refresh. If old assets remain, inspect service workers/cache and unregister the old worker.
6. Test Firebase login, original gem uploads, Phase 1 discovery/route features, then the new views. Test groups with two distinct accounts. Check owner/member restrictions, vote counts, joining/leaving, and correction/follow requests. On mobile, GPS/camera/orientation require HTTPS (localhost on the same device is another secure-context exception); LAN HTTP is suitable for basic layout only. Ensure the frontend's existing API_BASE points to the intended backend; do not use phone localhost to reach your laptop. Do not expose development credentials or disable browser security.

## New features

- External discovery / local food search: named attractions and restaurants from a user-initiated Overpass query; separate community and external listings, coordinate attribution and copyable contribution details. Does not inject external data into the Phase 1 assistant or publish listings automatically. No claim that public OSM tags establish access or safety. Small radius, request cooldown, temporary caching. Public endpoints are experimental and subject to their operators' rules; disable or replace before unsuitable production use.
- Radar: north-up distances and bearings, tappable markers; no AR requirement.
- Destination comparison: listing ratings, costs, tags and safety notes. Unknowns are not treated as zero fees or verified access.
- Day-trip planner: user-selected 1–5 stops, nearest-neighbour ordering, actual OSRM route estimate, manually entered fuel/food/fees, time and budget warnings, itinerary export with route geometry when returned; saves destinations to existing My Trips. Not an optimal solver, no live traffic, actual opening hours or walking routes.
- Expense tracker: device-only expense list and equal split.
- Offline packs: local snapshots and downloadable text/standalone HTML with optional embedded destination photo if the host permits it; itinerary JSON export. No bulk offline map tiles, no guarantee of offline authenticated app startup. Export while online before the trip.
- Emergency card: India 112 and explicit manual sharing of user-requested GPS coordinates; not monitoring or automatic SOS.
- Kerala district progress and weekly challenges: based on Phase 1 passport stamps. District tiles rather than geographic polygon map; no extra XP.
- Group trips: authenticated MongoDB groups, invitation codes, membership-restricted voting, leave/delete. Shared itinerary editing, checklist and shared ledger are not included. Expense tracker is local.
- Community verification: submission of correction types and notes, report counts, and existing verification counts. Does not automatically modify a listing or verify safety. A moderation/review workflow is still needed before public rollout.
- Travel journal: private device-only entries, optional local photo used to generate 1080×1350 PNG export; selected photo is not uploaded or persistently stored.
- Photography guide: Open-Meteo sunrise/sunset and precipitation forecast; no guarantee of lighting or access.
- Follow destinations: authenticated saved follows and manual refresh of Phase 1 reports. No background or push alerts.
- Accessibility and eco: explicit listing-tag filters and correction/cleanup contributions; no inferred accessibility and no new reward system.
- Personalized ranking: local category preference from saved favorites and verification counts; not generative AI.
- Experimental travel compass: bearing, optional device orientation and local camera preview; not full augmented-reality navigation or image recognition. Close the view to stop camera/sensors.

## Costs and privacy

No additional mandatory paid APIs, subscriptions, dependencies, or credentials. Existing MongoDB/Firebase/Render/Vercel/Cloudinary quotas still apply. Public OSRM and Overpass are for appropriate low-volume experimental use under their current policies, not guaranteed free production capacity. Open-Meteo's public free endpoint is for non-commercial use. Check provider terms before launch. GPS used only on explicit request. External queries send necessary coordinates to provider. Personal plans, expenses, journal and packs use account-scoped browser localStorage; not encrypted or synced; deleting browser storage removes them. Group votes, follows and corrections are saved in new MongoDB collections. Review privacy and security before public rollout.

## Testing and deployment

32 automated tests passed in a reconstructed source tree, including 10 new Phase 2 logic tests and 22 existing tests. JavaScript syntax checks and installer idempotence passed. Real browser, camera, Firebase/MongoDB API, external network, Cloudinary and multi-user integration have not been exercised in this environment. Do not deploy until tested. Backend must deploy to Render before frontend to Vercel; verify deployed `/api/phase2/health` first. Stage only intended files (do not commit `.env`, credentials, or `.hg2-backup-*`).

## Rollback

Stop the backend. Restore the backed-up `server.js`, `public/index.html`, `public/sw.js` from `.hg2-backup-<timestamp>`. The new modules can be deleted after restoration; no old data was migrated. Phase 2 MongoDB collections and local saved data remain unless explicitly deleted. Clear stale service worker caches if necessary.
