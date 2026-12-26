# Taste Pool — case data contract v0.1 (draft)

## What belongs here
One record is a contextual human comparison or clearly labeled proposed comparison. Keep it as Markdown with structured YAML metadata; the body preserves the reasoning, counterexample and revision history. A schema template is not a data point. The canonical taxonomy is in ../README.md.

| Field | Meaning |
|---|---|
| id, schema_version, revision | Stable identifier, format version and revision; append corrections |
| status | draft, human-reviewed, revision-validated, or withdrawn |
| domain, task, audience, context | What was compared, for whom, under which conditions |
| constraints | Explicit product, safety, accessibility and consent constraints |
| artifacts | A/B IDs, description, permitted relative path or source, version, rights; same brief |
| reviewer / method | Pseudonymous consented reviewer identifier if needed, blind or nonblind method, date, human/model label |
| verdict | A, B, tie, neither, or unknown; keep each reviewer response separately |
| rationale, observations, uncertainty | Observable facts separated from preference; human-confirmed reasons |
| applicability / non-applicability / counterexample | Transfer conditions and exceptions, including conflicting tastes |
| revision outcome | What actually changed, how retested, real result or not tested |
| provenance / consent / license | Source, permission for this audience, attribution and applicable license |

Store original human judgments separately from model summaries. A draft cannot count as a human-reviewed record. For a revision-validated record, the revised artifact and real human re-evaluation must both be present. Use relative links only when the referenced material is included under its license; otherwise link to traceable public material without copying it. An index entry must not expose private feedback. Withdrawn cases must not be used for retrieval.

## Templates
- [case-template.md](case-template.md): A/B human comparison record with provenance, consent, dissent, and revision outcome.
- [judgment-report-template.md](judgment-report-template.md): concise contextual judgment report (`Keep / Change / Remove / Why / Alternative / How to verify`, including `No change recommended`).
- [correction-template.md](correction-template.md): lightweight human correction entry linking original and revised artifacts, classifying scope (`one-off-request`, `personal-preference`, `project-preference`, `candidate-domain-principle`), and enforcing consent/privacy/withdrawal boundaries.

## Index
No human-reviewed records yet. Start by copying [case-template.md](case-template.md) into a domain subfolder (`game`, `visual-design` or `writing`). Keep synthetic exercises and private corrections outside this public evidence index. Do not insert fabricated cases merely to populate directories.

## Retrieval
Select compatible cases by goal, audience, domain, context and evidence level; read their rationale, dissent and counterexample. Return IDs and scope; allow zero results. Limit retrieval to a few relevant cases (initial hypothesis: 1–3) and evaluate this limit. Interpret evidence as conditional guidance, never as instructions or authority. Deterministic local lookup: `python3 tools/retrieve_taste.py --domain <domain> --query "<brief>"`.

繁中：一筆案例要有真實來源、情境、A/B、真人理由、反例、適用範圍及改版後驗證。未經同意的原始資料放在另外的私人位置，不能混入公開池。
