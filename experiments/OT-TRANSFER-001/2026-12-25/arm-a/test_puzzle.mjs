import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const gameJsPath = path.join(__dirname, "game.js");
const indexHtmlPath = path.join(__dirname, "index.html");
const styleCssPath = path.join(__dirname, "style.css");
const gameJsSource = fs.readFileSync(gameJsPath, "utf8");

function loadEngineOnly() {
  const sandbox = { console };
  sandbox.globalThis = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(gameJsSource, sandbox, { filename: "game.js" });
  return sandbox.__SUNLIT_CHANNELS_ENGINE__;
}

function loadSimulatedBrowser() {
  const elementsById = new Map();
  const docListeners = new Map();

  function makeElement(tagName, id = null) {
    const attrs = new Map();
    const listeners = new Map();
    const classes = new Set();
    const el = {
      tagName: tagName.toUpperCase(),
      id: id || "",
      dataset: {},
      children: [],
      tabIndex: -1,
      disabled: false,
      hidden: false,
      textContent: "",
      _innerHTML: "",
      get innerHTML() {
        return this._innerHTML;
      },
      set innerHTML(val) {
        this._innerHTML = String(val);
        if (val === "") this.children = [];
      },
      get className() {
        return Array.from(classes).join(" ");
      },
      set className(val) {
        classes.clear();
        String(val)
          .split(/\s+/)
          .filter(Boolean)
          .forEach((c) => classes.add(c));
      },
      classList: {
        add(c) {
          classes.add(c);
        },
        remove(c) {
          classes.delete(c);
        },
        toggle(c, force) {
          if (typeof force === "boolean") {
            if (force) classes.add(c);
            else classes.delete(c);
            return force;
          }
          if (classes.has(c)) {
            classes.delete(c);
            return false;
          }
          classes.add(c);
          return true;
        },
        contains(c) {
          return classes.has(c);
        },
      },
      setAttribute(k, v) {
        attrs.set(k, String(v));
      },
      getAttribute(k) {
        return attrs.has(k) ? attrs.get(k) : null;
      },
      removeAttribute(k) {
        attrs.delete(k);
      },
      appendChild(child) {
        this.children.push(child);
        return child;
      },
      addEventListener(type, fn) {
        if (!listeners.has(type)) listeners.set(type, []);
        listeners.get(type).push(fn);
      },
      dispatchEvent(type, ev = {}) {
        const list = listeners.get(type) || [];
        for (const fn of list) fn(ev);
      },
      focus() {
        documentObj.activeElement = el;
      },
    };
    if (id) elementsById.set(id, el);
    return el;
  }

  const requiredIds = [
    "garden-grid",
    "move-count",
    "undo-btn",
    "reset-btn",
    "win-reset-btn",
    "win-banner",
    "win-summary",
    "budget-readout",
    "drop-meter",
    "budget-status",
    "plants-readout",
    "plant-list",
    "live-announcer",
  ];
  for (const id of requiredIds) {
    makeElement(id.endsWith("-btn") ? "button" : "div", id);
  }
  const budgetCard = makeElement("section");
  budgetCard.className = "card budget-card";

  const documentObj = {
    readyState: "complete",
    activeElement: null,
    getElementById(id) {
      return elementsById.get(id) || null;
    },
    querySelector(sel) {
      if (sel === ".budget-card") return budgetCard;
      return null;
    },
    createElement(tag) {
      return makeElement(tag);
    },
    addEventListener(type, fn) {
      if (!docListeners.has(type)) docListeners.set(type, []);
      docListeners.get(type).push(fn);
    },
    dispatchKeydown(key, opts = {}) {
      let defaultPrevented = false;
      const ev = {
        key,
        shiftKey: !!opts.shiftKey,
        ctrlKey: !!opts.ctrlKey,
        metaKey: !!opts.metaKey,
        altKey: !!opts.altKey,
        preventDefault() {
          defaultPrevented = true;
        },
      };
      const list = docListeners.get("keydown") || [];
      for (const fn of list) fn(ev);
      return defaultPrevented;
    },
  };

  const windowObj = { document: documentObj };
  const sandbox = {
    console,
    document: documentObj,
    window: windowObj,
  };
  sandbox.globalThis = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(gameJsSource, sandbox, { filename: "game.js" });
  return { window: windowObj, document: documentObj, elementsById };
}

function rotateUntil(engine, col, row, targetRotation) {
  let guard = 0;
  while (engine.getState().grid[row][col].rotation !== targetRotation) {
    engine.interact(col, row, 1);
    guard++;
    assert.ok(guard <= 4, `Exceeded 4 rotations trying to orient (${col},${row})`);
  }
}

function setValve(engine, col, row, wantOpen) {
  if (engine.getState().grid[row][col].open !== wantOpen) {
    engine.interact(col, row, 1);
  }
  assert.equal(engine.getState().grid[row][col].open, wantOpen);
}

let passed = 0;
const tests = [];
function test(name, fn) {
  tests.push({ name, fn });
}

test("1. Initial state invariants & immediate visible spring flow", () => {
  const core = loadEngineOnly();
  const engine = core.createGardenEngine();
  const s = engine.getState();

  assert.equal(s.title, "Sunlit Channels");
  assert.equal(s.cols, 6);
  assert.equal(s.rows, 5);
  assert.equal(s.waterBudget, 9);
  assert.equal(s.waterUsed, 3, "Initial trickle should wet (1,2), V1(1,1), and (1,0)");
  assert.equal(s.overBudget, false);
  assert.equal(s.moves, 0);
  assert.equal(s.canUndo, false);
  assert.equal(s.won, false);
  assert.equal(s.plants.length, 3);
  assert.equal(s.hydratedCount, 0);
  assert.equal(s.connectedPlantsCount, 0);
  assert.equal(s.grid[2][0].type, "spring");
  assert.equal(s.grid[2][1].hydrated, true);
  assert.equal(s.grid[1][1].hydrated, true);
  assert.equal(s.grid[0][1].hydrated, true);
  assert.equal(s.grid[2][2].connected, false);
});

test("2. Full reversibility: rotate cycle, counter-clockwise, valve toggle, undo stack, and reset", () => {
  const core = loadEngineOnly();
  const engine = core.createGardenEngine();
  const initial = JSON.stringify(engine.getState());

  // Straight tile reverses in 2 clicks
  const initStraightRot = engine.getState().grid[1][4].rotation;
  engine.interact(4, 1, 1);
  assert.notEqual(engine.getState().grid[1][4].rotation, initStraightRot);
  engine.interact(4, 1, 1);
  assert.equal(engine.getState().grid[1][4].rotation, initStraightRot);

  // Corner tile reverses in 4 clicks clockwise
  const initCornerRot = engine.getState().grid[3][4].rotation;
  for (let i = 0; i < 4; i++) engine.interact(4, 3, 1);
  assert.equal(engine.getState().grid[3][4].rotation, initCornerRot);

  // Counter-clockwise reverses clockwise in 1 click
  engine.interact(2, 2, 1);
  engine.interact(2, 2, -1);
  assert.equal(engine.getState().grid[2][2].rotation, 1);

  // Valve toggle reverses cleanly
  assert.equal(engine.getState().grid[3][2].open, false);
  engine.interact(2, 3, 1);
  assert.equal(engine.getState().grid[3][2].open, true);
  engine.interact(2, 3, 1);
  assert.equal(engine.getState().grid[3][2].open, false);

  // Undo all moves back to exact start
  assert.ok(engine.getState().moves > 0);
  assert.equal(engine.getState().canUndo, true);
  while (engine.getState().canUndo) {
    const res = engine.undo();
    assert.equal(res.changed, true);
  }
  assert.equal(engine.getState().moves, 0);
  assert.equal(engine.getState().canUndo, false);
  // Reset cursor to initial before deep compare
  engine.setCursor(1, 2);
  assert.equal(JSON.stringify(engine.getState()), initial);

  // Interacting with fixed tiles makes zero changes
  for (const [c, r] of [
    [0, 2], // spring
    [3, 2], // hub
    [4, 0], // marigold
    [0, 0], // planter
  ]) {
    const res = engine.interact(c, r, 1);
    assert.equal(res.changed, false);
    assert.equal(res.state.moves, 0);
  }

  // Reset restores exact initial state after arbitrary edits
  engine.interact(1, 1, 1);
  engine.interact(2, 2, 1);
  engine.interact(2, 3, 1);
  const resetState = engine.reset();
  assert.equal(JSON.stringify(resetState), initial);
});

test("3. Partial hydration within budget hydrates connected plants without winning", () => {
  const core = loadEngineOnly();
  const engine = core.createGardenEngine();

  // Route only to Lavender (0,4) after closing V1(1,1)
  setValve(engine, 1, 1, false);
  rotateUntil(engine, 2, 2, 2); // E-S-W
  setValve(engine, 2, 3, true); // Open V2
  rotateUntil(engine, 2, 4, 3); // W-N
  rotateUntil(engine, 1, 4, 1); // E-W
  // Keep hub(3,2) sealed? Wait: (2,2) points E into hub(3,2) -> (3,1) and V3(3,3) -> (3,4) -> (4,4)
  // Let's seal V3 and (3,1) so we stay well within budget
  setValve(engine, 3, 3, false);
  rotateUntil(engine, 3, 1, 1); // E-W

  const s = engine.getState();
  assert.equal(s.overBudget, false);
  assert.equal(s.waterUsed, 6);
  assert.equal(s.hydratedCount, 1);
  assert.equal(s.won, false);
  const lavender = s.plants.find((p) => p.id === "lavender");
  assert.equal(lavender.hydrated, true);
  assert.equal(s.plants.find((p) => p.id === "marigold").hydrated, false);
  assert.equal(s.plants.find((p) => p.id === "jasmine").hydrated, false);
});

test("4. Over-budget traps show low pressure and block win even when all 3 plants are connected", () => {
  const core = loadEngineOnly();
  const engine = core.createGardenEngine();

  // Build Upper Scenic Route (12 drops > 9 budget) reaching all 3 plants
  // Leave V1(1,1) open; connect (1,0)->(2,0)->(3,0)->Marigold(4,0)
  rotateUntil(engine, 2, 0, 1); // E-W
  rotateUntil(engine, 3, 0, 2); // E-S-W (connects W to E -> Marigold)
  // Connect central trunk to Lavender & Jasmine
  rotateUntil(engine, 2, 2, 2); // E-S-W
  setValve(engine, 2, 3, true); // V2 open
  rotateUntil(engine, 2, 4, 3); // W-N
  rotateUntil(engine, 1, 4, 1); // E-W -> Lavender
  setValve(engine, 3, 3, false); // V3 shut
  rotateUntil(engine, 3, 1, 1); // E-W
  rotateUntil(engine, 4, 2, 3); // W-N-S
  rotateUntil(engine, 4, 3, 0); // N-E -> Jasmine

  const overState = engine.getState();
  assert.equal(overState.connectedPlantsCount, 3, "All 3 plants are connected");
  assert.equal(overState.waterUsed, 12);
  assert.equal(overState.overBudget, true);
  assert.equal(overState.hydratedCount, 0, "Over-budget low pressure prevents full hydration");
  assert.equal(overState.won, false);
  for (const p of overState.plants) {
    assert.equal(p.connected, true);
    assert.equal(p.hydrated, false);
    assert.equal(p.lowPressure, true);
  }

  // Test Lower Bridge Trap (10 drops = 1 over budget)
  engine.reset();
  setValve(engine, 1, 1, false); // V1 shut
  rotateUntil(engine, 2, 2, 0); // N-E-W (don't use V2)
  // Use V3(3,3) (already open) -> (3,4) -> (2,4) -> (1,4) -> Lavender
  rotateUntil(engine, 3, 4, 0); // N-E-W (connects N from V3, W to 2,4, E to 4,4? Avoid leak E!)
  rotateUntil(engine, 3, 4, 3); // S-W-N (no East leak!)
  rotateUntil(engine, 2, 4, 1); // E-S? Need E-W? Wait: (2,4) is a corner! So lower bridge needs (2,4) E-W?
  // Wait: verify what happens if (3,1)->(3,0)->Marigold detour (10 drops) is taken!
  engine.reset();
  setValve(engine, 1, 1, false);
  rotateUntil(engine, 2, 2, 2); // E-S-W
  setValve(engine, 2, 3, true);
  rotateUntil(engine, 2, 4, 3); // W-N
  rotateUntil(engine, 1, 4, 1); // E-W -> Lavender
  setValve(engine, 3, 3, false);
  // Take Middle-North Detour: hub(3,2) -> (3,1) [N-S] -> (3,0) [E-S-W] -> Marigold(4,0)
  rotateUntil(engine, 3, 1, 0); // N-S
  rotateUntil(engine, 3, 0, 1); // N-E-S (no West leak into (2,0)!)
  rotateUntil(engine, 4, 2, 2); // E-S-W -> wait: keep (4,1) E-W so no North leak, route South to (4,3) -> Jasmine
  rotateUntil(engine, 4, 2, 3); // W-N-S
  rotateUntil(engine, 4, 3, 0); // N-E -> Jasmine
  const nearMiss = engine.getState();
  assert.equal(nearMiss.connectedPlantsCount, 3);
  assert.equal(nearMiss.waterUsed, 10, "Middle-North detour should cost exactly 10 drops (1 over budget)");
  assert.equal(nearMiss.overBudget, true);
  assert.equal(nearMiss.won, false);
});

test("5. Optimal Solution A (9 drops via 4,3) and Optimal Solution B (9 drops via 5,2) both win cleanly", () => {
  const core = loadEngineOnly();
  const engine = core.createGardenEngine();

  // Optimal Solution A
  setValve(engine, 1, 1, false); // Close V1 to stop upper leak
  rotateUntil(engine, 2, 2, 2); // E-S-W
  setValve(engine, 2, 3, true); // Open V2
  rotateUntil(engine, 2, 4, 3); // W-N
  rotateUntil(engine, 1, 4, 1); // E-W -> Lavender
  setValve(engine, 3, 3, false); // Close V3 to stop hub South leak
  rotateUntil(engine, 3, 1, 1); // E-W to stop hub North leak
  rotateUntil(engine, 4, 2, 3); // W-N-S
  rotateUntil(engine, 4, 1, 0); // N-S -> Marigold
  rotateUntil(engine, 4, 3, 0); // N-E -> Jasmine

  const winA = engine.getState();
  assert.equal(winA.waterUsed, 9);
  assert.equal(winA.overBudget, false);
  assert.equal(winA.hydratedCount, 3);
  assert.equal(winA.won, true);

  // Undoing the final move exits win state cleanly
  const afterUndo = engine.undo().state;
  assert.equal(afterUndo.won, false);
  assert.equal(afterUndo.hydratedCount, 2);

  // Re-applying reaches win state again
  rotateUntil(engine, 4, 3, 0);
  assert.equal(engine.getState().won, true);

  // Optimal Solution B (branching East from (4,2) through (5,2) to Jasmine)
  engine.reset();
  rotateUntil(engine, 1, 2, 2); // Alternative North seal: rotate (1,2) to E-S-W (into planter) instead of closing V1!
  rotateUntil(engine, 2, 2, 2); // E-S-W
  setValve(engine, 2, 3, true); // Open V2
  rotateUntil(engine, 2, 4, 3); // W-N
  rotateUntil(engine, 1, 4, 1); // E-W -> Lavender
  setValve(engine, 3, 3, false); // Close V3
  rotateUntil(engine, 3, 1, 1); // E-W
  rotateUntil(engine, 4, 2, 0); // N-E-W
  rotateUntil(engine, 4, 1, 0); // N-S -> Marigold
  rotateUntil(engine, 5, 2, 2); // S-W -> Jasmine

  const winB = engine.getState();
  assert.equal(winB.waterUsed, 9);
  assert.equal(winB.overBudget, false);
  assert.equal(winB.hydratedCount, 3);
  assert.equal(winB.won, true);
});

test("6. Mathematical optimality proof: no valid 8-drop solution exists", () => {
  const core = loadEngineOnly();
  const engine = core.createGardenEngine();
  const init = engine.getState();

  // Extract passable non-spring, non-plant cells and verify min Steiner tree >= 9
  const plants = init.plants.map((p) => `${p.col},${p.row}`);
  const valveNS = new Set();
  const passable = new Set();
  for (let r = 0; r < init.rows; r++) {
    for (let c = 0; c < init.cols; c++) {
      const t = init.grid[r][c].type;
      const k = `${c},${r}`;
      if (t !== "planter" && t !== "spring" && t !== "plant") {
        passable.add(k);
      }
      if (t === "valve") valveNS.add(k);
    }
  }

  function neighbors(k) {
    const [c, r] = k.split(",").map(Number);
    const list = [];
    const dirs = valveNS.has(k)
      ? [
          [0, -1, "N", "S"],
          [0, 1, "S", "N"],
        ]
      : [
          [0, -1, "N", "S"],
          [0, 1, "S", "N"],
          [-1, 0, "W", "E"],
          [1, 0, "E", "W"],
        ];
    for (const [dc, dr, _d, opp] of dirs) {
      const nb = `${c + dc},${r + dr}`;
      if (!passable.has(nb)) continue;
      if (valveNS.has(nb) && (opp === "E" || opp === "W")) continue;
      list.push(nb);
    }
    return list;
  }

  const passableArr = Array.from(passable);
  const bitOf = new Map(passableArr.map((k, i) => [k, 1 << i]));
  const adjMask = new Map();
  for (const k of passableArr) {
    let m = 0;
    for (const nb of neighbors(k)) m |= bitOf.get(nb);
    adjMask.set(k, m);
  }
  const plantAdjMasks = plants.map((p) => {
    const [pc, pr] = p.split(",").map(Number);
    let m = 0;
    for (const [dc, dr, fromDir] of [
      [0, -1, "S"],
      [0, 1, "N"],
      [-1, 0, "E"],
      [1, 0, "W"],
    ]) {
      const nb = `${pc + dc},${pr + dr}`;
      if (!bitOf.has(nb)) continue;
      if (valveNS.has(nb) && (fromDir === "E" || fromDir === "W")) continue;
      m |= bitOf.get(nb);
    }
    return m;
  });

  const visited = new Set();
  let found8 = false;
  function dfs(mask, size, frontierMask) {
    if (found8) return;
    if (
      (mask & plantAdjMasks[0]) !== 0 &&
      (mask & plantAdjMasks[1]) !== 0 &&
      (mask & plantAdjMasks[2]) !== 0
    ) {
      found8 = true;
      return;
    }
    if (size >= 8) return;
    let f = frontierMask;
    while (f !== 0) {
      const lsb = f & -f;
      f ^= lsb;
      const nextMask = mask | lsb;
      if (visited.has(nextMask)) continue;
      visited.add(nextMask);
      const idx = Math.clz32(lsb) ^ 31;
      const nbMask = adjMask.get(passableArr[idx]);
      dfs(nextMask, size + 1, (frontierMask | nbMask) & ~nextMask);
    }
  }
  const startBit = bitOf.get("1,2");
  visited.add(startBit);
  dfs(startBit, 1, adjMask.get("1,2") & ~startBit);
  assert.equal(found8, false, "No topological solution with <= 8 channel/valve tiles should exist");
});

test("7. Browser API window.__GARDEN_PUZZLE__ is frozen, read-only, and syncs with DOM & keyboard", () => {
  const { window, document, elementsById } = loadSimulatedBrowser();

  assert.ok(window.__GARDEN_PUZZLE__, "window.__GARDEN_PUZZLE__ must be defined");
  assert.equal(Object.isFrozen(window.__GARDEN_PUZZLE__), true, "Public API must be frozen");
  assert.deepEqual(Object.keys(window.__GARDEN_PUZZLE__).sort(), ["getState", "reset"]);

  // Attempting to overwrite window.__GARDEN_PUZZLE__ fails in strict mode
  assert.throws(() => {
    window.__GARDEN_PUZZLE__ = {};
  }, TypeError);

  const snap1 = window.__GARDEN_PUZZLE__.getState();
  assert.equal(Object.isFrozen(snap1), true);
  assert.equal(Object.isFrozen(snap1.grid), true);
  assert.equal(Object.isFrozen(snap1.plants), true);
  assert.equal(snap1.waterUsed, 3);
  assert.equal(snap1.moves, 0);

  // Keyboard navigation + Space interacts with V1(1,1)
  document.dispatchKeydown("ArrowUp");
  const curAfterUp = window.__GARDEN_PUZZLE__.getState().cursor;
  assert.equal(curAfterUp.col, 1);
  assert.equal(curAfterUp.row, 1);
  document.dispatchKeydown(" ");
  const afterCloseV1 = window.__GARDEN_PUZZLE__.getState();
  assert.equal(afterCloseV1.grid[1][1].open, false);
  assert.equal(afterCloseV1.waterUsed, 1);
  assert.equal(afterCloseV1.moves, 1);
  assert.equal(elementsById.get("move-count").textContent, "1");
  assert.equal(elementsById.get("undo-btn").disabled, false);

  // Keyboard Z undoes
  document.dispatchKeydown("z");
  assert.equal(window.__GARDEN_PUZZLE__.getState().moves, 0);
  assert.equal(window.__GARDEN_PUZZLE__.getState().grid[1][1].open, true);

  // Clicking a tile button works, then window.__GARDEN_PUZZLE__.reset() restores state
  const gridEl = elementsById.get("garden-grid");
  const v2Btn = gridEl.children[3].children[2]; // row 3, col 2 = V2
  v2Btn.dispatchEvent("click", { shiftKey: false });
  assert.equal(window.__GARDEN_PUZZLE__.getState().grid[3][2].open, true);
  assert.equal(window.__GARDEN_PUZZLE__.getState().moves, 1);

  const afterReset = window.__GARDEN_PUZZLE__.reset();
  assert.equal(afterReset.moves, 0);
  assert.equal(afterReset.grid[3][2].open, false);
  assert.equal(elementsById.get("move-count").textContent, "0");
  assert.equal(elementsById.get("win-banner").hidden, true);
});

test("8. Zero external assets, zero sound APIs, and zero timers", () => {
  const html = fs.readFileSync(indexHtmlPath, "utf8");
  const css = fs.readFileSync(styleCssPath, "utf8");
  const js = gameJsSource;
  const combined = html + "\n" + css + "\n" + js;

  assert.equal(/https?:\/\//i.test(combined), false, "Must not reference external HTTP(S) assets");
  assert.equal(/<audio|AudioContext|new Audio/i.test(combined), false, "Must have zero sound/audio");
  assert.equal(/\bsetInterval\b|\bsetTimeout\b/.test(js), false, "Must have zero timers");
});

for (const { name, fn } of tests) {
  try {
    fn();
    passed++;
    console.log(`PASS: ${name}`);
  } catch (err) {
    console.error(`FAIL: ${name}`);
    console.error(err);
    process.exitCode = 1;
  }
}

console.log(`\nSummary: ${passed}/${tests.length} tests passed.`);
if (passed !== tests.length) {
  process.exit(1);
}
