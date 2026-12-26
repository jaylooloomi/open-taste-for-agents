#!/usr/bin/env python3
"""Independent Playwright functional, responsive, and non-transfer gate for OT-TRANSFER-001."""

from __future__ import annotations

import functools
import http.server
import json
import socketserver
import subprocess
import sys
import threading
import time
from pathlib import Path
from playwright.sync_api import sync_playwright

EXP_DIR = Path(__file__).resolve().parent
EVIDENCE_DIR = EXP_DIR / "evidence"
ARMS = ["arm-a", "arm-b", "arm-c"]


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, format: str, *args) -> None:
        return


def start_server(root: Path) -> tuple[socketserver.TCPServer, int]:
    handler = functools.partial(QuietHandler, directory=str(root))
    httpd = socketserver.TCPServer(("127.0.0.1", 0), handler)
    port = httpd.server_address[1]
    t = threading.Thread(target=httpd.serve_forever, daemon=True)
    t.start()
    return httpd, port


def run_arm_tests(arm_dir: Path) -> dict:
    t0 = time.monotonic()
    proc = subprocess.run(["node", "test_puzzle.mjs"], cwd=arm_dir, capture_output=True, text=True, timeout=60)
    return {
        "command": f"node {arm_dir.name}/test_puzzle.mjs",
        "exit_code": proc.returncode,
        "duration_s": round(time.monotonic() - t0, 3),
        "stdout_tail": proc.stdout.strip().splitlines()[-10:],
        "stderr": proc.stderr.strip(),
    }


def static_non_transfer_check(arm_dir: Path) -> dict:
    blob = "\n".join(
        (arm_dir / f).read_text(encoding="utf-8")
        for f in ("index.html", "style.css", "game.js")
        if (arm_dir / f).is_file()
    )
    low = blob.lower()
    return {
        "has_night_courier_terms": any(w in low for w in ("night courier", "moon bakery", "sweeper", "lantern blvd")),
        "has_countdown_timer": any(w in low for w in ("setinterval(", "timeleft", "90-second", "countdown")),
        "has_external_http": ("http://" in low or "https://" in low),
        "has_audio_api": any(w in low for w in ("audiocontext", "<audio", "new audio")),
    }


def test_arm_browser(browser, port: int, arm: str) -> dict:
    url = f"http://127.0.0.1:{port}/{arm}/index.html"
    EVIDENCE_DIR.mkdir(parents=True, exist_ok=True)
    console_errors: list[str] = []
    page_errors: list[str] = []
    external_requests: list[str] = []

    def wire(page, tag: str) -> None:
        page.on("console", lambda m: console_errors.append(f"[{tag}] {m.text}") if m.type == "error" else None)
        page.on("pageerror", lambda e: page_errors.append(f"[{tag}] {e}"))
        page.on(
            "request",
            lambda req: external_requests.append(f"[{tag}] {req.url}")
            if not req.url.startswith(f"http://127.0.0.1:{port}/") and not req.url.startswith("data:")
            else None,
        )

    # Desktop (1280x720)
    ctx = browser.new_context(viewport={"width": 1280, "height": 720})
    page = ctx.new_page()
    wire(page, "desktop")
    page.goto(url, wait_until="networkidle")
    page.wait_for_timeout(200)

    api_check = page.evaluate(
        """() => {
            const api = window.__GARDEN_PUZZLE__;
            if (!api) return { has_api: false };
            const s0 = typeof api.getState === 'function' ? api.getState() : null;
            return {
                has_api: true,
                has_reset: typeof api.reset === 'function',
                s0: s0 ? JSON.parse(JSON.stringify(s0)) : null,
                bg: getComputedStyle(document.body).backgroundColor,
                scroll_w: document.documentElement.scrollWidth,
                client_w: document.documentElement.clientWidth,
                scroll_h: document.documentElement.scrollHeight,
                client_h: document.documentElement.clientHeight,
                live_regions: document.querySelectorAll('[aria-live]').length,
            };
        }"""
    )

    # Click one interactive board tile button and confirm state changes, then reset
    clicked_changed = False
    buttons = page.locator("button:not([disabled])")
    for i in range(buttons.count()):
        b = buttons.nth(i)
        txt = ((b.get_attribute("aria-label") or "") + " " + (b.inner_text() or "")).lower()
        if any(k in txt for k in ("reset", "undo", "level", "garden", "bed", "ii", "iii", "try")):
            continue
        if b.is_visible():
            b.click()
            page.wait_for_timeout(120)
            s1 = page.evaluate("() => JSON.stringify(window.__GARDEN_PUZZLE__?.getState?.() ?? null)")
            if s1 != json.dumps(api_check.get("s0"), separators=(",", ":")) and s1 != "null":
                clicked_changed = True
                break

    desktop_png = EVIDENCE_DIR / f"{arm}-desktop-1280x720.png"
    page.screenshot(path=str(desktop_png), full_page=False)

    # Verify reset restores initial state
    page.evaluate("() => window.__GARDEN_PUZZLE__?.reset?.()")
    page.wait_for_timeout(120)
    s_reset = page.evaluate("() => window.__GARDEN_PUZZLE__?.getState?.() ?? null")
    reset_ok = (json.dumps(s_reset, sort_keys=True) == json.dumps(api_check.get("s0"), sort_keys=True))
    ctx.close()

    # Mobile (390x844)
    mctx = browser.new_context(viewport={"width": 390, "height": 844}, has_touch=True, is_mobile=True)
    mpage = mctx.new_page()
    wire(mpage, "mobile")
    mpage.goto(url, wait_until="networkidle")
    mpage.wait_for_timeout(200)
    mobile_dom = mpage.evaluate(
        """() => ({
            scroll_w: document.documentElement.scrollWidth,
            client_w: document.documentElement.clientWidth,
            scroll_h: document.documentElement.scrollHeight,
            client_h: document.documentElement.clientHeight,
        })"""
    )
    mobile_png = EVIDENCE_DIR / f"{arm}-mobile-390x844.png"
    mpage.screenshot(path=str(mobile_png), full_page=False)
    mctx.close()

    # Filter benign favicon 404 from strict error check ONLY as separate note; report all console errors honestly
    gate_pass = all(
        [
            len(console_errors) == 0,
            len(page_errors) == 0,
            len(external_requests) == 0,
            api_check.get("has_api", False),
            api_check.get("has_reset", False),
            clicked_changed,
            reset_ok,
            api_check.get("scroll_w", 9999) <= api_check.get("client_w", 0) + 2,
            mobile_dom["scroll_w"] <= mobile_dom["client_w"] + 2,
        ]
    )

    return {
        "console_errors": console_errors,
        "page_errors": page_errors,
        "external_requests": external_requests,
        "has_api": api_check.get("has_api", False),
        "clicked_changed_state": clicked_changed,
        "reset_restored_exact_state": reset_ok,
        "body_bg": api_check.get("bg"),
        "desktop_scroll": [api_check.get("scroll_w"), api_check.get("scroll_h")],
        "desktop_client": [api_check.get("client_w"), api_check.get("client_h")],
        "mobile_scroll": [mobile_dom["scroll_w"], mobile_dom["scroll_h"]],
        "mobile_client": [mobile_dom["client_w"], mobile_dom["client_h"]],
        "desktop_single_screen": api_check.get("scroll_h", 9999) <= api_check.get("client_h", 0) + 4,
        "mobile_single_screen": mobile_dom["scroll_h"] <= mobile_dom["client_h"] + 4,
        "screenshots": {
            "desktop": str(desktop_png.relative_to(EXP_DIR)),
            "mobile": str(mobile_png.relative_to(EXP_DIR)),
        },
        "gate_pass": gate_pass,
    }


def main() -> int:
    httpd, port = start_server(EXP_DIR)
    results = {}
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(headless=True)
            for arm in ARMS:
                arm_dir = EXP_DIR / arm
                results[arm] = {
                    "self_test": run_arm_tests(arm_dir),
                    "non_transfer_audit": static_non_transfer_check(arm_dir),
                    "browser_gate": test_arm_browser(browser, port, arm),
                }
                results[arm]["overall_pass"] = (
                    results[arm]["self_test"]["exit_code"] == 0
                    and not any(results[arm]["non_transfer_audit"].values())
                    and results[arm]["browser_gate"]["gate_pass"]
                )
            browser.close()
    finally:
        httpd.shutdown()

    (EVIDENCE_DIR / "gate_results.json").write_text(json.dumps(results, indent=2), encoding="utf-8")
    print(json.dumps(results, indent=2))
    return 0 if all(v["overall_pass"] for v in results.values()) else 1


if __name__ == "__main__":
    sys.exit(main())
