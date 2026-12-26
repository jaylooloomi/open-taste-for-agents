import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const require = createRequire(import.meta.url);

const {
  PUZZLE_CONFIG,
  createEngine,
  evaluateBoard,
  computePreview
} = require('./game.js');

let passed = 0;
let failed = 0;

function test(name, fn) {
  try {
    fn();
    console.log(`PASS: ${name}`);
    passed += 1;
  } catch (err) {
    console.error(`FAIL: ${name}`);
    console.error('  ', err.message);
    failed += 1;
  }
}

// 1. Initial state & calm invariants
test('Initial state is alive, within budget, non-winning, and has no timer', () => {
  const engine = createEngine(PUZZLE_CONFIG);
  const s = engine.getState();
  assert.equal(s.title, 'Sunlit Channels');
  assert.equal(s.rows, 5);
  assert.equal(s.cols, 6);
  assert.equal(s.waterBudget, 13);
  assert.equal(s.waterUsed, 10);
  assert.equal(s.waterRemaining, 3);
  assert.equal(s.overBudget, false);
  assert.equal(s.pressure, 'full');
  assert.equal(s.totalPlants, 3);
  assert.equal(s.plantsHydrated, 1);
  assert.equal(s.won, false);
  assert.equal(s.canUndo, false);
  assert.equal(s.moves, 0);
  assert.equal(s.timer, null);

  const marigold = s.plants.find((p) => p.name === 'Marigold');
  const lavender = s.plants.find((p) => p.name === 'Lavender');
  const verbena = s.plants.find((p) => p.name === 'Verbena');
  assert.equal(marigold.hydrated, true);
  assert.equal(lavender.hydrated, false);
  assert.equal(verbena.hydrated, false);
});

// 2. Pre-commitment preview matches exact post-toggle outcome for every interactive tile
test('Pre-commitment preview matches exact post-toggle board state for all 8 controls', () => {
  const engine = createEngine(PUZZLE_CONFIG);
  const start = engine.getState();

  for (const ctrl of start.controls) {
    const pre = engine.setPreview(ctrl.id).preview;
    assert.ok(pre, `Expected preview for ${ctrl.id}`);
    const beforeWet = new Set(start.wetKeys);

    const after = engine.toggle(ctrl.id).state;
    const afterWet = new Set(after.wetKeys);

    assert.equal(pre.waterUsed, after.waterUsed, `${ctrl.id} waterUsed mismatch`);
    assert.equal(pre.waterDelta, after.waterUsed - start.waterUsed, `${ctrl.id} waterDelta mismatch`);
    assert.equal(pre.overBudget, after.overBudget, `${ctrl.id} overBudget mismatch`);
    assert.equal(pre.plantsHydrated, after.plantsHydrated, `${ctrl.id} plantsHydrated mismatch`);
    assert.equal(pre.won, after.won, `${ctrl.id} won mismatch`);

    const actualGained = Array.from(afterWet).filter((k) => !beforeWet.has(k)).sort();
    const actualLost = Array.from(beforeWet).filter((k) => !afterWet.has(k)).sort();
    assert.deepEqual(pre.gainedTiles.slice().sort(), actualGained, `${ctrl.id} gainedTiles mismatch`);
    assert.deepEqual(pre.lostTiles.slice().sort(), actualLost, `${ctrl.id} lostTiles mismatch`);

    engine.undo();
  }
});

// 3. Reversibility: toggle twice, multi-step undo, and reset
test('All moves are 100% reversible via toggle, undo, and reset', () => {
  const engine = createEngine(PUZZLE_CONFIG);
  const initial = engine.getState();

  // Toggle twice restores flow
  engine.toggle('V0');
  const afterClose = engine.getState();
  assert.equal(afterClose.waterUsed, 7);
  assert.equal(afterClose.moves, 1);
  assert.equal(afterClose.canUndo, true);

  engine.toggle('V0');
  const afterReopen = engine.getState();
  assert.equal(afterReopen.waterUsed, initial.waterUsed);
  assert.deepEqual(afterReopen.wetKeys.slice().sort(), initial.wetKeys.slice().sort());

  // Undo back to initial state
  engine.undo();
  engine.undo();
  const afterUndoAll = engine.getState();
  assert.equal(afterUndoAll.moves, 0);
  assert.equal(afterUndoAll.canUndo, false);
  assert.equal(afterUndoAll.waterUsed, initial.waterUsed);
  assert.deepEqual(afterUndoAll.wetKeys.slice().sort(), initial.wetKeys.slice().sort());

  // Multi-step then reset
  engine.toggle('D1');
  engine.toggle('V2');
  engine.toggle('V7');
  const afterReset = engine.reset();
  assert.equal(afterReset.moves, 0);
  assert.equal(afterReset.canUndo, false);
  assert.equal(afterReset.waterUsed, initial.waterUsed);
  assert.deepEqual(afterReset.wetKeys.slice().sort(), initial.wetKeys.slice().sort());
});

// 4. All three distinct winning routes succeed cleanly within 13-drop budget
test('All 3 distinct winning routes hydrate all 3 plants within the 13-drop supply', () => {
  const engine = createEngine(PUZZLE_CONFIG);

  // Route 1: Central Aqueduct (4 moves)
  for (const id of ['V0', 'V1', 'D3', 'V6']) engine.toggle(id);
  const r1 = engine.getState();
  assert.equal(r1.won, true);
  assert.equal(r1.waterUsed, 13);
  assert.equal(r1.overBudget, false);
  assert.equal(r1.plantsHydrated, 3);
  assert.equal(r1.routeName, 'Central Aqueduct');
  assert.equal(r1.moves, 4);

  // Route 2: Shaded Rim (5 moves from reset)
  engine.reset();
  for (const id of ['V1', 'V2', 'D1', 'D3', 'V7']) engine.toggle(id);
  const r2 = engine.getState();
  assert.equal(r2.won, true);
  assert.equal(r2.waterUsed, 13);
  assert.equal(r2.plantsHydrated, 3);
  assert.equal(r2.routeName, 'Shaded Rim');
  assert.equal(r2.moves, 5);

  // Route 3: Terrace Uplift (5 moves from reset)
  engine.reset();
  for (const id of ['V2', 'D1', 'D2', 'V6', 'V7']) engine.toggle(id);
  const r3 = engine.getState();
  assert.equal(r3.won, true);
  assert.equal(r3.waterUsed, 13);
  assert.equal(r3.plantsHydrated, 3);
  assert.equal(r3.routeName, 'Terrace Uplift');
  assert.equal(r3.moves, 5);

  // Discovered routes persists across resets in the same session
  assert.equal(r3.discoveredRoutes.length, 3);
  assert.ok(r3.discoveredRoutes.includes('Central Aqueduct'));
  assert.ok(r3.discoveredRoutes.includes('Shaded Rim'));
  assert.ok(r3.discoveredRoutes.includes('Terrace Uplift'));
});

// 5. Over-budget behavior blocks win and drops pressure cleanly
test('Exceeding 13-drop supply causes low pressure and prevents winning even if all 3 plants are reached', () => {
  const engine = createEngine(PUZZLE_CONFIG);
  // Leave V0 leak open while connecting all 3 plants via Central Aqueduct -> 16/13 drops
  for (const id of ['V1', 'D3', 'V6']) engine.toggle(id);
  const over = engine.getState();
  assert.equal(over.plantsReached, 3);
  assert.equal(over.waterUsed, 16);
  assert.equal(over.overBudget, true);
  assert.equal(over.pressure, 'low');
  assert.equal(over.plantsHydrated, 0);
  assert.equal(over.won, false);
  for (const p of over.plants) {
    assert.equal(p.status, 'low-pressure');
  }
});

// 6. Exhaustive 256-state structural proof: zero dead tiles, no trivial dominated route
test('Exhaustive 256-state audit confirms zero dead controls and 3 distinct winning topologies', () => {
  const engine = createEngine(PUZZLE_CONFIG);
  const controls = engine.getState().controls;
  const ids = controls.map((c) => c.id);
  const startBits = controls.map((c) => c.stateIndex);
  const n = ids.length;
  assert.equal(n, 8);

  const uniqueWinWetSets = new Set();
  const winValuesByControl = ids.map(() => new Set());
  let minMovesToWin = Infinity;

  for (let mask = 0; mask < (1 << n); mask++) {
    const map = {};
    let dist = 0;
    for (let i = 0; i < n; i++) {
      const bit = (mask >> i) & 1;
      map[ids[i]] = bit;
      if (bit !== startBits[i]) dist += 1;
    }
    const ev = evaluateBoard(PUZZLE_CONFIG, map);
    if (ev.won) {
      assert.ok(ev.waterUsed <= PUZZLE_CONFIG.waterBudget);
      const wetSig = Array.from(ev.wetSet).sort().join('|');
      uniqueWinWetSets.add(wetSig);
      minMovesToWin = Math.min(minMovesToWin, dist);
      for (let i = 0; i < n; i++) {
        winValuesByControl[i].add(map[ids[i]]);
      }
    }
  }

  assert.equal(uniqueWinWetSets.size, 3, 'Expected 3 distinct winning wet-tile routes');
  assert.ok(minMovesToWin >= 4, `Expected non-trivial puzzle (>= 4 moves), got ${minMovesToWin}`);

  // Every interactive tile flips between 0 and 1 across winning routes (zero forced/degenerate controls)
  for (let i = 0; i < n; i++) {
    assert.equal(
      winValuesByControl[i].size,
      2,
      `Control ${ids[i]} should take both states across the 3 winning routes`
    );
  }
});

// 7. Static isolation & cleanliness checks: zero external assets, zero timers/hazards, read-only hook
test('HTML/CSS/JS have zero external assets, zero timers/hazards, and define read-only window.__GARDEN_PUZZLE__', () => {
  const html = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');
  const css = fs.readFileSync(path.join(__dirname, 'style.css'), 'utf8');
  const js = fs.readFileSync(path.join(__dirname, 'game.js'), 'utf8');

  const combined = `${html}\n${css}\n${js}`;
  assert.equal(/https?:\/\//i.test(combined), false, 'Must contain zero external URLs');
  assert.equal(/<audio|AudioContext|new Audio/i.test(combined), false, 'Must contain zero audio/sound');
  assert.equal(/setInterval|requestAnimationFrame/i.test(js), false, 'Must contain zero timers or real-time loops');
  assert.equal(/night\s*courier/i.test(combined), false, 'Must contain zero Night Courier references');

  // Verify read-only window.__GARDEN_PUZZLE__ contract exists in source
  assert.ok(js.includes("Object.defineProperty(window, '__GARDEN_PUZZLE__'"));
  assert.ok(js.includes('writable: false'));
  assert.ok(js.includes('configurable: false'));
  assert.ok(js.includes('getState:'));
  assert.ok(js.includes('reset:'));
});

console.log(`\nSummary: ${passed} passed, ${failed} failed.`);
if (failed > 0) {
  process.exit(1);
}
