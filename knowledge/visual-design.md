# Visual design: candidate methods

Evidence status: source-derived candidate methods (`candidate`); none have passed independent human blind validation in this project yet. See [sources.md](sources.md) for pinned commits, licenses, and rejected upstream assumptions.

## D01 — Diagnose the moment, not the adjective
- **Method ID:** `D01`
- **Domain:** `visual-design`
- **Triage status:** `candidate`
- **Source:** [human-taste-skill](https://github.com/Alpha-Mintamir/human-taste-skill) (`43591d157472c87e27418d47e406005cc65c96a8`, 2026-02-25, MIT) — `skills/human-taste/SKILL.md`.
- **What authors actually report:** Proposes a 6-dimension UX rubric anchored to visible UI elements, a single highest-impact verdict, and an explicit AI-UI failure-mode list (over-decoration, generic template composition, inconsistent density, missing edge states, surface polish without structural clarity). Uses a fixed weighted average `(3+3+3+2+2+1)/14`, which we **reject** as uncalibrated.
- **Transferable procedure:**
  1. Inspect the actual rendered output at its target viewport(s) (never critique CSS/HTML in the abstract).
  2. Record observable facts first: first focal element seen, competing focal points, next intended action, and missing states (empty/error/focus).
  3. Flag concrete AI-generation failure modes (unmotivated gradients/shadows, surface polish hiding unclear hierarchy) only when actually visible.
  4. State one observable defect (`element → location → effect on task`) and propose the single smallest high-impact revision — or explicitly recommend **no change** if evidence does not justify editing.
- **Applicability:** UI screens, cards, dashboards, game HUDs, and landing layouts where comprehension and interaction clarity matter.
- **Why it could help:** Replaces vague adjectives ("make it cleaner/premium") with verifiable visual edits and prevents unnecessary churn.
- **Counterexample / non-applicability:** Expressive editorial posters or art pieces that intentionally cultivate visual ambiguity or layered density; also distinct from formal WCAG compliance audits (accessibility is a hard constraint, not an aesthetic preference).
- **Falsifiable test:** In `OT-REG-001` (visual card hierarchy revision), compare targeted element-level diagnosis against vague style prompts; check whether blinded humans confirm hierarchy improved without regressing accepted typography, spacing, or legibility.
- **Limitations:** Model-generated critiques can still hallucinate visual issues or over-index on minimalism unless verified against rendered screenshots and real users.

## D02 — Intentional details and absence
- **Method ID:** `D02`
- **Domain:** `visual-design`
- **Triage status:** `candidate`
- **Source:** [taste-skills](https://github.com/Dragoon0x/taste-skills) (`bb8bf6b8bb0b56160ca34846158286855c6f091d`, 2026-02-27, MIT; `TERMS.md` marks skills experimental opinionated heuristics) — `skills/analysis/absence-audit/SKILL.md` and `skills/judgment/tradeoff-assessment/SKILL.md`.
- **What authors actually report:** Opinionated critique skills emphasizing *Absence Audit* (separating deliberate restraint from accidental omission) and *Tradeoff Assessment* (naming both what is prioritized and what is sacrificed, avoiding false binaries). No empirical human benchmark is reported upstream.
- **Transferable procedure:**
  1. Inspect key craft details at rendered scale: type hierarchy, spacing relationships, material/contrast cues, focus indicators, and state-communicating motion.
  2. Run an **absence check**: list conspicuous omissions and classify each as *intentional restraint* (reduces noise, sharpens focus) vs. *accidental gap* (missing focus state, unreadable mobile layout, missing error feedback).
  3. State every proposed change as an explicit trade-off (`prioritizes X at the cost of Y`) and record what already works and must be **kept** untouched.
- **Applicability:** Refining existing interfaces, editorial cards, or compact game HUDs where adding elements often degrades clarity.
- **Why it could help:** Prevents agents from "fixing" deliberate restraint by adding clutter, and prevents stripping essential affordances in the name of minimalism.
- **Counterexample / non-applicability:** High-density pro tools (e.g., trading desks, DAWs) or celebratory festival posters where information density or visual exuberance is an explicit user goal.
- **Falsifiable test:** On a card or HUD with known intentional whitespace and one genuine missing affordance (e.g., weak focus ring or unclear primary label), test whether the agent preserves the whitespace while fixing only the genuine gap, verified by side-by-side screenshots and human review.
- **Limitations:** Whether an omission is intentional or accidental cannot always be inferred from pixels alone; check the brief and project context first.

## D03 — Compare separate quality dimensions
- **Method ID:** `D03`
- **Domain:** `visual-design`
- **Triage status:** `candidate`
- **Source:** [TASTE code](https://github.com/purvanshi/taste) (`e37f02d2e79125bb692b432214928101f026fcc9`, 2026-06-01, MIT code; HF dataset separate) and [TASTE paper v3](https://arxiv.org/abs/2605.20731v3) (2026-09-21).
- **What authors actually report:** Two disjoint cohorts of 5 professional designers ranked 4 T2I outputs across 9 criteria — separating **aesthetic craft** (holistic preference, mood/tone, visual hierarchy, color harmony, typography craft) from **brief fidelity** (holistic preference, color accuracy, spatial accuracy, typography text fidelity) plus hallucination flags. Every criterion beat the random-rater null, yet agreement sat in the moderate subjective-taste regime, and off-the-shelf VLM judges / T2I scorers achieved only 0.499–0.543 macro agreement with the designer majority (near 0.50 chance).
- **Transferable procedure:**
  1. Separate **brief fidelity** (did requested elements, copy, spatial relationships, and constraints render accurately?) from **aesthetic craft** (hierarchy, typography, color harmony, mood/tone).
  2. Evaluate changed axes independently alongside an overall holistic preference and written rationale.
  3. When one axis improves while another worsens (e.g., sharper hierarchy but reduced warmth), surface the trade-off explicitly rather than averaging scores; preserve rater disagreement.
- **Applicability:** Visual A/B comparisons, graphic layouts, UI redesign reviews, and regression checks (`OT-REG-001`).
- **Why it could help:** Prevents strong aesthetic polish from hiding brief violations, and prevents single scalar scores from masking regressions on an accepted strength.
- **Counterexample / non-applicability:** Rapid solo sketching where breaking down 9 axes adds overhead without informing a real decision; also graphic-design panel findings do not automatically generalize to interactive UX or different cultural audiences.
- **Falsifiable test:** Compare multi-axis structured critique + human side-by-side review against single-score review on `OT-REG-001` where a variant improves hierarchy at the expense of spacing/legibility; verify the multi-axis check detects the regression and blocks unreviewed replacement.
- **Limitations:** Upstream data is static graphic design images judged by US/recruited professional designers; dataset assets and scorer weights are not imported here.

## D04 — Transfer a principle, not surface style
- **Method ID:** `D04`
- **Domain:** `visual-design`
- **Triage status:** `candidate`
- **Sources:** [taste-skills](https://github.com/Dragoon0x/taste-skills) (`bb8bf6b8bb0b56160ca34846158286855c6f091d`, MIT) — `skills/reference-building/principle-tagging/SKILL.md`; [21st public skills](https://github.com/21st-dev/skill) (`f52b22843b9554c2629f29b1effee5f635ebe8db`, 2026-12-25, Apache-2.0) — `skills/21st/SKILL.md`.
- **What authors actually report:** `taste-skills` requires tagging references by transferable principle (max 3 tags such as `hierarchy-through-scale-contrast`, never aesthetic labels like `dark UI` or `gradient`). `21st/SKILL.md` adds that multi-direction proposals must differ on at least two structural axes (color-only variants do not count), patterns shared across multiple references are stronger than one opinion, and before/after PR comparisons must capture the running app at matched route, state, theme, and viewport size.
- **Transferable procedure:**
  1. Extract the underlying problem-solving principle from a reference or prior case (complete: *"This demonstrates [principle] to solve [problem] in [context]"*); limit to ≤3 principle tags and ban surface-style tags.
  2. When proposing alternatives, make each option differ along ≥2 substantive axes (hierarchy, density, layout, interaction, pacing) rather than superficial palette swaps.
  3. Apply the principle using the target project's own visual language and constraints, never cloning protected aesthetics, copy, or assets.
  4. Verify before/after with matched running-app screenshots (identical route, state, data, theme, and viewport width).
- **Applicability:** Cross-project design adaptation, cross-context transfer (`OT-TRANSFER-001`), and before/after UI regression inspection (`OT-REG-001`).
- **Why it could help:** Stops agents from copying surface styling (colors, borders, mechanics) across incompatible domains while still carrying forward why a decision worked.
- **Counterexample / non-applicability:** Strict brand-consistency tasks where exact adherence to an existing design system's surface tokens IS the explicit requirement.
- **Falsifiable test:** In `OT-TRANSFER-001` (timed street courier → calm turn-based garden puzzle), inspect whether the agent transfers decision-clarity principles without copying dark-night styling, timers, or road hazards, and test whether it declines the pattern in a novice-tutorial counter-context.
- **Limitations:** Extracting an overly abstract principle ("make it clear") loses actionable value; principles must stay tied to observable mechanics or layout structures.
