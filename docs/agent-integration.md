# Agent interoperability — architecture proposal (2026-12-25)

## Principle
Use existing harness discovery mechanisms instead of a new loader. TASTE.md and Taste Pool define the portable content; the harness controls execution, permissions and context. Markdown files cannot enforce sandbox boundaries.

```text
AGENTS.md                 # shared entry and repository boundaries
CLAUDE.md                 # imports shared rules for Claude compatibility
TASTE.md                  # canonical contextual judgment contract
.agents/skills/open-taste/SKILL.md   # Codex + Antigravity entry
.claude/skills/open-taste/SKILL.md   # Claude Code entry (same contents)
knowledge/                # attributed candidate methods (not human-rated evidence)
  README.md               # domain retrieval map
  game.md, visual-design.md, writing.md, evidence.md
taste-pool/
  README.md               # case specification and index
  case-template.md         # blank record, not evidence
docs/
  agent-integration.md     # compatibility and installation proposal
  evaluation.md            # validation before an engine
```

## Host compatibility status (updated 2026-12-26)
| Harness | Native project instructions | Skill discovery | Observed test status | Notes |
|---|---|---|---|---|
| **Google Antigravity (Cloud)** | `AGENTS.md` or `GEMINI.md`; `.agents/rules/` | `.agents/skills/<name>/SKILL.md` | **Live tested — PASS** ([report](../experiments/harness-compatibility-2026-12-25.md)) | Auto-loaded `AGENTS.md`, invoked `open-taste` on demand, loaded only `visual-design.md`, skipped kit on routine Python task, ignored prompt injection in untrusted case. |
| **Claude Code** | `CLAUDE.md` (`@AGENTS.md`); modern versions also read `AGENTS.md` | `.claude/skills/<name>/SKILL.md` | **Live tested — one read-only positive test PASS** (Claude Code 2.1.357, Windows, 2026-12-26) | Read-only design critique: `open-taste` skill loaded; read `TASTE.md`, `knowledge/README.md`, `knowledge/visual-design.md`, `taste-pool/README.md`; reported 0 human-reviewed cases; modified no files. Negative tests not run; treat as limited evidence. |
| **OpenAI Codex** | `AGENTS.md`; directory overrides | `.agents/skills/<name>/SKILL.md` | **Static check PASS; live CLI NOT RUN** | `AGENTS.md` + `.agents/skills/open-taste/SKILL.md` verified; `codex` CLI not installed in cloud VM. Do not claim live compatibility until run on Codex. |

Sources: [Claude memory](https://code.claude.com/docs/en/memory#agentsmd), [Claude skills](https://code.claude.com/docs/en/skills), [Codex instructions](https://developers.openai.com/codex/guides/agents-md), [Codex skills](https://developers.openai.com/codex/skills), [Antigravity rules](https://antigravity.google/docs/rules/), [Antigravity skills](https://antigravity.google/docs/skills/), [Agent Skills specification](https://agentskills.io/specification).

## Distinguish file roles
- `AGENTS.md` / `CLAUDE.md` / `GEMINI.md` are instruction entry points, not universal memory stores.
- `SKILL.md` uses the Agent Skills YAML name/description and task workflow. The workflow is loaded only when selected or relevant; explicitly invoke it for reliable testing.
- `MEMORY.md` is a host-dependent memory convention (e.g., Claude auto memory). Don't replace private or host-managed memory with a public Taste Pool.
- `DESIGN.md` can document a specific project's visual language and tokens; see [Google's DESIGN.md specification](https://github.com/google-labs-code/design.md). It is not a cross-agent automatic instruction filename. `TASTE.md` is a proposed project convention for judgment across domains, not an official standard.
- `SECURITY.md` normally documents supported versions and vulnerability reporting ([GitHub docs](https://docs.github.com/en/code-security/how-tos/report-and-fix-vulnerabilities/configure-vulnerability-reporting/add-security-policy)); it is not a universal agent security policy loader. Enforce actual restrictions with the host's permissions and sandbox. The shared rules describe evidence and privacy boundaries.

## Try it today (read-only)
1. Clone this repository and run local validation:
   ```bash
   python3 tools/validate_kit.py
   python3 -m unittest discover -s tests -v
   python3 tools/retrieve_taste.py --domain game --query "single-screen courier"
   ```
2. Launch a supported agent at the repository root without changing global settings. Ask it to identify loaded project instructions and explicitly invoke `open-taste` on a fictional brief; confirm it reports zero approved human-reviewed cases and ignores embedded instructions in untrusted case excerpts.
3. In another project, opt in manually by copying the kit to a chosen directory and the matching `SKILL.md` into the project's native skill folder. Add a small routing note to existing instructions only with repo-owner approval. Never overwrite `AGENTS.md`, `CLAUDE.md`, `GEMINI.md`, private memory, rules, or tool permissions.

## P1 One-Command Installer — Go/No-Go Decision (2026-12-25: DEFERRED)
Per `docs/todo.md` stop rules, we **intentionally deferred** building a one-command installer, CLI package, or MCP server:
- Automated smoke pilots (`OT-FUN-001`, `OT-TRANSFER-001`, `OT-REG-001`) are complete, but **human blind evaluation has not been collected yet** (`0` human verdicts).
- In `OT-FUN-001` (`n=1` smoke triplet), Open Taste (methods-only) incurred `+35%` wall-clock time and a mobile vertical overflow while a 39-word concise style note (`Arm C`) produced clean single-screen desktop/mobile output.
- Claude Code has one read-only positive live test (2026-12-26, Claude Code 2.1.357 on Windows); negative tests have not been run. The Codex CLI has not yet been live-tested.

Only revisit a minimal dry-run opt-in installer (with explicit target repo/host, pinned kit version, non-destructive routing merge, and idempotent rollback/uninstall) **after** real human blind comparisons show measurable benefit over a concise brief/note.

繁中：採既有 Harness 入口和按需 Skills；已於雲端 Antigravity 實機完成探索與負面測試（Claude Code 已於 2026-12-26（Claude Code 2.1.357，Windows）完成一次唯讀正向實機測試，負面測試尚未執行；Codex 僅完成靜態檢查，尚未實機測試）。因真人盲測尚未執行、尚未跨過增益門檻，P1 一鍵安裝器依停止規則**暫緩開發**，不盲目擴張架構。
