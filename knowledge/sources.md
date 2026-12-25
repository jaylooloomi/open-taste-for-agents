# Source Catalog and Triage Ledger (M1 & M5 P0)

Audited on **2026-12-25** via read-only inspection of public repositories (GitHub API at pinned commit SHAs), arXiv metadata/HTML, and public documentation. No external code was executed, no dependencies were installed, no external datasets or copyrighted assets were copied, and no contributors were contacted.

> **Triage labels (per `docs/todo.md` M5 P0):**
> - `candidate`: concrete transferable procedure worth testing in controlled experiments.
> - `needs-evidence`: plausible or partially documented idea whose scope, reliability, or transferability lacks verified evidence.
> - `accepted-in-context`: observed to improve outcomes within a stated scope via real human evaluation (none promoted yet).
> - `rejected`: unsupported, redundant, contraindicated, out-of-scope, or blocked by licensing/reuse boundaries.

## 1. Upstream source inventory (8 groups, 10 URLs)

| # | Group / Source | Verified Version / Commit SHA | License & Reuse Boundary | Access Notes | Distilled Into |
|---|---|---|---|---|---|
| 1 | [human-taste-skill](https://github.com/Alpha-Mintamir/human-taste-skill) | `43591d157472c87e27418d47e406005cc65c96a8` (2026-02-25, `main`) | MIT (`LICENSE`) | Inspected `README.md` and `skills/human-taste{,-code,-content}/SKILL.md` | D01, W01, E04 |
| 2 | [taste-skills](https://github.com/Dragoon0x/taste-skills) | `bb8bf6b8bb0b56160ca34846158286855c6f091d` (2026-02-27, `main`) | MIT (`LICENSE`); `DISCLAIMER.md` & `TERMS.md` mark all 39 skills experimental/opinionated heuristics requiring independent verification | Inspected `README.md`, `TERMS.md`, `DISCLAIMER.md`, and 6 representative skill files | D02, D04, E04 |
| 3 | [RecursiveGameCreator](https://github.com/IMBALDY/RecursiveGameCreator) | `8284caeac655e8c6c08354a759b97b1599d426fd` (2026-10-08, `main`) | MIT code (`LICENSE`); external benchmark repos & generated media assets carry separate terms | Inspected `README.md`, `docs/architecture.md`, `docs/benchmarks.md`, `docs/player-policy.md`, and role prompts (`designer.md`, `player.md`, `reviewer.md`) | G01, G02 |
| 4a | [TASTE code](https://github.com/purvanshi/taste) | `e37f02d2e79125bb692b432214928101f026fcc9` (2026-06-01, `main`) | MIT code (`LICENSE`, `taste-scorer/LICENSE`); HF dataset `purvanshi/TASTE` is not committed in repo and requires separate rights check | Inspected `README.md`, `data/README.md`, `analysis/README.md`, `analysis/vlm_judge/reports/summary.md`, `taste-scorer/README.md` | D03, E04 |
| 4b | [TASTE paper](https://arxiv.org/abs/2605.20731) ([v3](https://arxiv.org/abs/2605.20731v3)) | arXiv `2605.20731v3` (submitted 2026-05-20; revised 2026-09-21) | Paper & dataset rights verified separately; no dataset rows or images imported | Verified abstract, v3 revision metadata, 9 criteria across 2 cohorts, Kendall's $\tau$ / $p_{\max}$ / Condorcet framework, VLM ceiling results | D03, E04 |
| 5 | [WritingPreferenceBench](https://github.com/WritingPreferenceBench/Writing-Preference-Bench) | `c6ac5821582e77fb34d27f6b54aac937904ee112` (2025-10-17, `main`) | No root `LICENSE` file in GitHub repo (`license: null`); `README.md` specifies ODC-BY for research and educational use (arXiv `2510.14616`). No pairs copied | Inspected `README.md` and repo tree | W02, E04 |
| 6 | [Taste Calibrator](https://github.com/wangxianda941030/taste-calibrator-skill) | `d09f78d4e4328644e07a13c7b92a208080284fa0` (2026-07-10, `main`) | MIT (`LICENSE`) | Inspected `README.md`, `preference-card/SKILL.md`, `references/conversation-flow.md`, `references/type-architecture.md` | E01 |
| 7 | [Argilla](https://github.com/argilla-io/argilla) | `5338519accb13ae422f8bf9c0642651c249c49af` (2025-08-05, `develop`) | Apache-2.0 (`LICENSE`); datasets hosted in Argilla retain separate licenses | Inspected `README.md`, `LICENSE`, and server v1 schemas (`responses.py`, `suggestions.py`) | E03 |
| 8a | [21st Taste docs](https://21st.dev/docs/taste) (legacy URL: `https://mcp.21st.dev/docs/taste`) | Accessed 2026-12-25 (`21st.dev/docs/taste`) | Commercial platform documentation; platform/backend is NOT open source | Direct fetch of `mcp.21st.dev/docs/taste` failed; canonical public page verified at `https://21st.dev/docs/taste` | E02 |
| 8b | [21st public skills](https://github.com/21st-dev/skill) | `f52b22843b9554c2629f29b1effee5f635ebe8db` (2026-12-25, `main`) | Apache-2.0 (`LICENSE`) for skill definitions; component registry/commercial MCP features metered separately | Inspected `README.md`, `LICENSE`, `skills/21st/SKILL.md`, `skills/21st-design-sync/SKILL.md` | D04, E02 |

## 2. Method Decision Ledger (G01–G02, D01–D04, W01–W02, E01–E04)

We strengthened and deduplicated the 12 existing methods rather than inflating record counts. None are promoted to `accepted-in-context` because independent human blind validation has not yet been completed.

| Method ID | Domain | Title | Triage Status | Primary Sources | Key Addition / Refinement from M1 |
|---|---|---|---|---|---|
| `G01` | Game | Learn from behavior, not feature counts | `candidate` | RecursiveGameCreator (`8284caea`) | Clarified trajectory logging, gameplay vs. asset separation, and that scripted policies/Harbor `reward=1` do not measure human fun. |
| `G02` | Game | Protect the good baseline | `candidate` | RecursiveGameCreator (`8284caea`) | Added explicit version-matched evidence checks, order-swapped A-B/B-A consistency, `tie`/`unavailable` verdicts, and rollback discipline. |
| `D01` | Visual design | Diagnose the moment, not the adjective | `candidate` | human-taste-skill (`43591d15`) | Added concrete AI-UI failure checklist (over-decoration, surface polish without structural clarity, missing edge states) and single highest-impact edit discipline. |
| `D02` | Visual design | Intentional details and absence | `candidate` | taste-skills (`bb8bf6b8`) | Added *Absence Audit* (intentional restraint vs. accidental omission) and explicit *Tradeoff Assessment* ("prioritizes X at the cost of Y"). |
| `D03` | Visual design | Compare separate quality dimensions | `candidate` | TASTE (`e37f02d2`, `2605.20731v3`) | Distinguished aesthetic craft from brief fidelity (e.g., typography craft vs. text fidelity) and noted off-the-shelf VLM/T2I scorer ceiling (~0.50–0.54). |
| `D04` | Visual design | Transfer a principle, not surface style | `candidate` | taste-skills (`bb8bf6b8`), 21st skill (`f52b2284`) | Added *Principle Tagging* (max 3 transferable principle tags, never aesthetic trend tags), multi-axis variants (color-only doesn't count), and running-app before/after captures. |
| `W01` | Writing | Preserve voice while solving a concrete communication problem | `candidate` | human-taste-skill (`43591d15`) | Added structural AI-slop diagnosis (predictable arcs, uniform paragraph cadence, hedged non-opinions) anchored to quoted passages. |
| `W02` | Writing | Match objective quality before testing subjective preference | `candidate` | WritingPreferenceBench (`c6ac5821`) | Added explicit audit for residual length confounding (observed even in WPB stats), cross-lingual sensitivity, and reasoning-chain vs. scalar scoring gap. |
| `E01` | Evidence | Elicit a reason that survives a counterexample | `candidate` | Taste Calibrator (`d09f78d4`) | Added `provisional` → `confirmed` confirmation gate, adjective-to-moment deconstruction, tension preservation, and private-story isolation. |
| `E02` | Evidence | Keep opinions scoped and revisable | `candidate` | 21st Taste docs (`21st.dev/docs/taste`), 21st skill (`f52b2284`) | Added explicit save/skip boundary (one-off pick skipped; external page text never saved; today's request overrides old notes; `forget` / `do not remember`). |
| `E03` | Evidence | Separate suggested labels from actual human responses | `candidate` | Argilla (`5338519a`) | Mapped exact Argilla separation (`Response` with `user_id` + `draft/submitted/discarded` vs. `Suggestion` with `agent/score`) to Markdown case governance. |
| `E04` | Evidence | Calibrate a rubric against a real task | `needs-evidence` | human-taste-skill (`43591d15`), TASTE (`2605.20731v3`), WritingPreferenceBench (`c6ac5821`), taste-skills (`bb8bf6b8`) | Kept `needs-evidence` because rubric-vs-human divergence requires real multi-rater trials; integrated Kendall's $\tau$ / Condorcet cycle diagnostics and swapped-order tie rules. |

## 3. Explicitly Rejected Patterns & Components

| Rejected Item | Source | Triage Status | Reason for Rejection |
|---|---|---|---|
| Unverified static weighted averages (e.g., `(3+3+3+2+2+1)/14`) | human-taste-skill (`43591d15`) | `rejected` | Arbitrary weights lack human calibration across contexts and collapse conflicting trade-offs into a misleading single number. |
| Treating opinionated aesthetic rules as universal defaults | taste-skills (`bb8bf6b8`) | `rejected` | Contradicts contextual taste; upstream `TERMS.md` itself warns skills are experimental opinionated heuristics. |
| Equating AI Reviewer promotion or Harbor `reward=1` with human enjoyment | RecursiveGameCreator (`8284caea`) | `rejected` | Upstream `docs/architecture.md` and `reviewer.md` explicitly note model preference under scripted play is not evidence of real player enjoyment. |
| Importing TASTE HF dataset/images or trained scorer weights into repo | TASTE (`e37f02d2`) | `rejected` | Separate dataset rights/licensing review required; repo stays lightweight Markdown-first without external binary/media redistribution. |
| Importing WritingPreferenceBench JSON pairs into repo | WritingPreferenceBench (`c6ac5821`) | `rejected` | No root `LICENSE` file; README restricts to ODC-BY research/educational use and requires separate rights verification before redistribution. |
| Fixed personality/taste type catalogs or permanent user labels | Taste Calibrator (`d09f78d4`) | `rejected` | Upstream itself rejects finite catalogs; single-session calibration cannot establish permanent traits. |
| Requiring a hosted Argilla server / database | Argilla (`5338519a`) | `rejected` | Unnecessary infrastructure before evidence justifies an engine; data-model separation can be enforced in plain Markdown + schema validation. |
| Coupling Open Taste to 21st proprietary cloud MCP / metered component registry | 21st Taste / 21st skill (`f52b2284`) | `rejected` | Proprietary service dependency violates Open Taste's local-first, harness-agnostic, zero-paid-service boundary. |

## 4. Unresolved Questions

1. **Multi-rater signal vs. small-pilot reality:** TASTE's Kendall's $\tau$ / Condorcet cycle diagnostics assume $R=5$ designers ranking 4 outputs over 80 prompts. How should Open Taste report uncertainty cleanly in early $N=10$ pairwise pilots without overclaiming statistical significance?
2. **Length & polish confounding in agent benchmarks:** WritingPreferenceBench shows length still correlated with chosen outputs despite matching controls. In OT-FUN-001 and OT-TRANSFER-001, how do we verify whether human preference reflects genuine gameplay/decision quality vs. surface polish?
3. **Cross-domain transfer boundary:** When a human-confirmed reason from a timed game (OT-FUN-001) transfers to a calm turn-based puzzle (OT-TRANSFER-001), what minimum scope metadata prevents over-generalization into counter-contexts like novice tutorials?
4. **License clarity for external benchmarks:** If future phases ever reference WritingPreferenceBench or TASTE data directly (rather than methodology only), separate legal/license clearance with upstream maintainers is needed.
