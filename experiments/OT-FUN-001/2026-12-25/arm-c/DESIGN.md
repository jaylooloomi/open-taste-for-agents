# Night Courier — Design Decisions

## 1. Map Topology & Legible Route Choices
The town is laid out on a single-screen `23 × 15` tile grid (`805 × 525` logical canvas) divided into a **West Quarter** (Post Depot) and **East Quarter** (three delivery landmarks) separated by a central **Midnight Canal** and a single **Stone Bridge** at `(11, 7)`:

- **Safe Blvd (Outer Loops)**: Warmly lit by amber streetlamps with dashed lane markings, wrapping around the north (`y = 2`) and south (`y = 12`) perimeter of both quarters. Zero obstacles ever.
- **West & East Shortcut Alleys (`y = 7`)**: Narrower twilight cobblestone corridors cutting straight through the center of each quarter, saving **6–10 tiles per half-crossing** (`108` total tiles across all 3 parcels vs `192` tiles on Safe Blvd).
- **Four Meaningful Decision Points**: At `(2, 7)`, `(10, 7)`, `(12, 7)`, and `(20, 7)`, painted road diamonds and **live alley entry signal beacons** (green / amber / red) let the player read the state of each shortcut segment *before* committing. Because the canal bridge separates the two quarters, every crossing offers two independent safe-vs-shortcut decisions.

## 2. Changing Obstacles Without Dead Waiting Time
Each shortcut alley hosts two obstacles (striped crossing barriers and billowing steam grates) on staggered, slightly distinct cycle periods (`8.4s`–`9.6s`) seeded deterministically via `reset(seed)`:

- **Three-Phase Telegraphing**: Every obstacle cycles through `clear` (teal-green), `warning` (`1.5s`–`1.6s` pulsing amber with animated pre-cue), and `active` (coral-red). A **radial countdown arc** sits beneath each obstacle so remaining phase time is legible at a glance.
- **Slowdown Delay Instead of Hard Lock**: Contacting an active obstacle applies a crisp `2.2s` slowdown delay (`0.38s` jolt + `1.82s` reduced speed) and per-obstacle cooldown immunity (`2.4s`), rather than trapping the courier in place. Players lose enough time per hit (~`1.7s`) that hitting two active obstacles makes a shortcut slower than Safe Blvd, preserving real risk/reward while eliminating dead waiting time.

## 3. Pacing & 90-Second Round Balance
- At `2.85 tiles/sec`, a clean Safe Blvd run across all 5 legs (Depot → Lantern Bakery → Depot → Clocktower Inn → Depot → Harbor Books) completes in ~`67s`–`74s`, giving a reliable path to victory under clock pressure.
- Smart shortcut use trims completion down to ~`38s`–`55s`, rewarding observation and timing.
- Letting the `90.0s` timer reach zero ends the shift in a clear loss state with immediate one-click/key (`R`) restart.

## 4. Visual Style & Immediate Action Feedback
Built purely with Canvas 2D and CSS (zero external URLs, fonts, images, or sound):

- **Midnight Amber & Slate Palette**: High-contrast ivory courier with a directional headlight cone and color-coded parcel crate on the rear rack, readable against dark rooftops and distinct warm/cool route lighting.
- **Crisp Visual Feedback**:
  - *Movement*: directional headlight cone, motion trail wisps, gentle riding bob, and a `0.44`-tile corner-assist window that aligns turns smoothly into intersections.
  - *Pickup & Delivery*: expanding rings, particle bursts, floating world-space labels (`+ PARCEL 2/3`, `DELIVERED 1/3!`), permanent lit checkmark state on delivered landmarks, and HUD pip/objective highlights.
  - *Obstacle Delay*: damped micro-shake (disabled under `prefers-reduced-motion`), hazard particles, floating `OBSTACLE DELAY!` text, a recovery bar beneath the courier, and a temporary `SLOWED` HUD badge.

## 5. Responsive & Accessible Controls
- **Single-Screen Fit**: Flexbox `100dvh` layout keeps HUD, canvas, and controls on one screen without scrolling across desktop and mobile viewports.
- **Dual Controls**: Full keyboard support (`Arrow Keys` / `WASD` with input-recency priority so cornering while holding two keys feels effortless, plus `R` to restart) paired with an accessible on-screen **D-pad** (`role="group"`, ARIA labels, `aria-pressed` reflection, `touch-action: none` pointer capture for zero-lag hold movement, and `:focus-visible` outlines).
- **Deterministic Testability**: Exposes a frozen `window.__NIGHT_COURIER__` object with a deeply frozen `state` getter and `reset(seed)` helper, verified by `node test_game.mjs`.
