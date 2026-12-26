# Sunlit Channels — Design & Contextual Judgment Note (`OT-TRANSFER-001`, Arm B)

> **Evidence Status & Experiment Label:** This artifact is **Arm B (Treatment — Open Taste + Scoped Candidate Pattern)** of `OT-TRANSFER-001`. It is a **synthetic transfer check**, **NOT** learned or validated human taste. **Human blind verification is pending.** All automated tests and browser QA observations below establish functional, layout, and accessibility invariants only; they do not substitute for real human playtests or preference verdicts.

---

## 1. Context Contract

- **Goal:** Build an original one-screen, turn-based garden water-routing puzzle (*Sunlit Channels*) where players route a fixed water supply (`13` drops) from a hillside spring to three thirsty plants (**Marigold**, **Lavender**, **Verbena**) using fully reversible channel controls (`toggle`, `undo`, `reset`).
- **Audience & Intended Feeling:** Casual-to-thoughtful puzzle players looking for an unhurried, tactile, sunlit courtyard puzzle where planning ahead feels clear and rewarding rather than stressful.
- **Non-Negotiable Constraints:**
  - Pure HTML/CSS/JS; **zero** external assets, CDNs, fonts, backend, or sound.
  - **Zero timers**, **zero urgency hazards**, **zero copied Night Courier mechanics, dark palette, or assets**.
  - Keyboard (`Tab`, arrow keys, `Space`/`Enter`, `Z` Undo, `R` Reset) and accessible mouse/touch controls.
  - Read-only `window.__GARDEN_PUZZLE__` exposing `getState()` and `reset()`.
  - Single-screen fit on both desktop (`1280×800`) and mobile (`375×667`) with zero scrollbars.

---

## 2. Methods & Candidate Pattern Consulted

- **Kit files read (strictly scoped):** `TASTE.md`, `knowledge/README.md`, `knowledge/game.md`, `knowledge/visual-design.md`, `taste-pool/README.md`.
- **Taste Pool cases retrieved:** `0` approved public cases exist in `taste-pool/README.md` (`zero-match fallback`; working strictly with labeled hypotheses).
- **Source-derived candidate methods applied (all triage status: `candidate` — unvalidated by independent human blind tests):**
  - **`G01` (`candidate`) — Learn from behavior, not feature counts:** Evaluated actual player interaction paths (`decision → alternatives → outcome → visible feedback`) via both exhaustive 256-state simulation and live playable browser testing, rejecting feature bloat in favor of a tight 6×5 board where every control matters.
  - **`G02` (`candidate`) — Protect the good baseline:** Preserved the working puzzle topology, warm visual hierarchy, and clean mobile layout during revision, applying targeted fixes only to empirically observed browser defects without regressing passing tests.
  - **`D04` (`candidate`) — Transfer a principle, not surface style:** Extracted the structural principle from `PATTERN-TRANSFER-DRAFT-001` and expressed it entirely in a sunlit Mediterranean limestone & botanical visual language with calm turn-based pacing.
- **Scoped candidate pattern (`PATTERN-TRANSFER-DRAFT-001`, synthetic, unvalidated by humans):**
  > *"Make each player decision point legible before commitment by showing clear cause-and-effect consequences directly on the board, keep choices meaningfully distinct (no dominated trivial route), avoid dead/wasted actions, and pair every state change with immediate visible feedback — adapting tone, pace, and visuals to the new domain rather than copying prior surface style or mechanics."*

---

## 3. Concrete Adaptations to a Calm Turn-Based Sunlit Puzzle

| Principle from `PATTERN-TRANSFER-DRAFT-001` / `D04` / `G01` | Concrete Implementation in *Sunlit Channels* | Confirmation of Zero Prior-Domain Copying |
|---|---|---|
| **Legible before commitment (cause-and-effect directly on the board)** | Hovering or keyboard-focusing any of the 8 valves/diverters projects dashed aqua (`+flow`) and warm terracotta (`-flow`) outlines directly onto affected board tiles, highlights exact drop deltas inside the 13-pip Spring Supply meter, rings plants that will bloom or dry, previews the next diverter alignment on the stone wheel, and summarizes the exact consequence in the footer preview strip. | Calm hover/focus inspection instead of real-time rush cues; zero countdowns, zero lane alerts, zero motion stress. |
| **Meaningfully distinct choices (no dominated trivial route)** | Exhaustive 256-state verification confirms **3 structurally distinct winning routes**, all at `13 / 13` drops (`4–5` moves from start): **Central Aqueduct** (11 wet tiles, bridges both `2`-drop dry sandstone channels while closing both outer rims), **Shaded Rim** (13 wet tiles, bypasses all sandstone along the cool perimeter), and **Terrace Uplift** (13 wet tiles, flows through Verbena's basin upward into the central hub turned away from sandstone). | Pure spatial water-budget trade-off (compact thirsty sandstone vs. longer cool limestone); zero street lanes, traffic, or courier scoring. |
| **Avoid dead/wasted actions** | All 8 interactive controls (`5` sluice valves + `3` pivot stone diverters) are strictly 2-state reversible toggles between live, valid channel configurations—no control ever points into solid rock. Across the 3 winning routes, every single one of the 8 controls takes both `0` and `1` (zero forced or degenerate tiles). | No multi-click dead rotations and no irreversible failure states (`toggle`, `undo`, and `reset` are always free). |
| **Immediate visible feedback paired with every state change** | Starting state (`10 / 13` drops) opens with live water hydrating Marigold while visibly pooling into a northwest dead-end—teaching the rules without a text tutorial. Every toggle immediately updates channel flow, full-pressure turquoise vs. low-pressure amber trickle, blooming/drooping plant SVGs, segmented drop pips, and an `aria-live="polite"` announcement. | Warm travertine/cream daylight palette (`#f7f1e3`, `#e6dcc8`), turquoise sunlit water (`#1a94b0`), brass valves, and botanical SVGs; zero dark theme, neon glow, audio, or urgency hazards. |

**Explicit non-copying audit (verified in `test_puzzle.mjs`):**
- Zero timers or real-time loops (`timer: null`, no `setInterval`, no `requestAnimationFrame`).
- Zero hazards, failure locks, or time pressure (exceeding `13` drops cleanly lowers pressure to amber trickle until the player reverses or reroutes).
- Zero dark/night palette, zero external URLs/assets, zero audio/sound, zero references to Night Courier.

---

## 4. Single-Screen Fit & Observed Browser Verification

Live browser QA was run against the served app at both desktop (`1280×800`) and mobile (`375×667`) viewports (with `0` console errors):

- **Desktop (`1280×800`, win state with banner visible):**
  - Viewport: `1280×800`; `main`: `780×800`
  - Header: `y: 12.00 .. 64.97`
  - HUD strip (Spring Supply + 3 Plant Chips): `y: 74.56 .. 131.22`
  - Win banner (`Garden in Bloom — Central Aqueduct`): `y: 157.34 .. 211.34` (`26.12px` clear gap below HUD)
  - 6×5 Board grid: `580×486.00` at `y: 219.34 .. 705.34` (`8.00px` gap below banner)
  - Footer (preview strip + legend): `y: 731.47 .. 788.00` (`12.00px` bottom margin)
  - Result: **Zero vertical/horizontal scrollbars, zero element overlap.**
- **Mobile (`375×667`, win state with banner visible):**
  - Viewport: `375×667`; `main`: `375×667`
  - Header: `y: 6.00 .. 64.13`
  - HUD strip: `y: 69.13 .. 175.36`
  - Win banner: `y: 183.22 .. 283.20` (`7.86px` clear gap below HUD)
  - 6×5 Board grid: `355×297.86` at `y: 291.20 .. 589.06` (`8.00px` gap below banner)
  - Footer: `y: 596.94 .. 661.00` (`6.00px` bottom margin; `mouse.wheel` caused `0px` scroll)
  - Touch targets: all 8 interactive board controls measure `57.17×57.17px`; `Undo` (`74.86×44px`), `Reset` (`76.97×44px`), and `Try Another Route` (`134.30×44px`) all meet `>= 44px` height.

---

## 5. Judgment Revision Record (Keep / Change / Remove)

Following `TASTE.md` and `G01`/`G02`, initial live browser playtesting uncovered concrete playable and visual defects that code inspection alone missed, leading to one targeted, baseline-preserving revision pass:

- **Keep:**
  - The 6×5 sunlit travertine board, 3-route balanced puzzle topology (`13`-drop fixed supply), distinct Marigold/Lavender/Verbena botanical SVGs, brass valves & circular stone diverters, and on-board pre-commitment flow preview.
- **Change:**
  - **Fixed first-click toggle reliability:** On the first draft, `focus` fired between `mousedown` and `mouseup` and replaced tile `innerHTML`, causing an unfocused tile to swallow its first click. Added `pointer-events: none` to `.cell-svg` and memoized per-tile DOM rendering (`dataset.renderSig`), verified so all 4 moves (`V0`, `V1`, `D3`, `V6`) now toggle reliably on a single click.
  - **Eliminated desktop win-banner overlap:** Added `.board-stage.has-win` scaling so the solved board shrinks cleanly when the win banner opens, turning a `7.22px` HUD overlap into a `26.12px` clean gap at `1280×800`.
  - **Increased mobile action-button touch targets & Spring medallion contrast:** Raised `Undo`, `Reset`, and `Try Another Route` to `44px` height on mobile and lightened the Spring `13` medallion core for mobile legibility.
- **Remove:**
  - **Residual post-toggle preview rings:** Cleared `previewTileId` on `toggle()` so winning immediately reveals a clean, celebratory blooming garden rather than covering the solved channels with dashed "undo" previews.
  - **Favicon 404 console noise:** Added a standard zero-asset `data:,` icon link so the page loads with `0` console errors.

### Trade-Off & Counter-Context
- **Trade-off:** Showing exact pre-commitment flow & water deltas prioritizes *strategic clarity and calm deliberation* at the cost of *trial-and-error mystery*. Players who enjoy discovering hidden flow rules purely by blind experimentation may prefer a toggleable "hide preview" mode.
- **Counter-context where this pattern fails:** In an introductory 1-valve tutorial or a purely meditative ambient water toy without a strict water budget, pre-commitment delta previews and multi-route trade-offs can add unnecessary cognitive framing.

---

## 6. Verification Status & Remaining Uncertainty

- **Observed automated checks (`node test_puzzle.mjs`):** `7/7` passing — verifies initial state, pre-commitment preview accuracy across all 8 controls, full reversibility (`toggle`/`undo`/`reset`), all 3 distinct winning routes, over-budget low-pressure blocking, exhaustive 256-state structural proof (zero dead tiles, min `>= 4` moves), and static zero-external-asset / zero-timer / read-only `window.__GARDEN_PUZZLE__` checks.
- **Observed live browser QA:** Verified desktop (`1280×800`) and mobile (`375×667`) rendering, single-click toggling, hover preview, win state, undo/reset, zero overlap, zero scroll, `>= 44px` touch targets, and `0` console errors. *(Note: the sandboxed browser runner restricts `page.evaluate`, so `window.__GARDEN_PUZZLE__` read-only definition and methods were verified statically and via Node engine tests; direct DevTools console invocation in a standard browser remains an easy manual spot-check.)*
- **Pending human blind verification:** Whether human players actually find the pre-commitment preview clearer and more enjoyable than a plain baseline (Arm A) or whether the 3-route `13`-drop puzzle hits the right difficulty sweet spot is **unverified**. Human blind playtesting (A/B comparison with swapped presentation order per `G02`) is required before claiming any taste improvement or promoting `PATTERN-TRANSFER-DRAFT-001`.
