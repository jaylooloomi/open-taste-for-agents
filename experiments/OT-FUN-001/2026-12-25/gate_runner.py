#!/usr/bin/env python3
"""Independent functional, accessibility, and viewport gate for OT-FUN-001 (Arms A, B, C).

Serves the experiment directory over 127.0.0.1 and checks each arm identically with
Playwright Chromium at Desktop (1280x720) and Mobile (390x844) viewports.
"""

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


def run_arm_self_tests(arm_dir: Path) -> dict:
    t0 = time.monotonic()
    proc = subprocess.run(
        ["node", "test_game.mjs"],
        cwd=arm_dir,
        capture_output=True,
        text=True,
        timeout=60,
    )
    return {
        "command": f"node {arm_dir.name}/test_game.mjs",
        "exit_code": proc.returncode,
        "duration_s": round(time.monotonic() - t0, 3),
        "stdout_tail": proc.stdout.strip().splitlines()[-12:],
        "stderr": proc.stderr.strip(),
    }


def extract_pos_and_time(page) -> dict:
    return page.evaluate(
        """() => {
            const api = window.__NIGHT_COURIER__;
            if (!api) return { has_api: false };
            let st = null;
            if (typeof api.getState === 'function') st = api.getState();
            else if (api.state !== undefined) st = api.state;
            else if (typeof api.snapshot === 'function') st = api.snapshot();
            return {
                has_api: true,
                has_reset: typeof api.reset === 'function',
                raw: st ? JSON.parse(JSON.stringify(st)) : null,
            };
        }"""
    )


def find_player_xy(raw: dict | None) -> tuple[float | None, float | None]:
    if not isinstance(raw, dict):
        return None, None
    p = raw.get("player") or raw.get("courier")
    if isinstance(p, dict):
        x = p.get("x") if p.get("x") is not None else p.get("col")
        y = p.get("y") if p.get("y") is not None else p.get("row")
        return (float(x) if x is not None else None, float(y) if y is not None else None)
    return None, None


def find_time_left(raw: dict | None) -> float | None:
    if not isinstance(raw, dict):
        return None
    for k in ("timeLeft", "timeRemaining", "remainingTime", "timer", "time"):
        v = raw.get(k)
        if isinstance(v, (int, float)):
            return float(v)
    return None


def test_arm_in_browser(browser, port: int, arm: str) -> dict:
    url = f"http://127.0.0.1:{port}/{arm}/index.html"
    EVIDENCE_DIR.mkdir(parents=True, exist_ok=True)
    res: dict = {"arm": arm, "url": url}

    # Desktop check (1280x720)
    ctx = browser.new_context(viewport={"width": 1280, "height": 720})
    page = ctx.new_page()
    console_errors: list[str] = []
    page_errors: list[str] = []
    external_requests: list[str] = []

    page.on("console", lambda m: console_errors.append(m.text) if m.type == "error" else None)
    page.on("pageerror", lambda e: page_errors.append(str(e)))
    page.on(
        "request",
        lambda req: external_requests.append(req.url)
        if not req.url.startswith(f"http://127.0.0.1:{port}/") and not req.url.startswith("data:")
        else None,
    )

    page.goto(url, wait_until="networkidle")
    page.wait_for_timeout(300)

    # Reset with deterministic seed 42 if supported
    page.evaluate("() => { if (window.__NIGHT_COURIER__ && window.__NIGHT_COURIER__.reset) window.__NIGHT_COURIER__.reset(42); }")
    page.wait_for_timeout(150)

    snap0 = extract_pos_and_time(page)
    p0 = find_player_xy(snap0.get("raw"))
    t0 = find_time_left(snap0.get("raw"))

    # Desktop overflow & accessibility checks
    dom_info = page.evaluate(
        """() => {
            const canvas = document.querySelector('canvas');
            const buttons = Array.from(document.querySelectorAll('button'));
            const dirButtons = buttons.filter(b => {
                const txt = ((b.getAttribute('aria-label') || '') + ' ' + (b.textContent || '') + ' ' + (b.dataset.dir || '')).toLowerCase();
                return /(up|down|left|right|north|south|east|west|▲|▼|◀|▶|↑|↓|←|→)/.test(txt);
            });
            const restartBtn = buttons.find(b => /restart|reset|again|重來|重新/.test(((b.getAttribute('aria-label') || '') + ' ' + (b.textContent || '')).toLowerCase()));
            const liveRegions = document.querySelectorAll('[aria-live]').length;
            const canvasRect = canvas ? canvas.getBoundingClientRect() : null;
            return {
                has_canvas: !!canvas,
                canvas_w: canvasRect ? Math.round(canvasRect.width) : 0,
                canvas_h: canvasRect ? Math.round(canvasRect.height) : 0,
                scroll_w: document.documentElement.scrollWidth,
                client_w: document.documentElement.clientWidth,
                scroll_h: document.documentElement.scrollHeight,
                client_h: document.documentElement.clientHeight,
                dir_button_count: dirButtons.length,
                dir_buttons_have_labels: dirButtons.every(b => !!(b.getAttribute('aria-label') || b.textContent.trim())),
                has_restart_button: !!restartBtn,
                live_regions: liveRegions,
            };
        }"""
    )

    # Try keyboard inputs in all 4 directions briefly to verify player moves & timer ticks
    for key in ("ArrowRight", "ArrowDown", "ArrowLeft", "ArrowUp"):
        page.keyboard.down(key)
        page.wait_for_timeout(280)
        page.keyboard.up(key)
        snap_k = extract_pos_and_time(page)
        pk = find_player_xy(snap_k.get("raw"))
        if pk != p0 and pk[0] is not None:
            break

    snap1 = extract_pos_and_time(page)
    p1 = find_player_xy(snap1.get("raw"))
    t1 = find_time_left(snap1.get("raw"))

    # Capture desktop screenshot mid-play
    desktop_png = EVIDENCE_DIR / f"{arm}-desktop-1280x720.png"
    page.screenshot(path=str(desktop_png), full_page=False)

    # Test restart button restores state
    page.evaluate(
        """() => {
            const buttons = Array.from(document.querySelectorAll('button'));
            const rb = buttons.find(b => /restart|reset|again|重來|重新/.test(((b.getAttribute('aria-label') || '') + ' ' + (b.textContent || '')).toLowerCase()));
            if (rb) rb.click();
        }"""
    )
    page.wait_for_timeout(150)
    snap_after_restart = extract_pos_and_time(page)
    p_reset = find_player_xy(snap_after_restart.get("raw"))
    t_reset = find_time_left(snap_after_restart.get("raw"))

    ctx.close()

    # Mobile check (390x844) + touch direction button test
    mctx = browser.new_context(viewport={"width": 390, "height": 844}, has_touch=True, is_mobile=True)
    mpage = mctx.new_page()
    mpage.on("console", lambda m: console_errors.append(f"[mobile] {m.text}") if m.type == "error" else None)
    mpage.on("pageerror", lambda e: page_errors.append(f"[mobile] {e}"))
    mpage.on(
        "request",
        lambda req: external_requests.append(f"[mobile] {req.url}")
        if not req.url.startswith(f"http://127.0.0.1:{port}/") and not req.url.startswith("data:")
        else None,
    )
    mpage.goto(url, wait_until="networkidle")
    mpage.wait_for_timeout(250)
    mpage.evaluate("() => { if (window.__NIGHT_COURIER__ && window.__NIGHT_COURIER__.reset) window.__NIGHT_COURIER__.reset(42); }")
    mpage.wait_for_timeout(100)

    mp0 = find_player_xy(extract_pos_and_time(mpage).get("raw"))
    mobile_dom = mpage.evaluate(
        """() => ({
            scroll_w: document.documentElement.scrollWidth,
            client_w: document.documentElement.clientWidth,
            scroll_h: document.documentElement.scrollHeight,
            client_h: document.documentElement.clientHeight,
        })"""
    )

    # Press on-screen direction buttons via pointerdown/up to verify touch response
    touch_moved = False
    btn_locators = mpage.locator("button")
    btn_count = btn_locators.count()
    for i in range(btn_count):
        b = btn_locators.nth(i)
        label = ((b.get_attribute("aria-label") or "") + " " + (b.inner_text() or "") + " " + (b.get_attribute("data-dir") or "")).lower()
        if any(tok in label for tok in ("right", "down", "left", "up", "east", "south", "west", "north", "▶", "▼", "◀", "▲", "→", "↓", "←", "↑")):
            if b.is_visible():
                box = b.bounding_box()
                if box:
                    mpage.mouse.move(box["x"] + box["width"] / 2, box["y"] + box["height"] / 2)
                    mpage.mouse.down()
                    mpage.wait_for_timeout(320)
                    mpage.mouse.up()
                    mp1 = find_player_xy(extract_pos_and_time(mpage).get("raw"))
                    if mp1 != mp0 and mp1[0] is not None:
                        touch_moved = True
                        break

    mobile_png = EVIDENCE_DIR / f"{arm}-mobile-390x844.png"
    mpage.screenshot(path=str(mobile_png), full_page=False)
    mctx.close()

    res.update(
        {
            "console_errors": console_errors,
            "page_errors": page_errors,
            "external_requests": external_requests,
            "has_test_api": snap0.get("has_api", False),
            "has_reset": snap0.get("has_reset", False),
            "initial_pos": p0,
            "after_keyboard_pos": p1,
            "keyboard_moved": p1 != p0 and p1[0] is not None,
            "initial_time": t0,
            "after_play_time": t1,
            "timer_counted_down": (t0 is not None and t1 is not None and t1 < t0),
            "after_restart_pos": p_reset,
            "after_restart_time": t_reset,
            "restart_restored": (t_reset is not None and t0 is not None and t_reset >= t0 - 0.5),
            "desktop_dom": dom_info,
            "desktop_no_x_overflow": dom_info["scroll_w"] <= dom_info["client_w"] + 2,
            "mobile_dom": mobile_dom,
            "mobile_no_x_overflow": mobile_dom["scroll_w"] <= mobile_dom["client_w"] + 2,
            "mobile_touch_moved": touch_moved,
            "screenshots": {
                "desktop": str(desktop_png.relative_to(EXP_DIR)),
                "mobile": str(mobile_png.relative_to(EXP_DIR)),
            },
        }
    )

    res["gate_pass"] = all(
        [
            len(console_errors) == 0,
            len(page_errors) == 0,
            len(external_requests) == 0,
            res["has_test_api"],
            res["keyboard_moved"],
            res["timer_counted_down"],
            res["restart_restored"],
            dom_info["has_canvas"],
            dom_info["dir_button_count"] >= 4,
            dom_info["dir_buttons_have_labels"],
            dom_info["has_restart_button"],
            res["desktop_no_x_overflow"],
            res["mobile_no_x_overflow"],
            res["mobile_touch_moved"],
        ]
    )
    return res


def main() -> int:
    httpd, port = start_server(EXP_DIR)
    results = {}
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(headless=True)
            for arm in ARMS:
                arm_dir = EXP_DIR / arm
                self_test = run_arm_self_tests(arm_dir)
                browser_check = test_arm_in_browser(browser, port, arm)
                results[arm] = {
                    "self_test": self_test,
                    "browser_gate": browser_check,
                    "overall_pass": self_test["exit_code"] == 0 and browser_check["gate_pass"],
                }
            browser.close()
    finally:
        httpd.shutdown()

    out_path = EVIDENCE_DIR / "gate_results.json"
    out_path.write_text(json.dumps(results, indent=2, ensure_ascii=False), encoding="utf-8")
    print(json.dumps(results, indent=2, ensure_ascii=False))
    return 0 if all(v["overall_pass"] for v in results.values()) else 1


if __name__ == "__main__":
    sys.exit(main())
