# ARES QUANTUM v0.7.10 — Vercel Deployment Adapter

This is a deployment adapter based on the locked v0.7.9 release. The v0.7.9 archive remains unchanged.

## What changed
- Added `api/[...path].js` as a Vercel Node.js Function entry point.
- Added `vercel.json` rewrites so the existing same-origin `/proxy/*` and `/healthz` URLs reach the function.
- Refactored `server.mjs` to export the API request handler while preserving the original local Node server behavior.
- Static files (`index.html`, `assets/`, `licenses/`) are served by Vercel's static deployment/CDN, not by the API function.
- Updated `assets/js/config.js` so the dashboard uses same-origin API proxy routes on both local and hosted environments.

## Vercel project settings
- Framework Preset: Other
- Root Directory: `./`
- Build Command: `npm run check`
- Output Directory: `./`
- Install Command: `npm install`
- Node.js runtime: select a supported Node.js version in Project Settings if needed.

## Notes
- Add optional API credentials as Vercel Environment Variables, never commit `.env`.
- This adapter does not introduce persistent background workers or WebSocket services.
- Verify `/healthz`, `/proxy/research/papers`, `/proxy/github/curated`, `/proxy/elysium` (POST), and the Entangle proxy routes after deployment.
- Some upstream calls can exceed serverless execution limits on the Hobby plan; if they time out, reduce fan-out or use a compatible hosted backend. No live API behavior is claimed until tested on the deployed project.
