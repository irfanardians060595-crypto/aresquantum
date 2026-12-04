# Upstream Notices and Attribution

## JARVIS Admin Dashboard — Aurora template

Ares Quantum reuses JARVIS Aurora's UI resources at runtime from the upstream jsDelivr mirror. The upstream project describes Aurora as a plain HTML/CSS/JavaScript dashboard featuring a glass sphere, living canvas, orbit navigation, and responsive UI.

- Repository: https://github.com/fls-dev/JARVIS_Admin_Dashboard
- Author / copyright: fls-dev (Pavel Misko)
- License: MIT, copyright 2026
- The MIT license text is included at `licenses/JARVIS-MIT-LICENSE.txt`.

The Ares Quantum-specific layout, data adapters, intro screen, branding, and visual overrides in this package are separate modifications.

## Entangle Core and Entangle Visualizer

The Quantum ecosystem data model and API contract are based on the public Entangle projects. Ares Quantum calls the Entangle Core API and provides a curated GitHub REST index plus GitHub Search API fallback. The curated index fetches public repository metadata from GitHub at runtime; it does not redistribute Entangle Core's backend implementation or copy its database.

- Entangle Core: https://github.com/Angel-TFG-UCLM/Entangle-Core
- Entangle Visualizer: https://github.com/Angel-TFG-UCLM/Entangle-Visualizer
- Upstream repositories state MIT licensing; consult their own LICENSE files for complete terms.
- Maintainer / project attribution: Angel-TFG-UCLM, University of Castilla-La Mancha project.

## Elysium Network

Network metadata and RPC endpoint references target Kinetiq's Elysium Mainnet (Chain ID 99901, hex 0x1863d, native asset HYPE). The dashboard reads the latest and preceding block objects to display live head telemetry. Provider status, limits, and endpoint availability can change; the dashboard verifies the chain ID at runtime.

- Alchemy Elysium resource page: https://www.alchemy.com/rpc/elysium
- Triport Elysium RPC reference: https://triport.io/docs/elysium
- Triport Elysium configuration: https://triport.io/tools/chain-config/elysium
- Explorer: https://elysium.kinetiq.xyz/explorer

Ares Quantum is an independent community prototype and is not an official product of Kinetiq, Elysium, Alchemy, Triport, Entangle, or the University of Castilla-La Mancha.

## User-supplied artwork

`assets/images/ares-statue.webp` is the Ares sculpture image supplied by the user in this conversation. It is used in the introductory screen. This notice does not grant additional rights to the underlying photograph; confirm the image's applicable usage rights before public or commercial distribution.


## User-supplied Ares brand artwork

`assets/images/ares-logo.webp` is derived from the Ares bust image supplied by the user. Its white background was removed for use on the dark interface. The original user-provided image is not redistributed separately in this package. Confirm any applicable rights for the source artwork before public or commercial distribution.


## Quantum research metadata added in v0.6.0

Ares Quantum now fetches public metadata from GitHub REST for a tracked list of 18 quantum-related repositories and scholarly-work metadata from the OpenAlex Works API. It also links to QOSF's `awesome-quantum-software`, QSBench, QSimBench, Mitiq, and Qiskit Aer. These projects are not copied into this ZIP. The dashboard shows metadata, short descriptive summaries, and outbound links.

License-sensitive resource notes:
- QSBench's organization page states dataset terms of CC BY-NC 4.0 and its generator is Apache 2.0. Dataset terms should be checked before commercial use.
- QSimBench's repository declares AGPL-3.0. No QSimBench source code is included here.
- QOSF's `awesome-quantum-software` repository declares CC0-1.0.
- Each other linked GitHub project retains its own upstream license. Ares does not redistribute its code or datasets.
- OpenAlex documents its API and data terms separately; Ares only uses the public Works API metadata response.
