# Hidden Gems — Discovery+ (Phase 1)

This upgrade is based on the supplied December 8 project ZIP. It preserves the original Firebase, MongoDB, Cloudinary, Render URL, Vercel configuration, maps, existing leaderboard, reviews, favorites, trips, notifications, contribution forms, icons and manifest. The original frontend gets one local-development URL condition; the new UI is additive. No new npm dependency or destructive migration is required.

## Install into your existing repository

1. Back up your current repository and ensure Git working tree changes are committed or separately backed up. Extract this ZIP to a separate directory.
2. Copy these complete changed files into your existing repository (overwrite only the corresponding source files): `server.js`, `.env.example`, `public/app.js`, `public/index.html`, `public/sw.js`. Copy these new files: `phase1-core.js`, `phase1-ai.js`, `phase1.js`, `public/phase1.js`, `public/phase1.css`, `tests/phase1.test.js`, `PHASE1-SETUP.md`. The rest of the included source is unchanged. Do not overwrite your actual `.env`, `.git`, `node_modules`, `db.json` or `uploads` directory. The ZIP intentionally omits those local/private/generated files.
3. In the existing project, run `npm ci --legacy-peer-deps` if dependencies are not already installed (the original package includes a Cloudinary peer dependency). Use Node 22 or a compatible newer version. Run `node --test tests/phase1.test.js`.
4. For local backend testing, use your existing backend environment values (prefer a separate test MongoDB database). `npm start` (PORT=3000). In a second terminal run `py -m http.server 8080 --directory public`. Open `http://localhost:8080`. The frontend targets localhost:3000 on port 8080 only; on Vercel it still targets the original Render URL. Firebase may require localhost as an authorized domain. Existing Firebase and Cloudinary configurations are required. Do not run seed.js; it is an unrelated legacy script in the supplied project.
5. Backend health check: `Invoke-RestMethod http://localhost:3000/api/phase1/health` returns `ok: True`, `version: 1`. Login to test authenticated routes.

## Deploy

Commit the changed files from your existing repo, not a newly initialized repository. `git status`, `git add server.js phase1.js phase1-core.js phase1-ai.js public/app.js public/index.html public/sw.js public/phase1.js public/phase1.css tests/phase1.test.js .env.example PHASE1-SETUP.md`, `git commit -m "Add Discovery+ phase 1"`, `git push origin main`.

Render and Vercel both need the new commit. Confirm Render has successfully deployed and `/api/phase1/health` responds before testing the Vercel feature. Keep all existing environment variables and build settings. If the PWA still uses old assets, close and reopen it or reload the website; service worker cache version is bumped. Uninstall/reinstall only if needed. No change to the manifest or icons.

## What is new

- Home and sidebar/mobile More menu: Discovery+ hub.
- Explore: mood, radius, area, INR listed cost, mystery reveal and Hiddenness Score (heuristic based on in-app votes, ratings and verifications; not actual footfall).
- Travel assistant: local English keyword matching with supported moods, location names, keywords, radius and listed cost. Only existing low-risk destinations are recommended. This is not an LLM by default, and unsupported preferences are not evaluated. Optional Groq ranking below.
- Route discovery: start at current GPS location or a listed gem and choose a listed gem as destination; approximate corridor distance from OSRM driving route, not driving detour length. Public OSRM endpoint has limits; requests may fail. No fabricated straight-line route.
- Destination details: last 48 hours of community observations for open/closed, crowds, road conditions, parking and reported entry fee; conflicting reports stay visible. Up to 100 recent reports. Weather and 3-day sunrise/sunset/rain forecast via Open-Meteo. Lowest forecast rain probability is guidance, not verified opening hours or safety.
- Check-in: GPS reading within 500 m with reported accuracy <=200 m, low-risk gems only; one stamp per user/gem. Client GPS can be spoofed, so this is proximity-checked, not independently verified. No raw GPS is stored in the new collections. The pre-existing Nearby Alerts feature has separate location behavior.
- Passport: 50 XP per unique stamp, 25 XP per currently published contribution, level every 250 XP, six badges. Contribution XP can decrease if a gem is deleted. No change to original leaderboard.
- Collections: private named lists, up to 20 collections and 50 gems per collection. Existing Favorites and My Trips unchanged. Reusing a name replaces the list.
- Three additive MongoDB collections, created on demand: hgphase1visits, hgphase1reports, hgphase1collections. Report updates allowed every 10 minutes per user/gem; only latest report per user/gem retained. Authentication reuses the original Firebase middleware.

## Optional AI ranking (not needed for default free use)

The assistant works with no keys. To enable an actual model, use a Groq account on its free plan and confirm the selected model is available with no billing. Set Render environment variables `HG_ENABLE_AI=true`, `GROQ_API_KEY=<your server-side key>`, `GROQ_MODEL=<available free-plan model ID>`. Never put a secret into frontend code. Redeploy Render. In the assistant, tick the optional AI ranking checkbox to consent to sharing your query and limited public destination metadata with Groq. Do not enter personal information. The server sends only up to 12 candidate destinations, and only accepts returned IDs from those candidates. Local fallback runs if disabled, provider fails or quota is reached. The application has per-process limits of 100 calls/day globally and 10/user/day, 10 seconds between user calls. Limits reset if the process restarts; provider free-plan limits are authoritative. No guarantee of perpetual free provider service. Do not enable paid billing if avoiding costs.

Open-Meteo free hosted weather API is for non-commercial use within usage limits; review https://open-meteo.com/en/pricing before commercial use. OSRM demo routing has usage and availability limits: https://github.com/Project-OSRM/osrm-backend/wiki/Api-usage-policy. Groq docs: https://console.groq.com/docs/rate-limits. Existing hosting/database/storage free-tier limits remain unchanged. There are no new mandatory paid services.

## Validation and rollout

Automated tests: `node --test tests/phase1.test.js` — six passing tests (GPS validation, report validation, report summary, XP/badges, AI ID filtering, and mocked route checks). JavaScript syntax checks passed. Actual browser navigation was blocked by the execution environment; production Firebase, MongoDB, Render, Vercel, and upstream API integration were not tested here. Test on localhost or a staging deployment before relying on these features publicly.

Manual regression checklist: existing login/logout; home/explore; map; favorites/trips; contribution image upload/edit/delete; ratings/reviews/votes; notifications; leaderboard; existing PWA splash. Then test new hub desktop/mobile, mystery, budget/nearby filters, route, weather, empty/recent reports, GPS permission denial, duplicate check-in, passport, collection save/delete. Confirm a second account cannot read/edit the first account's private collections. Test outside low-risk destination and inaccurate GPS rejection. Verify no unexpected provider charges. Roll back by reverting the upgrade commit and redeploying both services; new collections are additive and do not need deletion. Do not delete existing MongoDB data.

Security note: the original application has its own existing security behavior (e.g. permissive CORS, legacy auth and input validation); this phase does not claim a full security audit or change those routes. Check-ins are not tamper-proof. Reports are user-generated and must never be treated as official access or safety confirmation. Keep private/restricted locations out of the public dataset.
