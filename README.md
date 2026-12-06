# Kairos Digital Lab

Local-first learning and productivity tools. React, Vite and IndexedDB/localStorage.

## Development
Install with npm ci; run npm test, npm run build and npm run test:browser:build.
Only synthetic fixtures belong in this public repository. Never commit customer PDFs,
private question banks, browser storage, credentials, node_modules or build artifacts.

## Release
The user authorized automatic GitHub upload and production deployment on 2026-12-06.
Production is the existing Cloudflare Worker kairos-digital-lab, connected to main.
Build command: npm ci --ignore-scripts --no-audit --no-fund && npm run release:check
Deploy command: npx wrangler deploy

release:check validates versions, runs unit tests, builds, installs Chromium when no
local BROWSER_EXE is supplied, and runs all build-browser regressions. Any failure
stops deployment. Only after success is dist/release.json generated with version and
Git commit. Verify the production footer and /release.json after every publication.
Do not report a release complete merely because the GitHub push succeeded.

Keep release records and the prior commit for rollback. Use a normal revert commit
or the Cloudflare deployment rollback UI; do not force-push away history.
Payments, permissions, APIs and private datasets remain outside this authorization.
