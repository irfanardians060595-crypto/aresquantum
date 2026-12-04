# Ares Quantum v0.7.0 — Monochrome Silver

Visual update based on the approved direction B: monochrome white, graphite, and restrained metallic silver.

- Default: bright Monochrome Silver workspace.
- Theme toggle: Graphite Silver dark workspace.
- Ares logo assets retained unchanged.
- Quantum data sources, API proxy, Elysium Mainnet Chain ID 99901, and backend routes retained from v0.6.0.
- No fabricated live data added by this theme update.

Run with `START-ARES-QUANTUM.bat` on Node.js 20+; do not open `index.html` directly if you need backend/API functionality.


## v0.7.4 — Readability & Quantum Field
- Increased small typography and supporting text sizes for improved readability.
- Added an animated monochrome quantum particle field with orbital paths and subtle network connections behind the interface.
- Respects reduced-motion preferences and adapts to silver / silver-night themes.
- No API, chain, or data-source behavior changed.


## v0.7.6 — Overview, network and interaction refinement
- Started from the uploaded v0.7.4 baseline; the broken v0.7.5 layout experiment was not used as the base.
- Replaced the vertical admin sidebar with a two-level responsive top header: Ares identity/actions on the first row and all seven navigation destinations on the second row.
- Removed the Overview hero's “Command the quantum frontier” text block and centered/enlarged the Ares emblem.
- Added a multi-layer animated quantum energy field behind the Ares emblem: flowing filaments, evolving particle paths, linked motes, and traveling light packets.
- Rebuilt the Overview discipline map as a connected five-node network with two-way signal packets. Kept all five discipline names, topic labels, and data-derived project counts visible.
- Added a richer cursor reticle, energy ribbon, particle wake, gravitational halo and click ripples. The native pointer remains usable.
- Added responsive hover lighting and subtle magnetic response for navigation and controls, plus interaction states for cards, data rows and tables (including dynamically rendered elements).
- Added `assets/js/token-config.js` as the single place to set the future contract address. Empty value shows `CA: COMING SOON`; populated value displays the address and copy control.
- Locked the Intro to a single viewport with no page scroll and a versioned session key so the revised intro is shown after updating.
- Preserved application data logic, API routes, Elysium Mainnet settings, research modules, and existing workspace views.


## v0.7.7 — Navigation single-row visibility fix
- Fixed inherited `width: 100%` on top navigation items, which caused the first menu item to occupy the full navigation width.
- Top navigation now uses content-sized menu buttons, wraps only when necessary, and no longer requires horizontal scrolling.
- All other v0.7.6 visuals, interactions, data modules, and integrations are unchanged.


## v0.7.8 — Centered navigation and animated title
- Centered the full top navigation on desktop and mobile; all menu items remain content-sized and wrap only if the viewport cannot fit them.
- Replaced the Overview wordmark type with Oxanium, retaining the existing Ares Quantum wording and left-aligned editorial placement.
- Added a one-time horizontal reveal and a continuous metallic silver light sweep across QUANTUM. Reduced-motion settings disable these animations.
- No other layout, data, interaction, or backend behavior was intentionally changed.


## v0.7.9 — Continuous Ares Quantum marquee
- Converted the Overview `ARES QUANTUM` headline into a seamless, continuous right-to-left marquee.
- Duplicated the title internally so the next phrase follows without a blank pause or jump.
- Preserved the Oxanium typeface and metallic silver sweep on `QUANTUM`.
- The animation stays within the heading's own clipped lane and does not shift surrounding content.
- Honors `prefers-reduced-motion` by displaying a static title.
- No other navigation, motion-field, network, or application functionality changed.
