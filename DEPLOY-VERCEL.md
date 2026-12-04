# ARES QUANTUM v0.7.11 — Vercel Build Adapter Correction

Based on the locked v0.7.9 source and the v0.7.10 adapter. The v0.7.9 release archive is unchanged.

## Correction
- Uses explicit Vercel `builds` entries so only `api/[...path].js` is built as a Node Function.
- `server.mjs` remains an imported helper module and local Node server entry point; it is not configured as a Function entry point.
- `index.html`, `assets/**`, and `licenses/**` are deployed as static assets.
- Routes send `/proxy/*` and `/healthz` to the catch-all API Function, then serve static files from the filesystem.
- Keeps the existing same-origin API configuration and local `npm start` behavior.

## Vercel project settings
- Framework Preset: Other
- Root Directory: `./`
- Build Command: `npm run check`
- Output Directory: leave blank (the explicit `builds` configuration controls outputs)
- Install Command: `npm install`

Do not set `server.mjs` as the Vercel entry point. Do not configure a custom Node server build.

## Verify after deployment
- `GET /` — dashboard HTML
- `GET /healthz` — API health response
- `GET /proxy/github/curated` — GitHub curated data
- `GET /proxy/research/papers` — OpenAlex research feed
- `POST /proxy/elysium` — read-only Elysium JSON-RPC proxy

External API availability and Hobby execution limits must be tested on the live deployment.
