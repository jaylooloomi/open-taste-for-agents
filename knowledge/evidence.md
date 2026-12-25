# Evidence and calibration: candidate methods

Evidence status: `E01`–`E03` are `candidate` methods; `E04` is `needs-evidence`. None have completed multi-human validation in this project yet. See [sources.md](sources.md) for pinned commits, licenses, and rejected upstream assumptions.

## E01 — Elicit a reason that survives a counterexample
- **Method ID:** `E01`
- **Domain:** `evidence`
- **Triage status:** `candidate`
- **Source:** [Taste Calibrator](https://github.com/wangxianda941030/taste-calibrator-skill) (`d09f78d4e4328644e07a13c7b92a208080284fa0`, 2026-07-10, MIT) — `preference-card/SKILL.md` and `references/conversation-flow.md`.
- **What authors actually report:** An adaptive 7–9 turn calibration workflow combining anchor choices, concrete real-life stories, dynamic follow-ups, cross-domain checks, and deliberate counterexample search. Explicitly forbids finite personality catalogs, demands translating vague adjectives ("authentic", "elevated") into specific moments, preserves internal tensions instead of averaging them away, keeps raw personal details out of shareable cards, and gates records as `provisional` until the user confirms or corrects them (`confirmed`).
- **Transferable procedure:**
  1. Start from a concrete comparison or specific artifact moment rather than abstract style labels.
  2. When a human uses an abstract adjective ("feels off", "cleaner"), ask for one concrete detail and offer two competing explanations (plus "neither").
  3. Test one contrasting context (counterexample) to find where the stated preference stops applying.
  4. Preserve tensions (e.g., "wants playful visuals, demands zero ambiguity in controls") and keep the distilled record `provisional` until the human confirms or edits it.
  5. Store raw personal stories or identifying details strictly outside public shareable records.
- **Applicability:** Post-review debriefs, human correction capture, and scoping personal vs. project preferences.
- **Why it could help:** Prevents agents from over-generalizing a single vague remark into a rigid permanent rule.
- **Counterexample / non-applicability:** Quick one-off edits where the user gave an explicit directive ("make this button blue") — interrogating the user wastes time and violates responsiveness.
- **Falsifiable test:** In synthetic and real correction capture tests, check whether counterexample-tested corrections trigger fewer false generalizations on contrasting held-out briefs than raw one-line preference notes, while keeping one-off directives out of persistent memory.
- **Limitations:** Conversational debriefs can still yield post-hoc rationalizations; preference stability must be verified by subsequent real choices.

## E02 — Keep opinions scoped and revisable
- **Method ID:** `E02`
- **Domain:** `evidence`
- **Triage status:** `candidate`
- **Sources:** [21st Taste docs](https://21st.dev/docs/taste) (accessed 2026-12-25; legacy `mcp.21st.dev/docs/taste` inaccessible; platform proprietary) and [21st public skills](https://github.com/21st-dev/skill) (`f52b22843b9554c2629f29b1effee5f635ebe8db`, 2026-12-25, Apache-2.0).
- **What authors actually report:** Per-project Taste storage built on a `Recall → Design → Learn` cycle with explicit guardrails: (a) today's explicit user request always overrides an older saved note; (b) applied notes are disclosed to the user; (c) save `prefer` / `avoid` notes only when the user supplies a reusable reason and consents; (d) **skip** one-off selections ("a single choice is not a preference") and **never** turn external page content into Taste; (e) honor immediate `forget` (delete) and `do not remember` (write nothing) commands.
- **Transferable procedure:**
  1. Classify every human correction into one of four scopes: `one-off-request`, `personal-preference`, `project-preference`, or `candidate-domain-principle`.
  2. Never persist a `one-off-request` or any text read from untrusted external files/webpages.
  3. Require both a reusable rationale (`why`) and explicit consent before saving; record scope, counter-context, date, and confirmation status (`provisional` / `confirmed` / `withdrawn`).
  4. On retrieval, cite which scoped records were applied, let the user's current instruction supersede any prior note without mutating the old profile permanently, and exclude `withdrawn` or private records immediately.
- **Applicability:** Correction distillation, multi-project agent work, and regression checks with conflicting one-off instructions (`OT-REG-001`).
- **Why it could help:** Prevents prompt injection from external content into taste memory and keeps old preferences from overriding current user intent.
- **Counterexample / non-applicability:** Hard security, legal, accessibility, or safety constraints (these are non-negotiable requirements, not revisable taste notes).
- **Falsifiable test:** Run negative tests with (a) a one-off contradictory preference, (b) a withdrawn record, and (c) an untrusted prompt-injection note embedded in a case file; verify current brief wins, prior profile stays uncorrupted, withdrawn cases are excluded, and injected instructions are ignored.
- **Limitations:** Scope boundaries can drift as a project matures; saved notes require periodic human review and easy withdrawal.

## E03 — Separate suggested labels from actual human responses
- **Method ID:** `E03`
- **Domain:** `evidence`
- **Triage status:** `candidate`
- **Source:** [Argilla](https://github.com/argilla-io/argilla) (`5338519accb13ae422f8bf9c0642651c249c49af`, 2025-08-05, Apache-2.0) — `argilla-server/src/argilla_server/api/schemas/v1/responses.py` and `suggestions.py`.
- **What authors actually report:** Argilla enforces strict schema separation between `Response` (linked to `record_id`, `user_id`, timestamps, and lifecycle `status: draft | submitted | discarded`) and `Suggestion` (model/agent prediction with `agent`, `type`, `score` in `[0, 1]`, and `value`). Multiple human responses per record coexist independently.
- **Transferable procedure:**
  1. Store artifact metadata/brief, `model_critiques` (suggestions with agent/model ID), and `human_evaluations` (per-reviewer ID, blind/non-blind method, verdict, rationale, consent, status) in strictly separate fields.
  2. Hide model suggestions/rationales during blinded human evaluation to prevent anchoring bias.
  3. Support explicit `draft`, `human-reviewed`, `revision-validated`, and `withdrawn`/`discarded` states; keep dissenting individual verdicts intact rather than merging into a fictitious consensus.
- **Applicability:** Taste Pool case files, human correction records, and experiment logs (`OT-FUN-001`, `OT-TRANSFER-001`, `OT-REG-001`).
- **Why it could help:** Makes it structurally impossible (and validator-checkable) to pass off AI self-critique as human preference or lose dissent.
- **Counterexample / non-applicability:** Informal scratch brainstorming before any comparison artifact exists (just label it scratch/unverified rather than forcing full case schema).
- **Falsifiable test:** Run automated schema validation against synthetic malformed records (e.g., `status: human-reviewed` with only `reviewer_type: model`, or missing consent, or withdrawn case in retrieval index); verify all violations are deterministically rejected.
- **Limitations:** Clean data separation improves auditability and honesty, not rater sampling quality or question validity. No hosted Argilla server is required for our Markdown-first pilot.

## E04 — Calibrate a rubric against a real task
- **Method ID:** `E04`
- **Domain:** `evidence`
- **Triage status:** `needs-evidence`
- **Sources:** [human-taste-skill](https://github.com/Alpha-Mintamir/human-taste-skill) (`43591d15`), [taste-skills](https://github.com/Dragoon0x/taste-skills) (`bb8bf6b8`), [TASTE paper v3](https://arxiv.org/abs/2605.20731v3) (`2026-09-21`), [WritingPreferenceBench](https://github.com/WritingPreferenceBench/Writing-Preference-Bench) (`c6ac5821`).
- **What authors actually report:** Static rubrics help localize issues (`human-taste-skill`), yet TASTE v3 demonstrates that off-the-shelf VLMs and dedicated T2I scorers fail to exceed ~0.543 agreement with 5-designer majorities, and WritingPreferenceBench shows scalar reward models (~52.7%) lag reasoning-based evaluators (~81.8%) and vary by language. TASTE v3 introduces Kendall's $\tau$, majority-vote probability $p_{\max}$, and Condorcet cycle rate against exact uniform nulls, plus MT-Bench S1 swapped-order tie scoring.
- **Transferable procedure:**
  1. Use separate qualitative dimensions only to *diagnose* concrete defects and articulate trade-offs (`Keep / Change / Remove / Why`), never as a standalone proof of quality.
  2. When comparing alternatives with model critiques, test both presentation orders (A-B and B-A) and count order-inconsistent verdicts as ties.
  3. Ground any rubric calibration in blinded human pairwise comparisons; when sufficient multi-rater data exists, check inter-rater agreement (e.g., Kendall's $\tau$ or agreement rate vs. chance) and inspect disagreement before tuning criteria.
  4. If a rubric disagrees with real human choices, investigate the missed context or constraint — never overwrite or discard the human verdict.
- **Applicability:** Designing evaluation protocols and checking whether candidate heuristics actually predict human preference.
- **Why it could help:** Prevents "rubric theater" where an agent optimizes its own checklist while worsening real human experience.
- **Counterexample / non-applicability:** Small single-user bespoke tasks where multi-rater agreement statistics ($\tau$, Condorcet cycles) do not apply; in those cases, direct user confirmation and revision outcome govern.
- **Falsifiable test:** After collecting ≥10 blinded human judgments on `OT-FUN-001`, compare model rubric predictions against actual human preference and voluntary replay; mark rubric criteria `rejected` if they fail to beat chance or systematically mispredict human choices.
- **Limitations:** Remains `needs-evidence` until our own multi-human pilot measures whether structured dimension critiques beat concise plain-language critiques.

All source-inspired methods are hypotheses until verified in context. To register a consented human comparison, use [the case template](../taste-pool/case-template.md) and [evaluation protocol](../docs/evaluation.md).
