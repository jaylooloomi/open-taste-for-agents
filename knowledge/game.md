# Game experience: candidate methods

Evidence status: source-derived candidate methods (`candidate`); none have passed independent human blind validation in this project yet. See [sources.md](sources.md) for pinned commits, licenses, and rejected upstream assumptions.

## G01 — Learn from behavior, not feature counts
- **Method ID:** `G01`
- **Domain:** `game`
- **Triage status:** `candidate`
- **Source:** [RecursiveGameCreator](https://github.com/IMBALDY/RecursiveGameCreator) (`8284caeac655e8c6c08354a759b97b1599d426fd`, 2026-10-08, MIT code; external benchmarks/assets separate) — specifically `docs/architecture.md` and `src/game_agent_lite/prompts/reviewer.md`.
- **What authors actually report:** An 8-stage sequential loop (`design → draft → assets → integrate → check → play → review → select`) where programmatic play policies produce real engine inputs, public state logs, screenshots, and 2 FPS recordings. Authors explicitly note that Harbor `reward=1` checks schema validity (not fun), that gameplay/asset/visual changes are not yet cleanly isolated, and that model preference under scripted play does not establish real player enjoyment.
- **Transferable procedure:**
  1. Freeze a playable baseline and state the intended moment of enjoyment (e.g., risk-reward route choice).
  2. Run reproducible play trajectories and inspect actual rendered frames + state transitions: `player decision → available alternatives → outcome → visible feedback`.
  3. Mark dead time (waiting without agency), false choices (one option always dominates), and unreadable failure (player cannot tell why they lost or what to try next).
  4. Change one targeted mechanism (or feedback signal) without bloating unrelated mechanics, then replay under identical seeds/controls.
  5. Keep gameplay changes distinguishable from cosmetic asset swaps; ask real players whether the decision feels clearer and more engaging.
- **Applicability:** Single-screen or session-based games where player agency, pacing, and feedback clarity drive replay motivation.
- **Why it could help:** Prevents agents from confusing added features, particle effects, or passing build checks with genuine playability and meaningful choice.
- **Counterexample / non-applicability:** Ambient toys, kinetic sandboxes, or introductory orientation tutorials where immediate high-stakes trade-offs can overwhelm new players instead of orienting them.
- **Falsifiable test:** In a matched A/B game trial (e.g., `OT-FUN-001`), inspect scripted play traces for route usage and wasted idle time, then run blinded human playtests measuring preference and voluntary replay rate. Falsified if behavior-driven revision fails to outperform a plain-brief or concise-note baseline in human preference or introduces accessibility/clarity regressions.
- **Limitations:** Scripted policies can optimize win rate while remaining blind to boredom, surprise, control feel, and social fun. Discrete screenshots cannot prove smooth real-time feel.

## G02 — Protect the good baseline
- **Method ID:** `G02`
- **Domain:** `game`
- **Triage status:** `candidate`
- **Source:** [RecursiveGameCreator](https://github.com/IMBALDY/RecursiveGameCreator) (`8284caeac655e8c6c08354a759b97b1599d426fd`, 2026-10-08, MIT code) — `docs/architecture.md` §9 (`promote(C)`) and `src/game_agent_lite/prompts/reviewer.md`.
- **What authors actually report:** Promotion of a candidate build over the current best baseline requires passing build/config checks, valid version-matched play evidence, actual content diff, and consistent preference across both A-B and B-A presentation orders; `tie` and `unavailable` verdicts prevent promotion.
- **Transferable procedure:**
  1. Maintain an immutable, reversible baseline (champion) and an explicit list of invariants (core loop works, controls responsive, accepted strengths intact).
  2. Gate both champion and challenger identically on functionality and accessibility before any taste comparison.
  3. Compare anonymously in swapped orders (A-B and B-A); treat order-inconsistent verdicts or insufficient evidence as `tie` / `unavailable`, never forcing a winner.
  4. Adopt the challenger only when the intended experience improves without regressing core playability or accepted strengths. Stop within a fixed iteration and token budget.
- **Applicability:** Iterative game refinement or revision rounds where an agent risks breaking a working feel while chasing polish.
- **Why it could help:** Blocks regressions disguised as visual upgrades and counters position bias in side-by-side comparisons.
- **Counterexample / non-applicability:** Early divergent prototyping when the baseline is fundamentally broken and a clean architectural rewrite is needed rather than incremental protection; also do not require unanimous human agreement across diverse player subgroups (preserve subgroup dissent instead of hiding it).
- **Falsifiable test:** Introduce a controlled revision that adds visual complexity while harming control responsiveness or route balance. Verify the gate rejects promotion and preserves the baseline; verify in human blind tests that retained baselines do not lose to rejected challengers.
- **Limitations:** Model-side swapped-order agreement reduces position bias in model review but does not validate human fun; repeated re-rolling until a candidate passes invalidates the budget control.
