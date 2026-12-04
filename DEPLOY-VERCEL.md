# ARES QUANTUM v0.7.12 — Vercel Adapter

This adapter keeps the original v0.7.9 application UI and local Node server behavior while exposing explicit Vercel Node.js Functions.

## Vercel routing
- `/healthz` rewrites to `/api/healthz` (`api/healthz.js`).
- `/proxy/*` rewrites to `/api/proxy/*` (`api/proxy/[...path].js`).
- Static files (`index.html`, `assets/**`, `licenses/**`) are served by Vercel's default static file handling.

## Vercel project settings
- Framework Preset: Other
- Root Directory: `./`
- Build Command: `npm run check`
- Output Directory: leave empty
- Install Command: `npm install`
- Start Command: leave empty (Vercel Functions are invoked per request)

Do not configure `ares-server.mjs` as a Vercel function entry point. It is an imported module for the API handlers and remains the local preview server when running `npm start` outside Vercel.

## Verify after deployment
- `GET /healthz` should return JSON with `ok: true`.
- `GET /api/healthz` should return the same JSON.
- Proxy endpoints use `/proxy/...` and are routed to the catch-all proxy function.
