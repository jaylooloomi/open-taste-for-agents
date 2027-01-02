#!/usr/bin/env python3
"""Deterministic validator for the Open Taste for Agents kit.

Checks:
1. Canonical TASTE.md and byte-identical mirror SKILL.md files.
2. Unique method IDs and required sections across knowledge/*.md.
3. Local relative Markdown links across the repository.
4. Schema completeness of taste-pool templates and any published records.
5. Optional standalone validation of candidate case or correction files
   (used for negative testing and contributor pre-flight checks).
"""

from __future__ import annotations

import argparse
import json
import re
import sys
from pathlib import Path
from typing import Any


REQUIRED_METHOD_MARKERS = [
    "**Method ID:**",
    "**Domain:**",
    "**Triage status:**",
    "**What authors actually report:**",
    "**Transferable procedure:**",
    "**Applicability:**",
    "**Why it could help:**",
    "**Counterexample / non-applicability:**",
    "**Falsifiable test:**",
    "**Limitations:**",
]

VALID_TRIAGE = {"candidate", "needs-evidence", "accepted-in-context", "rejected"}

REQUIRED_CASE_FIELDS = [
    "schema_version",
    "id",
    "revision",
    "status",
    "domain",
    "tasks",
    "audience",
    "context",
    "constraints",
    "artifacts",
    "evaluations",
    "provenance",
    "publication_consent",
    "license",
]

REQUIRED_CORRECTION_FIELDS = [
    "schema_version",
    "record_type",
    "id",
    "revision",
    "date",
    "domain",
    "scope",
    "confirmation_status",
    "privacy_tier",
    "publication_consent",
    "severity",
    "original_version",
    "revised_version",
    "context",
    "counter_context",
]

VALID_CORRECTION_SCOPES = {
    "one-off-request",
    "personal-preference",
    "project-preference",
    "candidate-domain-principle",
}

VALID_CORRECTION_STATUS = {"provisional", "confirmed", "withdrawn"}
VALID_CASE_STATUS = {"draft", "human-reviewed", "revision-validated", "withdrawn"}


def parse_frontmatter(text: str) -> tuple[dict[str, Any] | None, str]:
    """Minimal dependency-free YAML frontmatter parser for flat + simple nested fields."""
    if not text.startswith("---\n"):
        return None, text
    end = text.find("\n---\n", 4)
    if end == -1:
        return None, text
    raw = text[4:end]
    body = text[end + 5 :]
    data: dict[str, Any] = {}
    current_key: str | None = None
    for raw_line in raw.splitlines():
        line = raw_line.split("#", 1)[0].rstrip()
        if not line.strip():
            continue
        if not raw_line.startswith(" ") and ":" in line:
            k, v = line.split(":", 1)
            k = k.strip()
            v = v.strip()
            current_key = k
            if v == "":
                data[k] = []
            elif v == "[]":
                data[k] = []
            elif v.startswith("[") and v.endswith("]"):
                inner = v[1:-1].strip()
                data[k] = [x.strip().strip('"').strip("'") for x in inner.split(",") if x.strip()]
            else:
                data[k] = v.strip('"').strip("'")
        elif current_key is not None and raw_line.startswith(" "):
            stripped = line.strip()
            if isinstance(data.get(current_key), list):
                data[current_key].append(stripped)
            elif isinstance(data.get(current_key), dict):
                if ":" in stripped:
                    sk, sv = stripped.split(":", 1)
                    data[current_key][sk.strip()] = sv.strip().strip('"').strip("'")
            else:
                data[current_key] = [stripped]
    return data, body


def _split_fields(text: str) -> list[str]:
    """Split on commas outside quotes and brackets. A quote opens a string only at the start of a value."""
    parts, depth, quote, prev, start = [], 0, "", "", 0
    for i, ch in enumerate(text):
        if quote:
            if ch == quote:
                quote = ""
        elif ch in "\"'" and prev in ("", ":", ",", "{", "["):
            quote = ch
        elif ch in "{[":
            depth += 1
        elif ch in "}]":
            depth -= 1
        elif ch == "," and depth == 0:
            parts.append(text[start:i])
            start = i + 1
        if not ch.isspace():
            prev = ch
    parts.append(text[start:])
    return parts


def _fields(text: str, split: bool = True) -> list[tuple[str, str]]:
    text = text.strip()
    if text.startswith("{") and text.endswith("}"):
        text, split = text[1:-1], True
    fields = []
    for part in _split_fields(text) if split else [text]:
        m = re.match(r"""^\s*(["']?)([\w-]+)\1\s*:\s*(.*)$""", part)
        if m:
            fields.append((m.group(2), m.group(3).strip()))
    return fields


def evaluation_entries(text: str) -> list[list[tuple[str, str]]]:
    """The (key, value) fields that belong directly to each record under the front matter's `evaluations:`.

    Nested mappings and block-scalar text are indented further than the record's own fields and are ignored.
    """
    end = text.find("\n---\n", 4)
    if not text.startswith("---\n") or end == -1:
        return []
    lines = [re.sub(r"(^|\s)#.*$", "", line).rstrip() for line in text[4:end].splitlines()]
    starts = [i for i, line in enumerate(lines) if line.startswith("evaluations:")]
    if not starts:
        return []
    inline = lines[starts[-1]].split(":", 1)[1].strip()
    if inline.startswith("[") and inline.endswith("]"):
        return [_fields(item) for item in _split_fields(inline[1:-1]) if item.strip()]
    entries: list[list[tuple[str, str]]] = []
    dash_column = field_column = None
    for line in lines[starts[-1] + 1 :]:
        if not line:
            continue
        stripped = line.lstrip()
        column = len(line) - len(stripped)
        if column == 0 and not stripped.startswith("-"):
            break
        if stripped.startswith("-") and dash_column in (None, column):
            dash_column = column
            rest = stripped[1:].lstrip()
            field_column = column + len(stripped) - len(rest) if rest else None
            entries.append(_fields(rest))
        elif entries:
            if field_column is None:
                field_column = column
            if column == field_column:
                entries[-1].extend(_fields(stripped, split=False))
    return entries


def has_human_evaluation(text: str) -> bool:
    """True only if some record has exactly one reviewer_type of its own and it is `human`."""
    for entry in evaluation_entries(text):
        types = [value.strip("\"'").lower() for key, value in entry if key == "reviewer_type"]
        if types == ["human"]:
            return True
    return False


def check_links(repo_root: Path) -> list[str]:
    errors: list[str] = []
    link_re = re.compile(r"\[[^\]]*\]\(([^)]+)\)")
    skip_dirs = {".git", "node_modules", "__pycache__", ".venv"}
    for md in sorted(repo_root.rglob("*.md")):
        if any(part in skip_dirs for part in md.parts):
            continue
        text = md.read_text(encoding="utf-8")
        # strip fenced code blocks so example links aren't falsely flagged
        cleaned = re.sub(r"```.*?```", "", text, flags=re.DOTALL)
        for match in link_re.finditer(cleaned):
            target = match.group(1).strip()
            if (
                not target
                or target.startswith(("http://", "https://", "mailto:", "#", "file://"))
                or target.startswith("<http")
            ):
                continue
            path_part = target.split("#", 1)[0].strip("<>")
            if not path_part:
                continue
            resolved = (md.parent / path_part).resolve()
            if not resolved.exists():
                rel_md = md.relative_to(repo_root)
                errors.append(f"Broken relative link in {rel_md}: ({target})")
    return errors


def check_skills_and_canonical(repo_root: Path) -> list[str]:
    errors: list[str] = []
    taste_md = repo_root / "TASTE.md"
    if not taste_md.is_file():
        errors.append("Missing canonical TASTE.md")
    s1 = repo_root / ".agents/skills/open-taste/SKILL.md"
    s2 = repo_root / ".claude/skills/open-taste/SKILL.md"
    if not s1.is_file():
        errors.append(f"Missing skill file: {s1.relative_to(repo_root)}")
    if not s2.is_file():
        errors.append(f"Missing skill file: {s2.relative_to(repo_root)}")
    if s1.is_file() and s2.is_file():
        if s1.read_bytes() != s2.read_bytes():
            errors.append("Mirror skill mismatch: .agents/skills/open-taste/SKILL.md != .claude/skills/open-taste/SKILL.md")
    return errors


def check_knowledge_methods(repo_root: Path) -> tuple[list[str], list[str]]:
    errors: list[str] = []
    seen_ids: dict[str, str] = {}
    knowledge_dir = repo_root / "knowledge"
    method_files = [
        knowledge_dir / "game.md",
        knowledge_dir / "visual-design.md",
        knowledge_dir / "writing.md",
        knowledge_dir / "evidence.md",
    ]
    for mf in method_files:
        if not mf.is_file():
            errors.append(f"Missing knowledge file: {mf.relative_to(repo_root)}")
            continue
        text = mf.read_text(encoding="utf-8")
        sections = re.split(r"(?m)^## ", text)
        for sec in sections[1:]:
            heading = sec.splitlines()[0].strip()
            m = re.match(r"^([GDWE]\d{2})\s+[—-]\s+", heading)
            if not m:
                errors.append(f"Invalid method heading in {mf.name}: '## {heading}'")
                continue
            mid = m.group(1)
            if mid in seen_ids:
                errors.append(f"Duplicate method ID {mid} in {mf.name} (already in {seen_ids[mid]})")
            seen_ids[mid] = mf.name
            for marker in REQUIRED_METHOD_MARKERS:
                if marker not in sec:
                    errors.append(f"Method {mid} in {mf.name} missing required field {marker}")
            if "**Source:**" not in sec and "**Sources:**" not in sec:
                errors.append(f"Method {mid} in {mf.name} missing **Source:** or **Sources:**")
            tm = re.search(r"\*\*Triage status:\*\*\s*`([^`]+)`", sec)
            if not tm or tm.group(1) not in VALID_TRIAGE:
                errors.append(f"Method {mid} in {mf.name} has missing/invalid triage status")
    return errors, sorted(seen_ids.keys())


def validate_case_file(path: Path, is_template: bool = False) -> list[str]:
    errors: list[str] = []
    text = path.read_text(encoding="utf-8")
    fm, body = parse_frontmatter(text)
    if fm is None:
        return [f"{path}: missing or malformed YAML frontmatter"]
    for field in REQUIRED_CASE_FIELDS:
        if field not in fm:
            errors.append(f"{path}: missing required field '{field}'")
    if not is_template:
        status = str(fm.get("status", ""))
        if status not in VALID_CASE_STATUS:
            errors.append(f"{path}: invalid status '{status}'")
        if not fm.get("id"):
            errors.append(f"{path}: non-template case requires non-empty 'id'")
        if status in {"human-reviewed", "revision-validated"}:
            if fm.get("publication_consent") != "granted":
                errors.append(f"{path}: published human-reviewed case requires publication_consent: granted")
            if not has_human_evaluation(text):
                errors.append(f"{path}: status '{status}' requires at least one human evaluation (cannot be model-only)")
            if not fm.get("license"):
                errors.append(f"{path}: published case requires explicit 'license'")
    return errors


def validate_correction_file(path: Path, is_template: bool = False) -> list[str]:
    errors: list[str] = []
    text = path.read_text(encoding="utf-8")
    fm, _ = parse_frontmatter(text)
    if fm is None:
        return [f"{path}: missing or malformed YAML frontmatter"]
    for field in REQUIRED_CORRECTION_FIELDS:
        if field not in fm:
            errors.append(f"{path}: missing required field '{field}'")
    if fm.get("scope") not in VALID_CORRECTION_SCOPES:
        errors.append(f"{path}: invalid scope '{fm.get('scope')}'")
    if fm.get("confirmation_status") not in VALID_CORRECTION_STATUS:
        errors.append(f"{path}: invalid confirmation_status '{fm.get('confirmation_status')}'")
    if not is_template:
        if not fm.get("id"):
            errors.append(f"{path}: non-template correction requires non-empty 'id'")
        if fm.get("privacy_tier") == "public-consented" and fm.get("publication_consent") != "granted":
            errors.append(f"{path}: public-consented correction requires publication_consent: granted")
        if fm.get("scope") == "one-off-request" and fm.get("privacy_tier") == "public-consented":
            errors.append(f"{path}: one-off-request must not be promoted into public policy")
    return errors


def check_taste_pool(repo_root: Path) -> list[str]:
    errors: list[str] = []
    pool = repo_root / "taste-pool"
    tpl = pool / "case-template.md"
    if not tpl.is_file():
        errors.append("Missing taste-pool/case-template.md")
    else:
        errors.extend(validate_case_file(tpl, is_template=True))

    ctpl = pool / "correction-template.md"
    if not ctpl.is_file():
        errors.append("Missing taste-pool/correction-template.md")
    else:
        errors.extend(validate_correction_file(ctpl, is_template=True))

    jtpl = pool / "judgment-report-template.md"
    if not jtpl.is_file():
        errors.append("Missing taste-pool/judgment-report-template.md")

    # Validate any actual cases inside domain subfolders
    for sub in ("game", "visual-design", "writing"):
        subdir = pool / sub
        if subdir.is_dir():
            for md in sorted(subdir.glob("*.md")):
                errors.extend(validate_case_file(md, is_template=False))
    return errors


def main() -> int:
    parser = argparse.ArgumentParser(description="Validate Open Taste kit integrity.")
    parser.add_argument("--repo-root", type=Path, default=Path(__file__).resolve().parents[1])
    parser.add_argument("--check-case", type=Path, help="Validate a single candidate case file")
    parser.add_argument("--check-correction", type=Path, help="Validate a single correction entry file")
    parser.add_argument("--json", action="store_true", help="Emit JSON summary")
    args = parser.parse_args()

    if args.check_case:
        errs = validate_case_file(args.check_case, is_template=False)
        res = {"ok": len(errs) == 0, "target": str(args.check_case), "errors": errs}
        print(json.dumps(res, indent=2, ensure_ascii=False) if args.json else ("\n".join(errs) or "OK"))
        return 0 if not errs else 1

    if args.check_correction:
        errs = validate_correction_file(args.check_correction, is_template=False)
        res = {"ok": len(errs) == 0, "target": str(args.check_correction), "errors": errs}
        print(json.dumps(res, indent=2, ensure_ascii=False) if args.json else ("\n".join(errs) or "OK"))
        return 0 if not errs else 1

    root = args.repo_root.resolve()
    skill_errs = check_skills_and_canonical(root)
    method_errs, method_ids = check_knowledge_methods(root)
    link_errs = check_links(root)
    pool_errs = check_taste_pool(root)

    all_errors = skill_errs + method_errs + link_errs + pool_errs
    report = {
        "ok": len(all_errors) == 0,
        "repo_root": str(root),
        "method_ids": method_ids,
        "method_count": len(method_ids),
        "checks": {
            "canonical_and_mirror_skills": len(skill_errs) == 0,
            "knowledge_methods": len(method_errs) == 0,
            "relative_markdown_links": len(link_errs) == 0,
            "taste_pool_templates_and_cases": len(pool_errs) == 0,
        },
        "errors": all_errors,
    }
    if args.json:
        print(json.dumps(report, indent=2, ensure_ascii=False))
    else:
        print(f"Open Taste kit validation: {'PASS' if report['ok'] else 'FAIL'}")
        print(f"Methods verified ({len(method_ids)}): {', '.join(method_ids)}")
        for k, v in report["checks"].items():
            print(f"  - {k}: {'PASS' if v else 'FAIL'}")
        for err in all_errors:
            print(f"  ERROR: {err}")
    return 0 if report["ok"] else 1


if __name__ == "__main__":
    sys.exit(main())
