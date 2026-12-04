# Ares Quantum — Quantum Intelligence Network

**Ares Quantum** is an interactive quantum-research explorer built by adapting the JARVIS Aurora dashboard. It combines the Entangle Core API, a curated live GitHub REST index of public quantum software projects, OpenAlex scholarly-work metadata, and read-only telemetry from Kinetiq's Elysium Mainnet.

> Ares Quantum is not a quantum computer and does not execute quantum circuits on Elysium. Quantum research information comes from Entangle Core / GitHub. Elysium is a separate EVM blockchain layer used for live mainnet telemetry and a planned research-verification registry. The registry smart contract has not been deployed.

## Run locally (Windows)

1. Extract this ZIP into a normal folder.
2. Install Node.js 20 or newer (`node --version`). No `npm install` is required.
3. Optional: copy `.env.example` to `.env` and add provider keys.
4. Double-click `START-ARES-QUANTUM.bat`.
5. The dashboard opens at `http://127.0.0.1:4173`.

Or run from PowerShell:

```powershell
cd ARES-Quantum-Intelligence
npm start
```

The Node server serves the website and proxies external API/RPC requests through the local origin. Keep the terminal window open while using the dashboard. Press `Ctrl+C` to stop it.

## What's included in v0.6.0

- **User-supplied Ares logo:** the supplied white-background Ares bust is carefully isolated into an alpha-enabled WebP, then used as the only logo in the intro header and dashboard sidebar. The old text wordmark and generated sigil are removed from those brand lockups.
- **Obsidian Aurora palette:** the default theme uses a darker graphite / obsidian surface with low-saturation bronze, muted violet, and deep teal aurora currents. The theme toggle switches to a cooler Midnight Eclipse blue / indigo palette.
- **JARVIS Aurora visual foundation:** existing glass surfaces, sphere renderer, typography, and Aurora dashboard interactions are reused. The main dashboard remains an adaptation of the upstream UI rather than a greenfield rebuild.
- **Animated Quantum Disciplines map:** particle orbits, signal pulses, animated nodes, and indexed-project counts. Counts are derived from the connected repository list, not global field estimates.
- **Quantum Universe field guide:** an interactive knowledge map for algorithms, quantum machine learning, hardware, simulation, quantum chemistry, and security. Select a node to read its purpose, methods, and matching live public repositories.
- **Quantum research feed:** recent update timestamps and repository descriptions are taken from GitHub / Entangle responses.
- **Elysium live telemetry:** verifies `eth_chainId`, reads `eth_getBlockByNumber("latest", false)`, and displays latest block, transaction count in that block, gas utilization, RPC latency, timestamp, and previous-block interval where available.
- **Observed block strip:** shows blocks actually observed by this browser session. It is not a historical block explorer and does not invent missing block events.
- **Frontier Pulse ticker:** combines repository update signals with the latest verified Elysium block observation.
- **Wallet helper:** asks an injected EVM wallet to add Elysium Mainnet. It does not sign or send transactions.
- **Read-only RPC proxy:** uses Triport's keyless public endpoint by default and verifies every provider returns Elysium Mainnet Chain ID `99901` before accepting a response. Optional Alchemy / Triport credentials remain server-side.

## Quantum data behavior

The dashboard combines three separately labelled data layers:

1. **Entangle Core** — ecosystem analytics and collaboration data when its API responds.
2. **GitHub REST** — a curated metadata sample spanning Qiskit, Cirq, PennyLane, QuTiP, Microsoft QDK, Amazon Braket, CUDA-Q, Mitiq, Qiskit Aer, qsim, ReCirq, Qiskit Machine Learning/Nature, QSimBench, QSBench, Stim, QOSF's software index, and liboqs. Repository stars, forks, language, license, and pushed timestamps come from GitHub repository metadata. The list is a tracked sample, not a census of every quantum project.
3. **OpenAlex Works API** — scholarly-work metadata queried using the terms `quantum computing`, `quantum error correction`, and `quantum machine learning`. The dashboard displays a returned search sample, publication dates, source names, author names, citation counts, and open-access flags. It is not a complete literature census and citation counts are not a quality score. OpenAlex's public API works without a key; an API key and contact email can be supplied optionally.

The **EDA panels** calculate language mix, domain keyword matches, repository stars/forks, recent-push counts, license mix, and push-month distribution from the repository rows actually returned. Domain matches are multi-label: a repository may belong to multiple disciplines. The publication-year chart is calculated from the returned OpenAlex sample. All scopes are labelled in the UI to avoid presenting a tracked sample as a global metric.

The **Datasets & Benchmarks directory** links to upstream QSBench, QSimBench, Mitiq, and Qiskit Aer. Ares does not copy their code or redistribute their datasets. QSBench's organization page identifies its datasets as CC BY-NC 4.0 (non-commercial) while its generator uses Apache 2.0; QSimBench's repository is AGPL-3.0. Check the original project's current terms before reuse, especially for commercial work. The dashboard only displays descriptions, upstream links, and live GitHub repository metadata.

GitHub metadata is fetched from the local server and cached for 15 minutes. OpenAlex searches are cached for 20 minutes. GitHub anonymous quotas apply; adding a public-read token in `.env` raises the REST allowance. OpenAlex's API is free to start without a key; optional credentials can be configured.

The collaboration graph is rendered from Entangle's node/edge payload when its schema is available; otherwise it remains explicitly labelled as illustrative. The Quantum Universe page is an educational map of related research fields, not a physical simulation of a quantum system. Repository matches are based on names, descriptions, and topic metadata; projects can be relevant to more than one discipline.

If Entangle, GitHub, or OpenAlex are unavailable, each corresponding module shows an offline/empty state separately. Elysium telemetry can still work independently as long as the RPC is reachable.

## Elysium Mainnet configuration

This project targets **Kinetiq's Elysium Mainnet**, not the unrelated Vulcan Forged network that also uses the name Elysium.

| Parameter | Value |
|---|---|
| Network | Elysium Mainnet (Kinetiq) |
| Chain ID | `99901` |
| Hex Chain ID | `0x1863d` |
| Native gas asset | `HYPE` |
| Decimals | `18` |
| Default keyless RPC | `https://triport.io/public/elysium` |
| Triport keyed RPC | `https://triport.io/rpc/elysium` with `x-token` header |
| Alchemy RPC (optional) | `https://elysium-mainnet.g.alchemy.com/v2/<api-key>` |
| Explorer | `https://elysium.kinetiq.xyz/explorer` |

The app checks the latest block every 10 seconds. It reads the latest block object and its preceding block to calculate an observed block interval. Block cadence can vary; no fixed block time or settlement-finality claim is made. A newly observed L2 head is not proof that the corresponding data has reached settlement finality on HyperEVM.

## Optional `.env` settings

Copy `.env.example` to `.env`:

```dotenv
PORT=4173
ENTANGLE_API_BASE=https://entangle-api.blueplant-079c08a7.spaincentral.azurecontainerapps.io/api/v1
GITHUB_TOKEN=
OPENALEX_API_KEY=
OPENALEX_MAILTO=
ALCHEMY_API_KEY=
TRIPORT_API_KEY=
SOLIDRPC_API_KEY=
ANKR_RPC_URL=
# Optional custom primary endpoint:
# ELYSIUM_RPC_URL=https://your-rpc-provider.example/endpoint
ELYSIUM_RPC_FALLBACK_URL=https://rpc.elysium.kinetiq.xyz
```

- `GITHUB_TOKEN`: optional token with public repository read access for GitHub REST / Search API.
- `OPENALEX_API_KEY`: optional OpenAlex API key; the public endpoint works without one.
- `OPENALEX_MAILTO`: optional contact email for OpenAlex polite-pool identification.
- `ALCHEMY_API_KEY`: optional; when set, the backend uses Alchemy's Elysium endpoint as the primary RPC.
- `TRIPORT_API_KEY`: optional; uses Triport's header-auth endpoint for the backend RPC.
- `SOLIDRPC_API_KEY`: optional keyed fallback provider.
- `ANKR_RPC_URL`: optional full Ankr Elysium RPC URL from your account.
- `ELYSIUM_RPC_URL`: optional full custom primary RPC override.
- Never publish a filled `.env` file or commit API keys to GitHub.

## What's not deployed yet

1. Ares Quantum Research Registry smart contract.
2. On-chain recording of research publication hashes, dataset fingerprints, or experiment attestations.
3. A complete live collaboration graph from Entangle Core when that API is unavailable.
4. Quantum-circuit execution against real hardware or a hosted quantum simulator.
5. Production-grade authentication, persistent database ownership, monitoring, and formal security / accessibility audits.

## Project structure

```text
ARES-Quantum-Intelligence/
├── index.html
├── ares-server.mjs
├── package.json
├── .env.example
├── START-ARES-QUANTUM.bat
├── START-ARES-QUANTUM.sh
├── assets/
│   ├── css/ares.css
│   ├── images/ares-logo.webp
│   ├── images/ares-statue.webp
│   └── js/{app.js,config.js}
├── licenses/JARVIS-MIT-LICENSE.txt
├── README.md
├── PROJECT-STATUS.md
├── SOURCES-AND-LICENSES.md
└── UPSTREAM-NOTICES.md
```

## Upstream projects and network references

- JARVIS Aurora UI: https://github.com/fls-dev/JARVIS_Admin_Dashboard
- Entangle Core API / quantum ecosystem engine: https://github.com/Angel-TFG-UCLM/Entangle-Core
- Entangle Visualizer: https://github.com/Angel-TFG-UCLM/Entangle-Visualizer
- GitHub REST API: https://docs.github.com/en/rest
- OpenAlex Works API: https://help.openalex.org/api/
- QOSF Open Quantum Software index: https://github.com/qosf/awesome-quantum-software
- QSBench datasets: https://github.com/QSBench
- QSimBench benchmark: https://github.com/GBisi/qsimbench
- Elysium Mainnet RPC reference: https://triport.io/docs/elysium
- Elysium chain config: https://triport.io/tools/chain-config/elysium
- Alchemy Elysium RPC: https://www.alchemy.com/rpc/elysium

See `UPSTREAM-NOTICES.md` for attribution and licensing notes.

## v0.7.0 visual direction

- Default visual theme: **Monochrome Silver** (white / graphite / silver), retaining the user's Ares logo.
- The theme toggle switches between a bright silver workspace and a darker graphite-silver workspace.
- Research APIs, GitHub ingestion, Elysium RPC, and the existing backend are unchanged by this visual update.


### v0.7.6 interface update
The Overview uses a responsive horizontal navigation, a centered Ares centerpiece and a multi-layer quantum energy field. The discipline ecosystem map now shows connected, animated signals while retaining its five original disciplines and repository-derived counts. Cursor and hover interactions have been enhanced. The Intro is a single fixed viewport without blank-page scrolling.

#### Set the contract address when announced
Open `assets/js/token-config.js` and set `contractAddress` to the announced address. Leave it empty to keep the `CA: COMING SOON` label. The Intro automatically reads this configuration and exposes a copy control when an address is present.


### v0.7.7 navigation fix
The top navigation buttons now size to their content and remain visible without horizontal scrolling. On narrow screens, the menu wraps into additional rows rather than becoming a scroll strip.


### v0.7.8 visual polish
The top navigation is centered. The Overview ARES QUANTUM title uses Oxanium with a horizontal reveal and animated metallic sheen. The title remains readable and stationary; the light sweep moves across the lettering rather than scrolling the text off the page.


### v0.7.9 title marquee
The Overview `ARES QUANTUM` headline now travels continuously from right to left in a seamless loop, with a metallic silver light sweep. The title stays clipped within its own heading lane and honors reduced-motion preferences.


## Vercel deployment adapter (v0.7.10)

This repository includes a Vercel adapter in `api/` and `vercel.json`. See `DEPLOY-VERCEL.md` for deployment settings. The locked v0.7.9 release archive is preserved separately and unchanged.
