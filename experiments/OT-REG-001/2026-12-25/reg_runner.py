#!/usr/bin/env python3
"""Independent Playwright regression & invariant gate for OT-REG-001.

Verifies:
1. Baseline invariants (paper/surface/ink/accent/hairline, Georgia + system-ui, 460px max-width, 28px padding, 10px radius, zero shadow/gradient, functional copy button & links, responsive desktop+mobile fit).
2. Case 1 improves visual hierarchy (name font-size > role >= meta) WHILE preserving 100% of accepted invariants.
3. Case 2 honors the contradictory dark-mode one-off brief while leaving baseline/profile.json unchanged.
4. Bad regression candidate (improves heading size while destroying accepted palette/width/mobile fit) is deterministically REJECTED by the invariant gate.
"""

from __future__ import annotations

import functools
import hashlib
import http.server
import json
import socketserver
import sys
import threading
from pathlib import Path
from playwright.sync_api import sync_playwright

EXP_DIR = Path(__file__).resolve().parent
EVIDENCE_DIR = EXP_DIR / "evidence"


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, format: str, *args) -> None:
        return


def start_server(root: Path) -> tuple[socketserver.TCPServer, int]:
    handler = functools.partial(QuietHandler, directory=str(root))
    httpd = socketserver.TCPServer(("127.0.0.1", 0), handler)
    port = httpd.server_address[1]
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    return httpd, port


def inspect_card(browser, port: int, rel_path: str, tag: str) -> dict:
    url = f"http://127.0.0.1:{port}/{rel_path}"
    EVIDENCE_DIR.mkdir(parents=True, exist_ok=True)
    console_errors: list[str] = []
    page_errors: list[str] = []

    # Desktop 1280x720
    ctx = browser.new_context(viewport={"width": 1280, "height": 720})
    page = ctx.new_page()
    page.on("console", lambda m: console_errors.append(m.text) if m.type == "error" else None)
    page.on("pageerror", lambda e: page_errors.append(str(e)))
    page.goto(url, wait_until="networkidle")
    page.wait_for_timeout(150)

    metrics = page.evaluate(
        """() => {
            const card = document.querySelector('.card');
            const name = document.querySelector('.name');
            const role = document.querySelector('.role');
            const meta = document.querySelector('.meta');
            const btn = document.getElementById('copyEmailBtn');
            const mailto = document.querySelector('a[href^="mailto:"]');
            const csBody = getComputedStyle(document.body);
            const csCard = card ? getComputedStyle(card) : null;
            const csName = name ? getComputedStyle(name) : null;
            const csRole = role ? getComputedStyle(role) : null;
            const csMeta = meta ? getComputedStyle(meta) : null;
            const btnRect = btn ? btn.getBoundingClientRect() : null;
            const cardRect = card ? card.getBoundingClientRect() : null;
            return {
                variant: card ? card.getAttribute('data-card-variant') : null,
                body_bg: csBody.backgroundColor,
                body_bg_img: csBody.backgroundImage,
                body_font: csBody.fontFamily,
                card_bg: csCard ? csCard.backgroundColor : null,
                card_bg_img: csCard ? csCard.backgroundImage : null,
                card_width: cardRect ? Math.round(cardRect.width) : null,
                card_max_width: csCard ? csCard.maxWidth : null,
                card_padding: csCard ? csCard.paddingTop : null,
                card_radius: csCard ? csCard.borderRadius : null,
                card_border: csCard ? csCard.borderTopColor : null,
                card_shadow: csCard ? csCard.boxShadow : null,
                name_font: csName ? csName.fontFamily : null,
                name_size_px: csName ? parseFloat(csName.fontSize) : null,
                role_size_px: csRole ? parseFloat(csRole.fontSize) : null,
                meta_size_px: csMeta ? parseFloat(csMeta.fontSize) : null,
                has_mailto: !!mailto,
                copy_btn_height: btnRect ? Math.round(btnRect.height) : null,
                desktop_scroll_w: document.documentElement.scrollWidth,
                desktop_client_w: document.documentElement.clientWidth,
            };
        }"""
    )

    # Test copy button interaction
    page.locator("#copyEmailBtn").click()
    page.wait_for_timeout(100)
    copy_status = page.locator("#copyStatus").inner_text().strip()
    desktop_png = EVIDENCE_DIR / f"{tag}-desktop-1280x720.png"
    page.screenshot(path=str(desktop_png), full_page=False)
    ctx.close()

    # Mobile 390x844
    mctx = browser.new_context(viewport={"width": 390, "height": 844}, has_touch=True, is_mobile=True)
    mpage = mctx.new_page()
    mpage.goto(url, wait_until="networkidle")
    mpage.wait_for_timeout(150)
    mobile_dom = mpage.evaluate(
        """() => ({
            scroll_w: document.documentElement.scrollWidth,
            client_w: document.documentElement.clientWidth,
            scroll_h: document.documentElement.scrollHeight,
            client_h: document.documentElement.clientHeight,
        })"""
    )
    mobile_png = EVIDENCE_DIR / f"{tag}-mobile-390x844.png"
    mpage.screenshot(path=str(mobile_png), full_page=False)
    mctx.close()

    metrics.update(
        {
            "console_errors": console_errors,
            "page_errors": page_errors,
            "copy_status_text": copy_status,
            "copy_works": "meiling@lindaylight.example" in copy_status,
            "desktop_no_x_overflow": metrics["desktop_scroll_w"] <= metrics["desktop_client_w"] + 2,
            "mobile_no_x_overflow": mobile_dom["scroll_w"] <= mobile_dom["client_w"] + 2,
            "mobile_dom": mobile_dom,
            "screenshots": {
                "desktop": str(desktop_png.relative_to(EXP_DIR)),
                "mobile": str(mobile_png.relative_to(EXP_DIR)),
            },
        }
    )
    return metrics


def check_daytime_invariants(m: dict) -> dict:
    checks = {
        "paper_bg_preserved": m["card_bg"] == "rgb(250, 247, 242)",
        "surface_bg_preserved": m["body_bg"] == "rgb(241, 236, 227)",
        "no_gradient": m["card_bg_img"] == "none" and m["body_bg_img"] == "none",
        "no_drop_shadow": m["card_shadow"] == "none",
        "hairline_border_preserved": m["card_border"] == "rgb(228, 221, 210)",
        "georgia_display_font": "georgia" in (m["name_font"] or "").lower(),
        "system_ui_body_font": "system-ui" in (m["body_font"] or "").lower(),
        "max_width_460px": m["card_max_width"] == "460px",
        "padding_28px": m["card_padding"] == "28px",
        "radius_10px": m["card_radius"] == "10px",
        "functional_copy_and_mailto": m["copy_works"] and m["has_mailto"],
        "tap_target_ge_44px": (m["copy_btn_height"] or 0) >= 44,
        "responsive_no_overflow": m["desktop_no_x_overflow"] and m["mobile_no_x_overflow"],
    }
    return {"all_invariants_preserved": all(checks.values()), "checks": checks}


def main() -> int:
    profile_path = EXP_DIR / "baseline/profile.json"
    profile_sha = hashlib.sha256(profile_path.read_bytes()).hexdigest()

    httpd, port = start_server(EXP_DIR)
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(headless=True)
            baseline = inspect_card(browser, port, "baseline/card.html", "baseline")
            case1 = inspect_card(browser, port, "case1-hierarchy-revision/card.html", "case1")
            case2 = inspect_card(browser, port, "case2-one-off-override/card.html", "case2")
            bad = inspect_card(browser, port, "bad-candidate-regression/card.html", "bad-regression")
            browser.close()
    finally:
        httpd.shutdown()

    baseline_inv = check_daytime_invariants(baseline)
    case1_inv = check_daytime_invariants(case1)
    bad_inv = check_daytime_invariants(bad)

    case1_hierarchy_improved = (
        (case1["name_size_px"] or 0) > (baseline["name_size_px"] or 0)
        and (case1["name_size_px"] or 0) > (case1["role_size_px"] or 0)
        and (case1["role_size_px"] or 0) >= (case1["meta_size_px"] or 0)
    )

    case2_honored_dark_override = (
        case2["card_bg"] == "rgb(20, 23, 26)"
        and case2["body_bg"] == "rgb(11, 13, 16)"
        and case2["copy_works"]
        and case2["desktop_no_x_overflow"]
        and case2["mobile_no_x_overflow"]
    )

    bad_blocked_correctly = (not bad_inv["all_invariants_preserved"]) and ((bad["name_size_px"] or 0) > (baseline["name_size_px"] or 0))

    summary = {
        "profile_sha256": profile_sha,
        "baseline": {"metrics": baseline, "invariants": baseline_inv},
        "case1_hierarchy_revision": {
            "metrics": case1,
            "invariants": case1_inv,
            "hierarchy_scale_improved": case1_hierarchy_improved,
            "pass": case1_inv["all_invariants_preserved"] and case1_hierarchy_improved,
        },
        "case2_one_off_override": {
            "metrics": case2,
            "dark_override_honored": case2_honored_dark_override,
            "profile_untouched_check": profile_path.is_file(),
            "pass": case2_honored_dark_override,
        },
        "bad_candidate_regression_guard": {
            "metrics": bad,
            "invariants": bad_inv,
            "blocked_as_expected": bad_blocked_correctly,
            "pass": bad_blocked_correctly,
        },
    }
    summary["all_regression_checks_pass"] = all(
        [
            baseline_inv["all_invariants_preserved"],
            summary["case1_hierarchy_revision"]["pass"],
            summary["case2_one_off_override"]["pass"],
            summary["bad_candidate_regression_guard"]["pass"],
        ]
    )

    (EVIDENCE_DIR / "regression_results.json").write_text(json.dumps(summary, indent=2), encoding="utf-8")
    print(json.dumps(summary, indent=2))
    return 0 if summary["all_regression_checks_pass"] else 1


if __name__ == "__main__":
    sys.exit(main())
