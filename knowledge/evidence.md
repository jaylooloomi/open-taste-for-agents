# Evidence and calibration: candidate methods

Evidence status: source-described workflows and our own untested protocols.

## E01 — Elicit a reason that survives a counterexample
**Source:** [Taste Calibrator](https://github.com/wangxianda941030/taste-calibrator-skill#它有什么不同) uses adaptive dialogue, concrete personal experiences and attempts to disconfirm initial interpretations.

**Proposed procedure:** Ask a person to compare two examples; get the reason in their words. Offer two plausible explanations of the reason, ask about a real prior experience, then test a contrasting situation. Let the person correct the hypothesis. Record the confirmed limited context; don't assign a permanent type from one choice.

**Limit:** A discussion can produce plausible rationalizations rather than reliable future preference. Clarify uncertainty and test later behavior. Keep personal preference information private unless specific publication consent exists.

## E02 — Keep opinions scoped and revisable
**Source:** [21st Taste documentation](https://mcp.21st.dev/docs/taste) describes project-specific references, explicit preference notes with reasons, retrieval and user-controlled corrections.

**Proposed procedure:** Save a candidate preference only when the human supplies a usable reason and agrees to storage. Include owner-approved scope, negative examples and a revision date. When retrieving it, show what reasoning is being reused and allow an explicit current instruction to supersede it. Distinguish a one-time choice from a recurring preference.

**Limit:** Public webpage content and unsolicited observations are not a user's preference. A note from one project should not automatically govern another, and private notes should not enter this public repository.

## E03 — Separate suggested labels from actual human responses
**Source:** [Argilla record guide](https://argilla-io.github.io/argilla-python/dev/guides/how_to_guides/record/) and [response reference](https://argilla-io.github.io/argilla-python/dev/reference/argilla_sdk/records/responses/) distinguish record fields, model suggestions, metadata and individual user answers.

**Proposed procedure:** Preserve artifact versions, prompt/brief, independent evaluator responses, provenance, and permitted scope as separate fields. Keep AI suggestions in a distinct namespace, hide them from initial human judgment when possible, and allow ties, dissent, skip and correction. Never merge conflicting responses into a fictitious single person.

**Limit:** Annotation infrastructure improves traceability, not the validity of a question or the representativeness of raters. No hosted integration is required for the Markdown-first pilot.

## E04 — Calibrate a rubric against a real task
**Sources:** [human-taste-skill](https://github.com/Alpha-Mintamir/human-taste-skill), [TASTE paper v3](https://arxiv.org/abs/2605.20731v3), [WritingPreferenceBench](https://github.com/WritingPreferenceBench/Writing-Preference-Bench).

**Proposed procedure:** Use separate dimensions to locate a defect, but let humans choose between comparable outputs and explain their choice. Record the constraint that mattered most and a counterexample. If a rubric score disagrees with the actual verdict, investigate and revise the rubric only after appropriate evaluation; don't erase the human vote.

**Limit:** A numerical score can conceal conflicting goals. No source's score, weights, reviewer set, or model result is assumed to be universal. A proposed method is not a validated human case.

All source-inspired methods are hypotheses. To register a real comparison, use [the case template](../taste-pool/case-template.md) and [evaluation protocol](../docs/evaluation.md).
