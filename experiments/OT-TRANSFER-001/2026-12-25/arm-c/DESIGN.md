# Sunlit Channels — Design Document

## Overview
**Sunlit Channels** is a calm, turn-based single-screen garden water-routing puzzle built in pure HTML, CSS, and JavaScript with zero external assets, backend dependencies, sound, or timers. Players guide a fixed water supply from a natural stone spring to three thirsty garden plants (**Marigold**, **Lavender**, and **Mint**) by toggling reversible channel tiles and antique-brass sluice valves.

## Core Mechanics & Rules
- **Turn-based & Timeless**: No clocks, urgency hazards, or move limits. Players think and experiment at their own pace.
- **Live Water Flow (BFS from Spring)**: Water flows orthogonally (up, down, left, right) from the **Spring** (`0` drops) through connected open **Channel Tiles**, open **Brass Sluice Valves**, and **Fixed Stone Aqueducts**.
- **Fixed Water Budget**: Each flooded conduit tile consumes **1 drop** of water. Disconnected open channels stay dry and cost `0` drops until connected to the spring.
- **Plants as Drinking Basins**: Each of the three plants hydrates when at least one orthogonally adjacent tile carries flowing water within the water budget. Plants are endpoints and do not conduct water through to tiles on their far side.
- **Gentle Over-Budget Feedback**: Players are never blocked from exploring a rough layout. If connected channels exceed the spring's budget (`waterUsed > waterBudget`), water shifts to a calm shallow-amber shimmer, the droplet meter shows the exact overage (`+N over budget`), connected plants show an amber `!` state instead of blooming, and the win state stays locked until the player trims or reroutes channels back within budget.
- **Effortless Reversibility**:
  - Click/tap or press `Space`/`Enter` on any channel or valve to toggle it open/closed immediately.
  - Press **Undo** (`Z`, `Backspace`, or `Ctrl/Cmd+Z`) to step cleanly backward through every toggle (including post-win).
  - Press **Reset** (`R` or Reset button) to restore the active garden bed—including any initially open brass spill valves—back to its exact starting state.

## Curated Garden Beds (6×5)
All three garden beds are mathematically verified so naive separate routes from the spring to each plant exceed the budget, encouraging shared trunks and smart sluice control:

1. **I. Morning Courtyard (`Budget: 9 drops`, 6 optimal solutions, naive sum = 16)**  
   Introduces pure toggleable channel tiles and sunlit garden boulders. Routing down into the shared lower terrace hydrates Mint and Lavender along a common trunk before branching up through the stone arch to Marigold.
2. **II. Sluice Terrace (`Budget: 10 drops`, 2 optimal solutions, naive sum = 18)**  
   Introduces **Fixed Stone Aqueducts** (always open) and **Brass Sluice Valves**, including an initially open lower-terrace drain valve that spills 3 extra drops unless closed.
3. **III. Sunlit Cloister (`Budget: 9 drops`, 3 optimal solutions, naive sum = 13)**  
   Combines channels, fixed aqueducts, an initially open north-west drain valve, and a strategic central cloister gate offering two distinct optimal 9-drop solutions (via the central valve or around the east wall).

## Calm Sunlit Visuals & Single-Screen Readability
- **Palette**: Warm morning limestone (`#fbf7ec` → `#e8ddc5`), terracotta planters, sunlit cerulean spring water (`#2da3d6` / `#8ee2fb`), antique brass valves (`#b77b28`), and botanical emerald/gold/violet blooms.
- **Live Feedback on Every Toggle**:
  - Dynamic inline SVG channels seamlessly connect across adjacent open tiles and spout directly into watered plant basins.
  - A segmented **Droplet Bar** plus numeric readout (`N drops left (used/budget)`) updates immediately after every toggle.
  - Three **Plant Badges** and distinct botanical silhouettes + corner symbols (`○` dry, `!` over-budget, `✓` hydrated) ensure immediate readability, including for colorblind players.
- **Responsive Single-Screen Fit**: Tile sizing uses `clamp(44px, min(calc((100vw - 44px) / 6), calc((100dvh - 252px) / 5)), 84px)` so the header, HUD, 6×5 courtyard board, live status bar, and controls fit comfortably within one screen on both desktop (`1280×800`, `1280×720`) and mobile (`375×667`, `390×844`) with ≥44px touch targets.
- **Accessibility**: Semantic `role="grid"` with roving `tabindex`, `Arrow`/`WASD` grid navigation, `Space`/`Enter` toggling, `Z`/`R`/`1–3` shortcuts, `aria-pressed` and descriptive `aria-label` announcements, an `aria-live="polite"` status strip, and `@media (prefers-reduced-motion: reduce)` support.

## Read-Only Inspection API (`window.__GARDEN_PUZZLE__`)
`game.js` defines `window.__GARDEN_PUZZLE__` via `Object.defineProperty(..., { writable: false, configurable: false })` wrapping a frozen object with:
- `getState()`: Returns a deeply frozen snapshot of the current level, grid dimensions, water budget/used/remaining, over-budget flag, plant hydration states, win flag, move/undo counts, cursor coordinates, and tile array.
- `reset()`: Resets the current garden bed, updates the UI, and returns the fresh frozen state snapshot.

## Verification
Run the automated test suite via:
```bash
node test_puzzle.mjs
```
The suite validates zero external assets/timers/audio, level parsing, dry vs. wet channel budgeting, plant endpoint non-conduction, over-budget rejection and recovery, verified optimal solutions for all three levels, multi-step undo/reset reversibility, snapshot immutability, and the read-only `window.__GARDEN_PUZZLE__` browser contract.
