import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const require = createRequire(import.meta.url);
const { LEVELS, createGardenGame } = require("./game.js");

let passed = 0;
let failed = 0;

function test(name, fn) {
  try {
    fn();
    passed += 1;
    console.log(`  PASS  ${name}`);
  } catch (err) {
    failed += 1;
    console.error(`  FAIL  ${name}`);
    console.error(`        ${err.stack || err.message}`);
  }
}

console.log("Running Sunlit Channels automated tests...\n");

test("Deliverable files exist and contain zero external assets, timers, or audio", () => {
  const html = fs.readFileSync(path.join(__dirname, "index.html"), "utf8");
  const css = fs.readFileSync(path.join(__dirname, "style.css"), "utf8");
  const js = fs.readFileSync(path.join(__dirname, "game.js"), "utf8");

  assert.match(html, /href="\.\/style\.css"/, "index.html should load local style.css");
  assert.match(html, /src="\.\/game\.js"/, "index.html should load local game.js");

  for (const [label, content] of [["index.html", html], ["style.css", css], ["game.js", js]]) {
    assert.doesNotMatch(content, /https?:\/\//i, `${label} must not reference external URLs`);
    assert.doesNotMatch(content, /<audio|AudioContext|new Audio/i, `${label} must not include sound/audio`);
    assert.doesNotMatch(content, /\bsetInterval\s*\(|\bsetTimeout\s*\(/i, `${label} must not use timers`);
  }
});

test("All three levels parse cleanly with 1 spring, 3 distinct plants, and 0 initial water used", () => {
  assert.equal(LEVELS.length, 3);
  for (let i = 0; i < LEVELS.length; i++) {
    const game = createGardenGame(i);
    const st = game.getState();
    assert.equal(st.cols, 6);
    assert.equal(st.rows, 5);
    assert.equal(st.tiles.length, 30);

    const springs = st.tiles.filter((t) => t.kind === "spring");
    const plants = st.tiles.filter((t) => t.kind === "plant");
    const plantIds = new Set(plants.map((p) => p.plantId));

    assert.equal(springs.length, 1, `Level ${i + 1} must have 1 spring`);
    assert.equal(plants.length, 3, `Level ${i + 1} must have 3 plants`);
    assert.equal(plantIds.size, 3, `Level ${i + 1} plants must be distinct`);
    assert.equal(st.waterUsed, 0, `Level ${i + 1} should start with 0 water used`);
    assert.equal(st.waterRemaining, st.waterBudget);
    assert.equal(st.plantsHydrated, 0);
    assert.equal(st.won, false);
    assert.equal(st.canUndo, false);
  }
});

test("Disconnected open channels stay dry (0 cost) until connected to the spring", () => {
  const game = createGardenGame(0);
  // In Level 1, Spring is at (2, 0). Open disconnected tile at (0, 4).
  const res1 = game.toggleTile(0, 4);
  assert.equal(res1.changed, true);
  let st = res1.state;
  const dryTile = st.tiles[0 * 6 + 4];
  assert.equal(dryTile.open, true);
  assert.equal(dryTile.wet, false);
  assert.equal(st.waterUsed, 0);
  assert.equal(st.waterRemaining, 9);

  // Open tile adjacent to Spring: (3, 0)
  st = game.toggleTile(3, 0).state;
  const wetTile = st.tiles[3 * 6 + 0];
  assert.equal(wetTile.open, true);
  assert.equal(wetTile.wet, true);
  assert.equal(wetTile.flowOrder, 1);
  assert.equal(st.waterUsed, 1);
  assert.equal(st.waterRemaining, 8);
});

test("Plants act as drinking basins and do not conduct water through themselves", () => {
  const game = createGardenGame(0);
  // Level 1: Mint is at (4, 2). Open (3,0), (3,1), (3,2) to hydrate Mint, and open (4,3) on the far side of Mint.
  game.toggleTile(3, 0);
  game.toggleTile(3, 1);
  game.toggleTile(3, 2);
  game.toggleTile(4, 3);
  const st = game.getState();

  const mint = st.plants.find((p) => p.id === "mint");
  assert.equal(mint.reached, true);
  assert.equal(mint.hydrated, true);

  // Tile (4,3) is adjacent to Mint (4,2) and (3,3) [closed], so it must remain dry!
  const beyondPlant = st.tiles[4 * 6 + 3];
  assert.equal(beyondPlant.open, true);
  assert.equal(beyondPlant.wet, false);
  assert.equal(st.waterUsed, 3);
});

test("Level 1 (Morning Courtyard) solves cleanly within 9-drop budget and rejects over-budget win", () => {
  const game = createGardenGame(0);
  // Optimal 9-drop path for Level 1:
  const optimal = [
    [3, 0], [3, 1], [3, 2], [3, 3], [3, 4],
    [2, 3], [1, 3], [1, 4], [0, 4],
  ];
  for (const [r, c] of optimal) {
    game.toggleTile(r, c);
  }
  let st = game.getState();
  assert.equal(st.waterUsed, 9);
  assert.equal(st.waterRemaining, 0);
  assert.equal(st.overBudget, false);
  assert.equal(st.plantsReached, 3);
  assert.equal(st.plantsHydrated, 3);
  assert.equal(st.allPlantsHydrated, true);
  assert.equal(st.won, true);

  // Opening one extra connected tile (2, 1) pushes to 10/9 -> overBudget, NOT won!
  st = game.toggleTile(2, 1).state;
  assert.equal(st.waterUsed, 10);
  assert.equal(st.waterRemaining, -1);
  assert.equal(st.overBudget, true);
  assert.equal(st.plantsReached, 3);
  assert.equal(st.plantsHydrated, 0);
  assert.equal(st.won, false);

  // Undoing that extra tile restores exact win state!
  st = game.undo().state;
  assert.equal(st.waterUsed, 9);
  assert.equal(st.overBudget, false);
  assert.equal(st.won, true);
});

test("Level 2 (Sluice Terrace) fixed aqueducts cascade and closing open spill valve wins at 10/10", () => {
  const game = createGardenGame(1);
  // Verify spill valve at (4, 2) starts open
  assert.equal(game.getState().tiles[4 * 6 + 2].kind, "valve");
  assert.equal(game.getState().tiles[4 * 6 + 2].open, true);

  // Route along terrace without closing spill valve (4,2) first:
  const moves = [
    [0, 1], [0, 2], // reaches fixed (1,2) and (2,2) automatically!
    [1, 3],         // open upper brass valve -> floods fixed (1,4)
    [1, 5],         // touches Marigold (0,5)? Wait: Marigold is at (0,4)! (1,4) already hydrates Marigold! (1,5) hydrates Lavender (2,5)!
    [3, 2],         // open lower brass valve -> floods fixed (3,3) AND spills through open valve (4,2) into fixed (4,1) and (4,0)!
    [4, 3],         // hydrates Mint (4,4)
  ];
  for (const [r, c] of moves) {
    game.toggleTile(r, c);
  }
  let st = game.getState();
  // Spill into (4,2), (4,1), (4,0) adds 3 extra drops -> 13/10 over budget!
  assert.equal(st.plantsReached, 3);
  assert.equal(st.waterUsed, 13);
  assert.equal(st.overBudget, true);
  assert.equal(st.won, false);

  // Close the brass spill valve at (4, 2) -> reclaims 3 drops -> 10/10 win!
  st = game.toggleTile(4, 2).state;
  assert.equal(st.waterUsed, 10);
  assert.equal(st.waterRemaining, 0);
  assert.equal(st.overBudget, false);
  assert.equal(st.plantsHydrated, 3);
  assert.equal(st.won, true);

  // Reset restores initially-open valve at (4, 2) back to open!
  st = game.reset();
  assert.equal(st.tiles[4 * 6 + 2].open, true);
  assert.equal(st.waterUsed, 0);
  assert.equal(st.won, false);
  assert.equal(st.canUndo, false);
});

test("Level 3 (Sunlit Cloister) supports both distinct 9-drop optimal solutions", () => {
  // Solution A: Seal north-west spill valve (0,2), route east wall (0,5)->(1,5) for Lavender (2,5)
  const gameA = createGardenGame(2);
  gameA.toggleTile(0, 3); // Cascades through open valve (0,2) into (0,1),(0,0) AND aqueduct (1,2),(2,2) -> 6 drops!
  assert.equal(gameA.getState().waterUsed, 6);
  gameA.toggleTile(0, 2); // Close spill valve -> drops back to 1!
  assert.equal(gameA.getState().waterUsed, 1);

  for (const [r, c] of [[1, 3], [2, 1], [3, 2], [4, 2], [0, 5], [1, 5]]) {
    gameA.toggleTile(r, c);
  }
  const stA = gameA.getState();
  assert.equal(stA.waterUsed, 9);
  assert.equal(stA.won, true);

  // Solution B: Seal north-west spill valve (0,2), open central cloister valve (2,3) -> floods fixed (2,4) for Lavender (2,5)
  const gameB = createGardenGame(2);
  for (const [r, c] of [[0, 2], [0, 3], [1, 3], [2, 1], [3, 2], [4, 2], [2, 3]]) {
    gameB.toggleTile(r, c);
  }
  const stB = gameB.getState();
  assert.equal(stB.waterUsed, 9);
  assert.equal(stB.won, true);
});

test("Non-toggleable tiles ignore clicks and preserve moveCount / undo stack", () => {
  const game = createGardenGame(1);
  // Spring (0,0), Obstacle (0,3), Plant (0,4), Fixed aqueduct (1,2)
  for (const [r, c] of [[0, 0], [0, 3], [0, 4], [1, 2]]) {
    const res = game.toggleTile(r, c);
    assert.equal(res.changed, false);
    assert.equal(res.state.moveCount, 0);
    assert.equal(res.state.canUndo, false);
  }
});

test("Every move is cleanly reversible via undo and reset", () => {
  const game = createGardenGame(0);
  const initial = game.getState();

  game.toggleTile(3, 0);
  game.toggleTile(3, 1);
  game.toggleTile(3, 2);
  assert.equal(game.getState().moveCount, 3);
  assert.equal(game.getState().undoDepth, 3);

  game.undo();
  assert.equal(game.getState().moveCount, 2);
  assert.equal(game.getState().waterUsed, 2);

  game.undo();
  game.undo();
  const afterAllUndos = game.getState();
  assert.equal(afterAllUndos.moveCount, 0);
  assert.equal(afterAllUndos.canUndo, false);
  assert.equal(afterAllUndos.waterUsed, initial.waterUsed);
  assert.deepEqual(
    afterAllUndos.tiles.map((t) => t.open),
    initial.tiles.map((t) => t.open)
  );

  // Undo on empty stack is a safe no-op
  assert.equal(game.undo().changed, false);
});

test("getState() snapshots are deeply frozen and read-only", () => {
  const game = createGardenGame(0);
  const st = game.getState();
  assert.equal(Object.isFrozen(st), true);
  assert.equal(Object.isFrozen(st.tiles), true);
  assert.equal(Object.isFrozen(st.tiles[0]), true);
  assert.equal(Object.isFrozen(st.plants), true);
  assert.equal(Object.isFrozen(st.plants[0]), true);

  assert.throws(() => {
    st.waterRemaining = 999;
  }, TypeError);
  assert.throws(() => {
    st.tiles[0].open = true;
  }, TypeError);
});

test("Browser mount exposes strictly read-only window.__GARDEN_PUZZLE__ with getState() and reset()", () => {
  const code = fs.readFileSync(path.join(__dirname, "game.js"), "utf8");

  function makeEl(tag = "div") {
    const attrs = new Map();
    const listeners = new Map();
    const el = {
      tagName: tag.toUpperCase(),
      className: "",
      textContent: "",
      innerHTML: "",
      disabled: false,
      hidden: false,
      tabIndex: 0,
      title: "",
      dataset: {},
      children: [],
      classList: {
        _set: new Set(),
        toggle(cls, force) {
          if (force === undefined) {
            if (this._set.has(cls)) this._set.delete(cls);
            else this._set.add(cls);
          } else if (force) {
            this._set.add(cls);
          } else {
            this._set.delete(cls);
          }
        },
      },
      setAttribute(k, v) {
        attrs.set(k, String(v));
      },
      getAttribute(k) {
        return attrs.get(k) ?? null;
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
      dispatch(type, evt = {}) {
        for (const fn of listeners.get(type) || []) fn(evt);
      },
      focus() {},
    };
    return el;
  }

  const ids = [
    "garden-grid",
    "level-subtitle",
    "water-meter",
    "water-readout",
    "droplet-bar",
    "plant-tracker",
    "courtyard-frame",
    "status-strip",
    "status-text",
    "win-actions",
    "btn-next-level",
    "btn-undo",
    "btn-reset",
    "moves-pill",
  ];
  const byId = new Map(ids.map((id) => [id, makeEl()]));
  const tabs = [0, 1, 2].map((idx) => {
    const tab = makeEl("button");
    tab.dataset.level = String(idx);
    return tab;
  });

  const doc = {
    readyState: "complete",
    getElementById: (id) => byId.get(id) || null,
    querySelectorAll: (sel) => (sel === ".level-tab" ? tabs : []),
    createElement: (tag) => makeEl(tag),
    addEventListener: () => {},
  };

  const sandbox = {
    document: doc,
    console,
  };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;

  vm.runInNewContext(code, sandbox);

  const api = sandbox.window.__GARDEN_PUZZLE__;
  assert.ok(api, "window.__GARDEN_PUZZLE__ must be defined");
  assert.equal(typeof api.getState, "function");
  assert.equal(typeof api.reset, "function");
  assert.equal(Object.isFrozen(api), true, "__GARDEN_PUZZLE__ API object must be frozen");

  const desc = Object.getOwnPropertyDescriptor(sandbox.window, "__GARDEN_PUZZLE__");
  assert.equal(desc.writable, false, "__GARDEN_PUZZLE__ property must be non-writable");
  assert.equal(desc.configurable, false, "__GARDEN_PUZZLE__ property must be non-configurable");

  // Click tile (3, 0) in rendered DOM (row 3, col 0 -> index 18)
  const grid = byId.get("garden-grid");
  const tileBtn = grid.children[3].children[0];
  tileBtn.dispatch("click");
  assert.equal(api.getState().waterUsed, 1);
  assert.equal(api.getState().waterRemaining, 8);

  // Reset via window.__GARDEN_PUZZLE__.reset()
  const resetState = api.reset();
  assert.equal(resetState.waterUsed, 0);
  assert.equal(resetState.waterRemaining, 9);
  assert.equal(api.getState().moveCount, 0);
});

console.log(`\nSummary: ${passed} passed, ${failed} failed.`);
if (failed > 0) {
  process.exit(1);
}
