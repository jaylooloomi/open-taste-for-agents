# Writing: candidate methods

Evidence status: source-derived candidate methods (`candidate`); none have passed independent human blind validation in this project yet. See [sources.md](sources.md) for pinned commits, licenses, and rejected upstream assumptions.

## W01 — Preserve voice while solving a concrete communication problem
- **Method ID:** `W01`
- **Domain:** `writing`
- **Triage status:** `candidate`
- **Source:** [human-taste-skill](https://github.com/Alpha-Mintamir/human-taste-skill) (`43591d157472c87e27418d47e406005cc65c96a8`, 2026-02-25, MIT) — `skills/human-taste-content/SKILL.md`.
- **What authors actually report:** Evaluates copy across clarity, voice authenticity, information density, tone fit, structure, and specificity, anchored to quoted passages. Notes that "AI slop" is primarily a thought-structure failure (predictable section arcs, uniform paragraph cadence, hedged non-opinions, throat-clearing openers) rather than vocabulary alone. Uses an uncalibrated weighted average, which we **reject**.
- **Transferable procedure:**
  1. Identify speaker, audience, occasion, and communication goal before touching a word.
  2. Quote exact passages that obscure meaning, pad insight, or collapse into formulaic structure (e.g., identical three-item lists, repetitive setup/conclusion symmetry, hedged platitudes).
  3. Produce a minimal, restrained revision alongside the original that keeps facts, nuance, and the speaker's distinctive voice intact.
  4. Verify with the human author whether the revision still sounds like them and solves the specific communication defect.
- **Applicability:** Editorial prose, product microcopy, documentation, personal notes, and narrative game text.
- **Why it could help:** Improves clarity and authenticity without sanding off human personality into generic corporate or LLM polish.
- **Counterexample / non-applicability:** Legal notices, compliance disclosures, API reference specs, or safety warnings where standardized, predictable structure and cautious phrasing protect precision and reduce ambiguity.
- **Falsifiable test:** On a held-out English and Traditional Chinese editing pair (same brief and facts), blindly compare a W01-guided restrained edit against an unguided "improve this text" rewrite; ask readers which preserves authentic voice while improving clarity. Falsified if readers cannot distinguish W01 edits from generic AI rewrites or prefer unguided rewrites.
- **Limitations:** Over-aggressive "anti-slop" checklists can produce false positives on legitimate rhetorical parallelisms or concise lists.

## W02 — Match objective quality before testing subjective preference
- **Method ID:** `W02`
- **Domain:** `writing`
- **Triage status:** `candidate`
- **Source:** [WritingPreferenceBench](https://github.com/WritingPreferenceBench/Writing-Preference-Bench) (`c6ac5821582e77fb34d27f6b54aac937904ee112`, 2025-10-17; no root `LICENSE` file — `README.md` specifies ODC-BY for research and educational use; arXiv `2510.14616`). No dataset pairs were copied.
- **What authors actually report:** 1,800 human-annotated pairs (1,200 EN, 600 ZH) across 8 creative writing domains and 51 categories, scored 0–3 by 11 calibrated annotators (retained when ≥2/3 agree and Δscore ≥ 1). Reported results show scalar sequence-classifier reward models average ~52.7% accuracy while reasoning-chain generative RMs reach up to 81.8% (EN) / 73.3% (ZH), and zero-shot LLM judges span 45.1%–65.6% (generally lower on ZH than EN). Notably, README dataset stats still show longer mean length for chosen vs. rejected responses (EN 1,450 vs. 840; ZH 1,874 vs. 1,458), underscoring why length confounding must be audited explicitly.
- **Transferable procedure:**
  1. Ensure both candidate drafts satisfy identical factual accuracy, grammar, brief constraints, and closely matched length (audit actual word/character counts; do not assume parity).
  2. Blind model/method origin, randomize A/B order, and record language, cultural context, and target genre.
  3. Ask human evaluators for choice (`A / B / tie / neither`), concrete rationale, and uncertainty; include a minimal grammar/fact-fix-only baseline so subjective taste gains are not confounded with error correction.
  4. When using model critiques as hypotheses (never as human substitutes), require explicit reasoning chains tied to quoted passages rather than scalar classification.
- **Applicability:** Designing writing A/B benchmarks, bilingual (EN/ZH) editorial comparisons, and auditing evaluator bias.
- **Why it could help:** Separates subjective stylistic quality from trivial grammar fixes, factual errors, or verbosity bias.
- **Counterexample / non-applicability:** Briefs where conciseness vs. elaboration *is* the core stylistic trade-off (forcing identical length would distort the judgment), or tasks with severe factual defects where correctness must be fixed before taste comparison.
- **Falsifiable test:** Run a bilingual (EN + ZH-TW) controlled writing comparison with length-audited drafts and a fix-only control; check whether human preferences hold when length is within ±10% and whether model critiques disagree with human verdicts in ZH vs. EN.
- **Limitations:** Cross-lingual preference transfer is imperfect; WPB covers 8 creative writing genres and cannot validate technical, legal, or conversational taste.
