import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CONFIG, LANDMARKS, createGame, getTileAt } from './game.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DT = 1 / 60;

function steerTowardWaypoints(game, waypoints, maxSeconds = 88) {
  let idx = 0;
  let simTime = 0;
  while (idx < waypoints.length && simTime < maxSeconds) {
    const snap = game.getState();
    if (snap.status === 'won' || snap.status === 'lost') break;

    const [tx, ty] = waypoints[idx];
    const dx = tx - snap.player.x;
    const dy = ty - snap.player.y;
    if (Math.hypot(dx, dy) < 0.14) {
      idx += 1;
      continue;
    }

    let dir;
    if (Math.abs(dx) >= Math.abs(dy)) {
      dir = dx > 0 ? 'right' : 'left';
    } else {
      dir = dy > 0 ? 'down' : 'up';
    }

    game.step(DT, { priorityDirs: [dir] });
    simTime += DT;
  }
  return game.getState();
}

function chooseOpenBridgeY(game, preferredYs) {
  const gates = game.getState().gates;
  const byY = new Map(gates.filter((g) => g.x === 16).map((g) => [g.y, g]));
  for (const y of preferredYs) {
    const g = byY.get(y);
    if (g && g.state === 'open' && g.stateProgress < 0.72) {
      return y;
    }
  }
  for (const y of preferredYs) {
    const g = byY.get(y);
    if (g && g.state !== 'closed') {
      return y;
    }
  }
  return preferredYs[0];
}

function runTest(name, fn) {
  try {
    fn();
    console.log(`PASS: ${name}`);
  } catch (err) {
    console.error(`FAIL: ${name}`);
    console.error(err);
    process.exitCode = 1;
  }
}

runTest('1. Initial state, map structure, and deterministic seed', () => {
  const gameA = createGame(12345);
  const gameB = createGame(12345);
  const gameC = createGame(99999);

  const sA = gameA.getState();
  const sB = gameB.getState();
  const sC = gameC.getState();

  assert.equal(sA.status, 'ready');
  assert.equal(sA.timeLeft, 90);
  assert.equal(sA.deliveredCount, 0);
  assert.equal(sA.totalParcels, 3);
  assert.equal(sA.player.x, LANDMARKS.depot.x);
  assert.equal(sA.player.y, LANDMARKS.depot.y);
  assert.equal(sA.currentTarget.id, 'bakery');

  // Same seed produces identical gate/sweeper states; different seed differs
  assert.deepEqual(sA.gates, sB.gates);
  assert.deepEqual(sA.sweepers, sB.sweepers);
  assert.notDeepEqual(
    sA.gates.map((g) => g.phase),
    sC.gates.map((g) => g.phase),
  );

  // Outer Safe Street has no obstacles placed on it
  for (const gate of sA.gates) {
    assert.equal(getTileAt(gate.x, gate.y), 'A', `Gate ${gate.id} must be inside shortcut`);
  }
  for (const sw of sA.sweepers) {
    assert.equal(getTileAt(sw.x, Math.round(sw.y)), 'A', `Sweeper ${sw.id} must patrol inside shortcut`);
  }
});

runTest('2. Obstacles change over time (gates cycle, always >=1 bridge open, sweepers patrol)', () => {
  const game = createGame(4242);
  // Trigger shift start
  game.step(DT, { priorityDirs: ['left'] });

  const gateStatesSeen = new Map(game.getState().gates.map((g) => [g.id, new Set([g.state])]));
  const sweeperStart = game.getState().sweepers.map((s) => ({ y: s.y, dirY: s.dirY }));
  const sweeperReversed = [false, false];
  const sweeperMoved = [false, false];

  for (let i = 0; i < 14 * 60; i += 1) {
    game.step(DT, {});
    const snap = game.getState();

    // Every canal bridge gate must not all be closed simultaneously
    const bridgeGates = snap.gates.filter((g) => g.x === 16);
    const passableBridges = bridgeGates.filter((g) => g.state !== 'closed');
    assert.ok(passableBridges.length >= 1, 'At least one canal shortcut bridge must always be passable');

    for (const g of snap.gates) {
      gateStatesSeen.get(g.id).add(g.state);
    }

    snap.sweepers.forEach((sw, idx) => {
      if (Math.abs(sw.y - sweeperStart[idx].y) > 1.5) sweeperMoved[idx] = true;
      if (sw.dirY !== sweeperStart[idx].dirY) sweeperReversed[idx] = true;
    });
  }

  for (const [id, states] of gateStatesSeen.entries()) {
    assert.ok(states.has('open'), `${id} should open`);
    assert.ok(states.has('warning'), `${id} should show warning`);
    assert.ok(states.has('closed'), `${id} should close`);
  }
  assert.deepEqual(sweeperMoved, [true, true], 'Both sweepers should move along patrol lanes');
  assert.deepEqual(sweeperReversed, [true, true], 'Both sweepers should reverse at lane ends');
});

runTest('3. Closed gate blocks movement and ejects player safely if it closes on them', () => {
  const game = createGame(777);
  game.step(DT, { priorityDirs: ['right'] });

  // Advance until North Bridge gate (16, 6) is open
  for (let i = 0; i < 12 * 60; i += 1) {
    const northGate = game.getState().gates.find((g) => g.id === 'gate-north-bridge');
    if (northGate.state === 'open') break;
    game.step(DT, {});
  }

  // Place player directly on North Bridge (16, 6) while open, then advance until it closes
  const raw = game.getInternalState();
  raw.player.x = 16;
  raw.player.y = 6;

  let closedReached = false;
  for (let i = 0; i < 10 * 60; i += 1) {
    game.step(DT, {});
    const snap = game.getState();
    const northGate = snap.gates.find((g) => g.id === 'gate-north-bridge');
    if (northGate.state === 'closed') {
      closedReached = true;
      assert.ok(Math.abs(snap.player.x - 16) > 0.5, 'Player must be ejected clear of closed gate');
      break;
    }
  }
  assert.ok(closedReached, 'North Bridge gate should transition to closed');

  // Trying to walk back into closed gate (16, 6) must be blocked
  const beforeX = game.getState().player.x;
  const pushDir = beforeX < 16 ? 'right' : 'left';
  for (let i = 0; i < 20; i += 1) {
    game.step(DT, { priorityDirs: [pushDir] });
  }
  const afterX = game.getState().player.x;
  assert.ok(Math.abs(afterX - 16) >= 0.5 + CONFIG.PLAYER_RADIUS - 0.02, 'Closed gate must block entry');
});

runTest('4. Sweeper collision triggers stagger delay, bump counter, and grace window', () => {
  const game = createGame(303);
  game.step(DT, { priorityDirs: ['right'] });

  const raw = game.getInternalState();
  const sw = raw.sweepers[0];
  raw.player.x = sw.x;
  raw.player.y = sw.y;
  raw.player.graceTimer = 0;

  game.step(DT, {});
  const afterHit = game.getState();
  assert.equal(afterHit.stats.bumps, 1);
  assert.ok(afterHit.player.staggerTimer > 0, 'Player should be briefly staggered after bump');
  assert.ok(afterHit.player.graceTimer > 0, 'Player should receive post-hit grace period');
  assert.equal(afterHit.feedback.tone, 'alert');

  // Cannot move while staggered
  const frozenX = afterHit.player.x;
  game.step(DT, { priorityDirs: ['left'] });
  assert.equal(game.getState().player.x, frozenX, 'Player cannot move during brief stagger');
});

let safeStreetElapsed = 0;

runTest('5. Full 3-parcel win via longer Safe Street (zero obstacles, within 90s)', () => {
  const game = createGame(20261225);

  // Leg 1: Depot (5,14) -> West Safe (1,14) -> South Safe (1,19 -> 31,19) -> East Safe (31,6) -> Moon Bakery (27,6)
  // Leg 2: Moon Bakery (27,6) -> East Safe (31,6) -> North Safe (31,1 -> 1,1) -> West Safe (1,6) -> Bell Apothecary (5,6)
  // Leg 3: Bell Apothecary (5,6) -> West Safe (1,6) -> South Safe (1,19 -> 31,19) -> East Safe (31,14) -> Harbor Post (27,14)
  const safeRoute = [
    [1, 14], [1, 19], [31, 19], [31, 6], [27, 6],
    [31, 6], [31, 1], [1, 1], [1, 6], [5, 6],
    [1, 6], [1, 19], [31, 19], [31, 14], [27, 14],
  ];

  const endState = steerTowardWaypoints(game, safeRoute, 89);
  assert.equal(endState.status, 'won', `Expected Safe Street win, got ${endState.status} at (${endState.player.x.toFixed(1)}, ${endState.player.y.toFixed(1)})`);
  assert.equal(endState.deliveredCount, 3);
  assert.equal(endState.stats.usedSafeStreet, true);
  assert.equal(endState.stats.usedShortcut, false);
  assert.equal(endState.stats.bumps, 0);
  assert.ok(endState.timeLeft > 15 && endState.timeLeft < 40, `Expected realistic Safe Street finish margin, got ${endState.timeLeft}s left`);
  safeStreetElapsed = endState.elapsed;
});

runTest('6. Full 3-parcel win via shorter Shortcut route (faster than Safe Street)', () => {
  const game = createGame(20261225);
  // Start shift
  game.step(DT, { priorityDirs: ['right'] });

  // Leg 1: Depot (5,14) -> West Canal Walk (10,14) -> pick open canal bridge -> East Canal Walk (22, y) -> Moon Bakery (27,6)
  const b1 = chooseOpenBridgeY(game, [14, 10, 6]);
  let s = steerTowardWaypoints(game, [[10, 14], [10, b1], [22, b1], [22, 6], [27, 6]], 30);
  assert.equal(s.deliveredCount, 1, 'Parcel 1 should be delivered via shortcut');

  // Leg 2: Moon Bakery (27,6) -> East Canal Walk (22,6) -> pick open bridge -> West Canal Walk (10, y) -> Bell Apothecary (5,6)
  const b2 = chooseOpenBridgeY(game, [6, 10, 14]);
  s = steerTowardWaypoints(game, [[22, 6], [22, b2], [10, b2], [10, 6], [5, 6]], 30);
  assert.equal(s.deliveredCount, 2, 'Parcel 2 should be delivered via shortcut');

  // Leg 3: Bell Apothecary (5,6) -> West Canal Walk (10,6) -> pick open bridge -> East Canal Walk (22, y) -> Harbor Post (27,14)
  const b3 = chooseOpenBridgeY(game, [6, 10, 14]);
  s = steerTowardWaypoints(game, [[10, 6], [10, b3], [22, b3], [22, 14], [27, 14]], 30);

  assert.equal(s.status, 'won', `Expected Shortcut win, got ${s.status}`);
  assert.equal(s.deliveredCount, 3);
  assert.equal(s.stats.usedShortcut, true);
  assert.ok(
    s.elapsed < safeStreetElapsed - 15,
    `Shortcut (${s.elapsed.toFixed(1)}s) must be meaningfully faster than Safe Street (${safeStreetElapsed.toFixed(1)}s)`,
  );
});

runTest('7. 90-second timer expiration triggers loss and stops play', () => {
  const game = createGame(555);
  // Start shift
  game.step(DT, { priorityDirs: ['right'] });
  assert.equal(game.getState().status, 'playing');

  // Let full 90 seconds expire
  for (let i = 0; i < 91 * 60; i += 1) {
    game.step(DT, {});
  }
  const lost = game.getState();
  assert.equal(lost.status, 'lost');
  assert.equal(lost.timeLeft, 0);
  assert.ok(lost.deliveredCount < 3);

  // Inputs after loss do not move player
  const posX = lost.player.x;
  const posY = lost.player.y;
  game.step(DT, { priorityDirs: ['right'] });
  assert.equal(game.getState().player.x, posX);
  assert.equal(game.getState().player.y, posY);
});

runTest('8. Restart / reset restores full state cleanly and deterministically', () => {
  const game = createGame(8080);
  const initialSnapshot = game.getState();

  // Play partway and move into shortcut
  steerTowardWaypoints(game, [[10, 14], [10, 10]], 10);
  assert.equal(game.getState().status, 'playing');
  assert.ok(game.getState().elapsed > 1);
  assert.equal(game.getState().stats.usedShortcut, true);

  // Reset with same seed
  const resetState = game.reset(8080);
  assert.equal(resetState.status, 'ready');
  assert.equal(resetState.timeLeft, 90);
  assert.equal(resetState.elapsed, 0);
  assert.equal(resetState.deliveredCount, 0);
  assert.equal(resetState.currentTargetIndex, 0);
  assert.equal(resetState.player.x, LANDMARKS.depot.x);
  assert.equal(resetState.player.y, LANDMARKS.depot.y);
  assert.equal(resetState.stats.bumps, 0);
  assert.equal(resetState.stats.usedSafeStreet, false);
  assert.equal(resetState.stats.usedShortcut, false);
  assert.deepEqual(resetState.gates, initialSnapshot.gates);
  assert.deepEqual(resetState.sweepers, initialSnapshot.sweepers);
});

runTest('9. Deliverable hygiene: self-contained, zero external URLs/sound, accessible controls & test API', () => {
  const html = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');
  const css = fs.readFileSync(path.join(__dirname, 'style.css'), 'utf8');
  const js = fs.readFileSync(path.join(__dirname, 'game.js'), 'utf8');

  const combined = `${html}\n${css}\n${js}`;
  assert.doesNotMatch(combined, /https?:\/\//i, 'Must contain zero external URLs');
  assert.doesNotMatch(combined, /AudioContext|webkitAudioContext|<audio/i, 'Must contain no sound/audio');

  for (const dir of ['up', 'down', 'left', 'right']) {
    assert.ok(html.includes(`data-dir="${dir}"`), `Missing touch direction button for ${dir}`);
  }
  assert.ok(html.includes('aria-live="polite"'), 'Missing accessible aria-live status feed');
  assert.ok(html.includes('id="restart-btn"'), 'Missing restart button');
  assert.ok(js.includes('__NIGHT_COURIER__'), 'Missing window.__NIGHT_COURIER__ test hook');
});

if (!process.exitCode) {
  console.log('\nAll Night Courier automated tests passed!');
}
