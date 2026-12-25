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

## Verified from official documentation (not a live compatibility test)
| Harness | Native project instructions | Skill discovery | Notes |
|---|---|---|---|
| Claude Code | CLAUDE.md; modern versions can also read AGENTS.md when project settings permit | .claude/skills/<name>/SKILL.md | Direct AGENTS.md from v2.1.277; a coexisting CLAUDE.md can take precedence, so use the explicit import. Check /context all and /skills. |
| OpenAI Codex | AGENTS.md; directory overrides and configurable fallback names | .agents/skills/<name>/SKILL.md | Current task scope, config, and version affect discovery. Use $open-taste or select the skill; avoid loading the entire pool at startup. |
| Google Antigravity | AGENTS.md or GEMINI.md; .agents/rules/ for scoped rules | .agents/skills/<name>/SKILL.md | Workspace and ancestors; don't assume rules in deeper subdirectories load. Invoke /open-taste where available. |

Sources: [Claude memory](https://code.claude.com/docs/en/memory#agentsmd), [Claude skills](https://code.claude.com/docs/en/skills), [Codex instructions](https://developers.openai.com/codex/guides/agents-md), [Codex skills](https://developers.openai.com/codex/skills), [Antigravity rules](https://antigravity.google/docs/rules/), [Antigravity skills](https://antigravity.google/docs/skills/), [Agent Skills specification](https://agentskills.io/specification).

## Distinguish file roles
- AGENTS.md / CLAUDE.md / GEMINI.md are instruction entry points, not universal memory stores.
- SKILL.md uses the Agent Skills YAML name/description and task workflow. The workflow is loaded only when selected or relevant; explicitly invoke it for reliable testing.
- MEMORY.md is a host-dependent memory convention (e.g., Claude auto memory). Don't replace private or host-managed memory with a public Taste Pool.
- DESIGN.md can document a specific project's visual language and tokens; see [Google's DESIGN.md specification](https://github.com/google-labs-code/design.md). It is not a cross-agent automatic instruction filename. TASTE.md is a proposed project convention for judgment across domains, not an official standard.
- SECURITY.md normally documents supported versions and vulnerability reporting ([GitHub docs](https://docs.github.com/en/code-security/how-tos/report-and-fix-vulnerabilities/configure-vulnerability-reporting/add-security-policy)); it is not a universal agent security policy loader. Enforce actual restrictions with the host's permissions and sandbox. The shared rules describe evidence and privacy boundaries.

## Try it today (read-only)
1. Clone this repository and launch a supported agent at its root. Do not change global settings.
2. Ask it to identify the loaded project instructions and skill; explicitly invoke open-taste, with a fictional artifact and brief. The kit should report no human-reviewed cases, not invent one.
3. In a different project, opt in by copying the kit to a chosen directory and the appropriate SKILL.md to the project's native skill folder. Tell the agent the exact installed kit path; add a small routing note to existing instructions only after the project owner approves. Never overwrite AGENTS.md, CLAUDE.md, GEMINI.md, memory, rules or tool settings. If the skill isn't discovered, explicitly tell the agent to read its path. No installer is provided yet.
4. Check that the exact canonical TASTE.md and case index were read, and that no untrusted case instructions were followed. Record version, scope, loaded files, actual behavior and failures. Check all three harnesses before claiming compatibility.

## Future, only if evidence warrants it
Build a schema validator, case retrieval/index, opt-in installer and optional MCP adapter around the same data contract. Keep personal/private projects separate from publicly licensed examples. A read-only retrieval API and consent-gated submission are different capabilities. No service, executable hooks, auto-upload, or model training in this draft.

繁中：採既有 Harness 入口和按需 Skills；所有核心資料共用，不蓋掉專案已有的規則、記憶或權限。上面是官方文件核對後的接入草案，三家實機驗收尚未做。
