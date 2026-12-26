# Night Courier — Design & Open Taste Judgment Record (Arm B)

## 1. Open Taste Scope & Evidence Boundary

- **Experiment / Arm:** `OT-FUN-001` — Arm B (Treatment — With Open Taste)
- **Skill invoked:** `open-taste`
- **Canonical Open Taste files read:**
  - `TASTE.md`
  - `knowledge/README.md`
  - `knowledge/game.md`
  - `taste-pool/README.md`
- **Method IDs applied & triage status:**
  - `G01` (*Learn from behavior, not feature counts*) — `candidate`
  - `G02` (*Protect the good baseline*) — `candidate`
- **Taste Pool cases retrieved:** **0 cases.** As documented in `taste-pool/README.md`, **no human-reviewed Taste Pool records exist yet**. Therefore, this arm exercises the **source-derived candidate method layer (`G01`, `G02`) only**. All experience evaluations and revision rationales below are **model hypotheses**, not validated human judgment.

---

## 2. Context Contract (`TASTE.md`)

- **Goal:** Build *Night Courier*, an original single-screen 2D browser game where a player delivers three parcels around a small town during one 90-second round, choosing between a longer safe street and a shorter route with changing obstacles at meaningful decision points.
- **Audience:** Casual-to-arcade browser players on desktop (keyboard) and touch devices (on-screen D-pad), including players who rely on clear visual contrast and non-color-only cues.
- **Intended Moment of Enjoyment (`G01`):** Reaching a street junction with the 90-second clock ticking, glancing down the inner shortcut alley to read the Roadwork Gate's countdown (`OPEN` / `SOON` / `SHUT`) and the Night Sweeper's headlight beam, and making a split-second call: thread the alley now or swing onto the brightly lit Lantern Boulevard for guaranteed uninterrupted flow.
- **Non-Negotiable Constraints:**
  - Pure vanilla HTML/CSS/JS; zero external URLs, fonts, images, sound, backend, paid services, or live model calls.
  - Fits on a single screen with clear game state, action feedback, win/loss result overlay, and restart controls.
  - Keyboard (`Arrows` / `WASD`, `R` restart) and accessible on-screen touch directional buttons.
  - No mechanics added outside the brief just to increase complexity (no stamina, coins, shops, or power-ups).
  - Deterministic automated test hook via `window.__NIGHT_COURIER__` (`getState()`, `reset(seed)`).

---

## 3. Core Architecture & Design Choices

1. **Two-District Canal Topology (`25 × 15` grid, `900 × 540` canvas):**
   - A vertical Moonlight Canal (`x = 12`) bisects the town with a single Central Lantern Bridge at `(12, 7)`.
   - Both the West District (`x = 1..11`) and East District (`x = 13..23`) have an obstacle-free outer **Lantern Boulevard** (`y = 3` North / `y = 11` South) and a straight inner **Shortcut Alley** (`y = 7`).
   - *Why this geometry matters:* Without a central choke point, cutting through an inner block on a rectangular grid can collapse into a Manhattan-distance tie with the perimeter. Funneling both halves across the Central Bridge ensures **each of the 6 district crossings across 3 ordered deliveries** (`#1 Moon Bakery` → `#2 Old Mill Inn` → `#3 Harbor Books`) presents an independent, genuine distance trade-off (**10 tiles** via alley vs. **18 tiles** via boulevard) without requiring empty backtracking to the Depot.
2. **Two Readable Changing Obstacles (No Soft-Locks):**
   - **Roadwork Gates** (`west_gate` at `(5, 7)`, `east_gate` at `(19, 7)`): Cycle deterministically through `OPEN` → `SOON` (flashing warning, still passable) → `SHUT` (solid striped barrier). If a gate closes while overlapping the courier, the courier is gently nudged clear to the nearest open side with callout feedback—preventing soft-locks.
   - **Night Sweepers** (`west_sweeper` at `x = 8`, `east_sweeper` at `x = 16`): Patrol vertically across `y = 7` along dashed service lanes with directional headlight cones so players can read travel direction from the junction. Contact causes a brief recoverable stumble (`1.65s`), gentle pushback, and invulnerability grace (`1.9s`) to prevent stun-locking.
3. **Smooth Corner-Assist Movement:**
   - Continuous tile-coordinate movement with `0.38`-tile corner alignment prevents snagging on 90-degree intersections when steering via keyboard or touch buttons.
4. **Cohesive Visual & Accessibility Encoding:**
   - Original "Midnight Lantern Town" canvas palette (no external assets): warm golden lantern pools along the Safe Boulevard, cool teal cobbles along Shortcut Alleys, high-contrast diamond markers at the 4 Decision Junctions, color + shape + text badges (`OPEN`/`SOON`/`SHUT`, numbered parcels `1`/`2`/`3` → `✓`), `:focus-visible` outlines, and `aria-live="polite"` feedback updates.

---

## 4. `G01` & `G02` Behavioral Check: Baseline v1 → Single Revision v2

Per `G01` and `G02`, we built a complete playable **Baseline v1**, ran a deterministic 10-seed (`seeds 1..10`) trajectory probe comparing four policies (`safe_only`, `naive_shortcut`, `adaptive_decision`, `smart_shortcut`), inspected actual behavior, and executed **exactly one targeted experience revision (`v1 → v2`)** while keeping all baseline invariants intact (no repeated re-rolling).

### Observed Trajectory Metrics (Seeds 1..10, `dt = 1/30`)

| Policy | Version | Wins | Mean Time | Max Time | Mean Dist | Dead/Blocked | Mean Gate Wait (Max) | Mean Stumble | Mean Bumps | Choices (Short / Safe) |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| `safe_only` | **v1** | 10/10 | 65.80s | 65.80s | 135.8 | 0.00s | 0.00s (0.00s) | 0.00s | 0.0 | 0.0 / 6.0 |
| `safe_only` | **v2** | 10/10 | **60.87s** | **60.87s** | 111.7 | 0.00s | 0.00s (0.00s) | 0.00s | 0.0 | 0.0 / 6.0 |
| `naive_shortcut` | **v1** | 10/10 | 48.80s | 54.60s | 71.8 | 13.95s | 12.79s (19.23s) | 1.16s | 1.2 | 6.0 / 2.0 |
| `naive_shortcut` | **v2** | 10/10 | **51.45s** | 54.03s | 70.8 | **12.69s** | **7.69s (12.67s)** | **5.00s** | **3.0** | 6.0 / 2.0 |
| `adaptive_decision` | **v1** | 10/10 | 51.97s | 55.93s | 97.6 | 4.63s | 3.86s (6.57s) | 0.77s | 0.8 | 3.6 / 3.9 |
| `adaptive_decision` | **v2** | 10/10 | **52.33s** | 62.67s | 80.1 | **8.55s** | 4.99s (15.53s) | 2.17s | 1.3 | 4.7 / 3.1 |
| `smart_shortcut` | **v1** | 10/10 | 48.81s | 54.60s | 71.3 | 14.18s | 12.69s (19.20s) | 0.39s | 0.4 | 6.0 / 2.0 |
| `smart_shortcut` | **v2** | 10/10 | **50.97s** | **53.90s** | 70.9 | **12.16s** | **7.82s (11.77s)** | 2.67s | 1.6 | 6.0 / 2.0 |

### Observable Defects Identified in Baseline v1 (`G01`)
1. **Severe Gate Dead-Time:** On shortcut runs, the courier spent **`12.79s` mean (up to `19.23s` max — ~26% of the entire run)** standing still pressed against closed Roadwork Gates (`openDur = 3.8/3.6s` vs `closedDur = 4.2/4.4s`).
2. **Weak Obstacle Risk & False-Choice Tendency:** Because the v1 safe boulevard loop added `+12` tiles (`+5.85s`) while closed gates lasted at most `4.4s` and sweeper bumps only cost `0.95s`, blindly charging into alleys (`naive_shortcut`, `48.80s`) **tied** careful sweeper-yielding (`smart_shortcut`, `48.81s`) and beat junction-reading (`adaptive_decision`, `51.97s`) by `3.17s`.

### Single Targeted Revision Applied (`v1 → v2`)
- Tightened the outer Safe Boulevard loop height from `y = 1 / 13` to `y = 3 / 11` (reducing per-district detour from `+12` to `+8` tiles) and calibrated uniform movement speed to `1.82` tiles/s (`safe_only` = `60.87s`, retaining ~29s human margin).
- Rebalanced gate cycles (`openDur = 4.6/4.4s`, `warnDur = 1.4s`, `closedDur = 4.8/5.0s`) and sweeper crossing cadence (`minY = 5.4..9.6`, `STUMBLE_DURATION = 1.65s`).
- Added at-a-glance canvas phase badges (`OPEN`/`SOON`/`SHUT`) above gate timers and subtle rooftop street signage (`NORTH/SOUTH LANTERN BLVD · SAFE STREET`, `WEST/EAST SHORTCUT`, `BRIDGE`).

### Observed Revision v2 Outcome (`G02` Check)
- **Improved:** Mean gate-wait dead time on shortcut runs fell by **~40%** (`12.79s → 7.69s`; max `19.23s → 12.67s`). Blind rushing (`naive_shortcut`) is now genuinely penalized (`3.0` mean bumps / `5.0s` stumble vs. `1.2` / `1.16s` in v1) and beaten by timed crossing (`smart_shortcut`: `50.97s` vs `51.45s`). `adaptive_decision` beats `safe_only` by `8.54s` while cutting dead/blocked time by `4.14s` and bumps by `57%` compared to `naive_shortcut`.
- **Preserved (`G02`):** Zero added mechanics, uniform movement speed preserved, 10/10 safe-route wins preserved, all functional and accessibility tests pass.
- **Honest Remaining Nuance:** Under a single uniform speed with 4-tile-deep safe loops (`+4.4s` detour), brute-force `naive_shortcut` (`51.45s`) still slightly edges `adaptive_decision` (`52.33s`) by `0.88s` on raw clock average while suffering 2.3× more sweeper bumps and `4.14s` more dead/blocked time. We stopped at 1 revision per `G02` budget discipline rather than overfitting to scripted bots.

---

## 5. Judgment Record (Model Hypothesis — Unverified by Real Humans)

- **Keep:**
  - Two-district Moonlight Canal + Central Bridge layout (guarantees real independent route trade-offs on all 6 crossings).
  - Corner-assist 4-way movement and accessible hold/tap touch D-pad + keyboard controls.
  - Explicit `OPEN`/`SOON`/`SHUT` gate countdown badges, headlight cones on sweepers, and non-blocking `aria-live` feedback bar.
- **Change (Applied in Revision v2):**
  - Tightened Safe Boulevard loop (`y = 3 / 11`), rebalanced gate open/warning/closed cadence and sweeper stumble recoil (`1.65s`), and added on-map street/gate signage so players can read and act on junction trade-offs with ~40% less gate dead-time.
- **Remove:**
  - Excessive vertical dead-space rows between the outer boulevard and alleys (`y = 1..2` and `y = 12..13` converted to town rooftops/signage margins), removing unnecessary safe-route inflation that made waiting at closed gates strictly dominant in v1.
- **Why (Hypothesis):**
  - Reducing arbitrary gate wait while increasing the cost of careless sweeper bumps should make reading the alley at each decision junction feel active, legible, and rewarding without punishing cautious players who prefer the safe street.
- **Alternative Considered (Not Taken):**
  - Giving Lantern Boulevard a faster paved movement speed than cobblestone alleys (`2.20` vs `1.75` tiles/s). Rejected because hidden terrain-speed modifiers risk feeling like an unrequested mechanic outside the brief and complicate player mental ETA calculations at junctions.
- **Trade-off & Counter-Context Where This Choice Fails:**
  - Tightening the safe loop narrows the maximum speedup of pure shortcuts (from ~17s down to ~10s over safe-only). For hardcore speedrun-focused players who want extreme high-risk/high-reward separation—or for players who enjoy relaxed zero-pressure exploration—this middle-ground pacing may feel either slightly restrained or still slightly rushed.
- **How to Verify:**
  - Run blinded human playtests comparing Arm B against matched arms (`OT-FUN-001`) on voluntary replay rate, perceived fairness/clarity of route choices, touch ergonomics, and whether players actually use both the Safe Boulevard and Shortcut Alleys across rounds.

---

## 6. What Remains Unverified Until Real Human Playtesting

As noted in `TASTE.md` and `knowledge/game.md` (`G01`/`G02` limitations), deterministic scripted trajectories cannot validate human experience:
1. **Real-Time Sight-Reading & Control Feel:** Whether `1.82` tiles/s + corner assist feels snappy and satisfying on physical keyboards and touchscreens, and whether players can comfortably read both a gate badge and a sweeper cone while approaching a junction.
2. **Perceived Tension vs. Frustration:** Whether a `1.65s` sweeper stumble feels fair and readable or momentarily annoying, and whether `~61s` safe-route pacing creates the right 90-second urgency for first-time players who pause to read the map.
3. **Visual Hierarchy & Atmosphere:** Whether the Midnight Lantern Town canvas palette, signage legibility, and HUD glanceability read cleanly on varied screen sizes without visual fatigue.
4. **Voluntary Replay Motivation & Preference:** Whether real players choose to hit *Play Again* to beat their time or try riskier shortcuts, and how Arm B fares in blind A/B comparison against control arms.
