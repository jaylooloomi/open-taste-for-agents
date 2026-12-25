# Night Courier — Design Decisions

## 1. Core Loop & 90-Second Pacing
- **Objective**: Deliver three ordered parcels across a moonlit small town (`1. Moon Bakery` → `2. Bell Apothecary` → `3. Harbor Post`) starting from the `Courier Depot` within one 90-second round.
- **Why ordered deliveries**: Placing the depot and three drop-offs across opposite sides of a central canal guarantees three full cross-town legs rather than a single perimeter sweep, so the player faces repeated, meaningful route choices throughout the shift.
- **Timing calibration**: At a courier speed of `2.65 tiles/sec` on a `33 × 21` grid (`924 × 588` canvas):
  - Taking the **longer Safe Street** on all three legs covers `160 tiles` (~60–70s in play) — reliably winnable if you keep moving, with ~20–30s margin.
  - Taking the **shorter Shortcut** covers `82–90 tiles` (~32–45s depending on obstacle timing) — nearly twice as fast when read cleanly, and able to rescue a delayed shift.

## 2. Map Topology & Meaningful Decision Points
- **Longer Safe Street (`Lantern Boulevard`)**: A continuous, warmly lit outer boulevard crossing the canal over wide northern and southern stone bridges. It contains zero obstacles and provides a predictable fallback at all times.
- **Shorter Route (`Shadow Cut`)**: An inner network of two vertical canal walks and three narrower footbridges (`North`, `Market`, and `South` bridges) that cut directly across the center of town.
- **Decision Points**:
  - **Primary landmark junctions** at the Depot and each drop-off let the player commit immediately outward (`← SAFE` / `SAFE →`) or inward (`CUT →` / `← CUT`).
  - **Mid-ring junctions** on North and South Lantern Boulevard (`x = 10` and `x = 22`) allow mid-leg pivots: bailing out from a congested shortcut onto Safe Street, or diving into the shortcut when a bridge clears.

## 3. Changing Obstacles & Fairness
- **Cycling Barrier Gates (5 total)**: Three gates sit on the canal footbridges (`12s` cycle: `5.5s` open → `2.0s` flashing amber warning → `4.5s` closed) and two guard alley cut-ins (`10s` cycle). Bridge phases are evenly staggered so at least one or two canal bridges remain passable at any instant, preventing total lockouts.
- **Patrolling Night Sweepers (2 total)**: Patrol vertically along the West and East Canal Walks with directional headlights and amber strobe beacons. Colliding with a sweeper applies a crisp knockback, brief `0.7s` recovery stagger, screen-shake, and a `1.6s` post-hit grace window instead of instant failure.
- **Zero-trap guarantee**: If a gate closes while the courier overlaps its tile, the engine cleanly nudges the courier onto the nearest open approach tile with an on-screen toast and status message.

## 4. Controls, Game Feel & Accessibility
- **Dual input**: Supports `Arrow` keys and `WASD` on keyboard alongside an always-visible, accessible on-screen touch D-pad (`>= 48px` targets, pointer capture for press-and-hold, keyboard focus support, and `aria-label` descriptions).
- **Corner-assist movement**: Pressing a turn key slightly before reaching a corridor alignment gently centers the courier into the opening so single-tile alleys feel snappy and never snag on building corners.
- **Frictionless start**: The round begins in a `ready` state at `90.0s` so the player can read the town map first; the timer and obstacles start synchronously on the first movement input.
- **Accessible feedback**: Combines canvas visual cues (pulsing target rings, courier directional pointer, countdown bars on gates, floating delivery/bump toasts) with a compact HUD (tabular timer, parcel chips, active route badge) and an `aria-live="polite"` status feed.

## 5. Visual Style & Scope Discipline
- **Original nocturnal palette**: Deep indigo roofs with sparse lit apartment windows, shimmering canal water, warm amber streetlamp pools along Safe Street, and cool cyan-slate paving inside the Shortcut — differentiating routes visually at a glance with zero external images, fonts, or sound.
- **Focused scope**: No power-ups, upgrades, lives, stamina meters, or score multipliers were added outside the brief; all engagement comes from spatial reading, timing changing obstacles, and weighing safe vs. fast routes against the 90-second clock.

## 6. Architecture & Deterministic Testing
- `game.js` exports a pure headless simulation (`createGame(seed)`) using a Mulberry32 seeded PRNG alongside the HTML5 Canvas renderer and browser controller.
- In browser environments, `window.__NIGHT_COURIER__` exposes a frozen read-only state getter (`state` / `getState()`) and `reset(seed)` helper without altering normal gameplay.
- `test_game.mjs` runs natively under Node (`node test_game.mjs`) to verify map topology, obstacle state cycling, gate blocking and safe ejection, sweeper collisions, full wins on both Safe Street and Shortcut routes, 90-second loss expiration, restart reset determinism, and self-contained deliverable hygiene.
