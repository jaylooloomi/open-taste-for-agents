# Sunlit Channels — Design Document

## Overview

**Sunlit Channels** is an original, one-screen, turn-based garden water-routing puzzle built with pure HTML, CSS, inline SVG, and vanilla JavaScript (zero external assets, zero backend, zero sound, and zero timers or urgency hazards).

The player channels a fixed water supply of **9 drops** from a courtyard spring to three thirsty potted plants—**Sunburst Marigold**, **Courtyard Lavender**, and **Terracotta Jasmine**—by rotating stone channel tiles and toggling brass sluice valves. Every action is freely reversible via re-rotation, valve toggling, step-by-step **Undo**, or full **Reset**.

---

## Core Mechanics & Water Budget Model

1. **Deterministic Flow (BFS from Spring)**:
   - Water originates at the fixed **Garden Spring** at `(col 0, row 2)`, which feeds East.
   - Water flows orthogonally between adjacent tiles if and only if both tiles expose matching facing channel ports.
   - **Plants** accept water from any adjacent open channel port and act as sinks (they drink water and do not pass it onward).
   - **Courtyard Planters** are fixed non-conductive garden obstacles that shape the courtyard layout.

2. **Fixed Water Budget (`9 drops`)**:
   - Every flooded channel tile, open brass valve, or fixed basin connected to the spring draws **1 drop** of water.
   - **Within budget (`waterUsed <= 9`)**: Water flows at full spring pressure (vivid turquoise-azure stream). Any connected plant immediately hydrates and blooms.
   - **Over budget (`waterUsed > 9`)**: The network drops into a **Low Pressure** state (dashed amber-tinted trickle). All connected channels remain visibly highlighted so the player can immediately see where water is leaking or over-extended, while connected plants display a `Low Pressure` status instead of blooming until total usage is reduced to 9 drops or fewer.
   - **Win Condition**: All three plants are hydrated (`hydratedCount === 3`) within the fixed 9-drop budget (`waterUsed <= 9`).

3. **Reversible Interactive Tiles**:
   - **Rotatable Stone Channels (`straight`, `corner`, `tee`)**: Clicking or pressing `Enter`/`Space`/`E` rotates 90° clockwise (`straight` toggles cleanly between N–S and E–W in one step). `Shift+Click`, right-click, or `Q` rotates counter-clockwise.
   - **Brass Sluice Valves (`V1`, `V2`, `V3`)**: Fixed vertical stone channels fitted with a brass gate. Clicking or pressing `Enter`/`Space` toggles between **OPEN** (passes water, costs 1 drop when connected) and **SHUT** (blocks water completely, sealing leaks or cutting off side branches).
   - **Fixed 4-Way Courtyard Basin (`hub`)**: Anchored at `(3, 2)` and always open in all four directions, creating meaningful valve and leak-management decisions around its North and South ports.
   - **Undo & Reset**: Every rotation or valve toggle pushes a reversible snapshot onto the undo stack (`Z` / `Backspace` / `Ctrl+Z` or the Undo button). The Reset button (`R`) restores the board to its exact initial layout.

---

## Board Topology & Puzzle Structure (`6 × 5`)

```
Col:    0         1          2          3          4          5
Row 0:  Planter   Corner     Straight   Tee        Marigold   Planter
Row 1:  Planter   Valve V1   Planter    Straight   Straight   Planter
Row 2:  SPRING    Tee        Tee        Hub (4-w)  Tee        Corner
Row 3:  Planter   Planter    Valve V2   Valve V3   Corner     Jasmine
Row 4:  Lavender  Straight   Corner     Tee        Corner     Planter
```

- **Immediate Turn-0 Legibility**: On load, water already flows out of the Spring through `(1, 2)` → open Valve `V1 (1, 1)` → `(1, 0)` (3 / 9 drops used, 0 plants watered). Players see live water movement and how channels and open valves behave without needing a tutorial modal.
- **Intentional Near-Miss Routes**:
  - Following the initial **Upper Scenic Route** (`V1 → (1,0) → (2,0) → (3,0) → Marigold`) reaches all three plants at **12 drops** (3 over budget), prompting the player to look for a shared central trunk.
  - Branching North early at the fixed **4-Way Basin** (`(3,2) → (3,1) → (3,0) → Marigold`) reaches all three plants at **10 drops** (1 over budget).
- **Optimal 9-Drop Solutions (Exhaustively Verified)**:
  - Exhaustive state-space search confirms **no topological solution exists in 8 or fewer drops**.
  - Sharing the central trunk `(1,2) → (2,2) → (3,2) → (4,2)` while opening `V2 (2,3)` for Lavender, shutting `V3 (3,3)` and rotating `(3,1)` to seal the fixed basin's leaks, sealing the North leak at `V1 (1,1)` (or rotating `(1,2)`), and branching from `(4,2)` North through `(4,1)` to Marigold and either South through `(4,3)` or East through `(5,2)` to Jasmine hydrates all three plants in **exactly 9 drops**.

---

## Visual Direction & Accessibility

- **Palette**: Warm, bright Mediterranean courtyard aesthetic—sun-washed travertine cream (`#f8f1e3`), warm limestone tiles (`#fbf6ec`), sandstone channel grooves (`#ccb898`), terracotta pots (`#c4643f`), antique brass valves (`#b58326`), emerald blooming foliage (`#2d7d4f`), and sunlit turquoise spring water (`#0f86a6` / `#27bad7`).
- **Non-Color Redundancy**: Dry, hydrated, and low-pressure states differ in stroke thickness, line style (solid shimmering vs. thin dashed trickle), flower geometry (closed buds vs. full Marigold/Lavender/Jasmine blooms), explicit tile/HUD badges (`OPEN`/`SHUT`, `Thirsty`/`Low Pressure`/`Blooming`), and numeric drop counters.
- **Controls & ARIA**:
  - Full mouse/touch support with large targets (`>= 44px`).
  - Full keyboard control: `Arrows` / `WASD` navigate the 6×5 grid with roving `tabindex`, `Enter`/`Space`/`E` rotate or toggle, `Q` rotates counter-clockwise, `Z`/`Ctrl+Z` undo, `R` resets.
  - Semantic `role="grid"`, descriptive per-tile `aria-label` announcements, `aria-pressed` on brass valves, `role="meter"` on the water drop gauge, `aria-live="polite"` move/win announcements, and `prefers-reduced-motion: reduce` support.

---

## Architecture & Automated Testing

- **`index.html`**: One-screen semantic layout with header controls, board section, non-blocking win banner, water drop meter, plant hydration cards, and courtyard guide.
- **`style.css`**: Self-contained responsive layout, warm courtyard tokens, focus states, and subtle CSS water shimmer animation.
- **`game.js`**: Pure deterministic puzzle engine (`createGardenEngine`), inline SVG tile renderers, keyboard/mouse DOM controller, and read-only automated gating hook `window.__GARDEN_PUZZLE__` (`Object.freeze({ getState, reset })` defined non-writable/non-configurable, returning deeply frozen state snapshots).
- **`test_puzzle.mjs`**: Automated Node.js test suite (`node test_puzzle.mjs`) verifying:
  1. Initial board invariants and Turn-0 water flow.
  2. Complete reversibility (rotation cycles, counter-clockwise rotation, valve toggling, full undo stack, reset, and fixed-tile immutability).
  3. Partial hydration within budget.
  4. Over-budget low-pressure trapping (12-drop and 10-drop decoys).
  5. End-to-end solvability for both optimal 9-drop solutions plus undo/redo across the win boundary.
  6. Mathematical proof that no 8-drop solution exists.
  7. Read-only `window.__GARDEN_PUZZLE__` contract, DOM synchronization, and keyboard controls.
  8. Static verification of zero external assets, zero sound APIs, and zero timers.
