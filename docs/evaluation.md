# Evaluation protocol — proposed, not yet run

Before building a retrieval engine, compare a baseline agent with the same agent plus useful taste evidence. A pretty demo or model score is not proof of human preference.

## Initial domains
Games, visual design, writing. Select a narrow task per experiment and original or licensed artifacts. Keep development examples separated from held-out evaluation prompts and artifacts.

## Comparison
- A (`control-no-kit`): identical brief, target constraints and budget; no taste kit.
- B (`kit-with-taste`): same brief plus the kit. If no human-reviewed case exists, identify this as a methods-only run; when a relevant authorized case exists, record its ID and distinguish case-assisted runs from methods-only runs.
- C (`control-short-note`, optional): same brief plus a concise generic style/judgment note, frozen before generation; no kit.
- Use these stable semantic arm IDs in experiment manifests, independently of randomized participant-facing labels. Map evaluations back to artifact IDs, not presentation order. This mapping matches [docs/todo.md](todo.md).
- Randomize presentation and hide method labels. Preserve equivalent time, model version, settings and revision scope. Do not use an unrelated brief as control.
- Ask consenting real humans for A/B/tie/neither and their reasons, ideally through blind comparison. Model reviews may propose alternatives but do not replace independent people.
- Record preference counts and ties, reviewer disagreement, rationale specificity, false generalization, accessibility/correctness regressions, and cost/time. Report actual denominators and uncertainty, not invented scores.
- Test countercontexts (e.g., a contact card for quick scanning versus an expressive showcase). A successful principle in one brief can fail in the other.
- For games, observe real play and whether players voluntarily want to replay; do not infer fun from CI. For visual design, inspect actual output at intended dimensions, not just CSS. For writing, compare complete text in context.

## Stop rules
If retrieved cases cannot outperform a concise note at similar budget, improve evidence or question the need for retrieval; do not build a complex engine by default. If safety, consent, accessibility or functional acceptance fails, fix that first. Record negative or null results, not just wins. Don't claim broad gains based on a single person or tiny pilot.

## Harness acceptance (separate from taste improvement)
For Claude Code, Codex and Antigravity in a fresh synthetic repo/session, record version and mode, discovered project instructions, selected skill, canonical file and case ID readbacks, no evidence fallback, and a malicious-looking case treated as data. Check a routine coding task does not unnecessarily invoke the kit. Confirm no writes, network downloads or permissions changes are initiated without authorization. A runtime test is pending for all three hosts.

繁中：把簡短風格說明當強基線，盲測同一題的結果；真人偏好與功能驗收分開、保留反例與負結果。先驗證案例的增益，再開發引擎。
