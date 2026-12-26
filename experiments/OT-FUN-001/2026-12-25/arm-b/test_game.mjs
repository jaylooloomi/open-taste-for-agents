import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const require = createRequire(import.meta.url);
const { createEngine } = require(path.join(__dirname, 'game.js'));

const DT = 1 / 30;

/**
 * Simple deterministic waypoint driver.
 * Steers the courier smoothly along an ordered list of tile centers.
 */
function driveWaypoints(engine, waypoints, maxSeconds = 95) {
  let idx = 0;
  let steps = 0;
  const maxSteps = Math.ceil(maxSeconds / DT);

  while (idx < waypoints.length && steps < maxSteps) {
    const st = engine.getState();
    if (st.status !== 'playing') break;

    const [tx, ty] = waypoints[idx];
    const targetX = tx + 0.5;
    const targetY = ty + 0.5;
    const dx = targetX - st.player.x;
    const dy = targetY - st.player.y;

    if (Math.hypot(dx, dy) <= 0.14) {
      idx += 1;
      continue;
    }

    const input = { up: false, down: false, left: false, right: false };
    if (Math.abs(dx) >= Math.abs(dy)) {
      if (dx > 0) input.right = true;
      else input.left = true;
    } else {
      if (dy > 0) input.down = true;
      else input.up = true;
    }

    engine.step(DT, input);
    steps += 1;
  }

  return engine.getState();
}

/**
 * Builds deterministic waypoint path across a single district (west or east)
 * from one junction/side to the other, using either the shortcut alley or safe loop.
 */
function districtWaypoints(district, direction, useShortcut, safeSide = 'north') {
  const safeY = safeSide === 'north' ? 3 : 11;
  if (district === 'west') {
    if (direction === 'east') {
      if (useShortcut) {
        return [[1, 7], [11, 7], [12, 7]];
      }
      return [[1, safeY], [11, safeY], [11, 7], [12, 7]];
    } else {
      if (useShortcut) {
        return [[11, 7], [1, 7]];
      }
      return [[11, 7], [11, safeY], [1, safeY], [1, 7]];
    }
  } else {
    if (direction === 'east') {
      if (useShortcut) {
        return [[13, 7], [23, 7]];
      }
      return [[13, 7], [13, safeY], [23, safeY], [23, 7]];
    } else {
      if (useShortcut) {
        return [[23, 7], [13, 7], [12, 7]];
      }
      return [[23, safeY], [13, safeY], [13, 7], [12, 7]];
    }
  }
}

/**
 * Evaluates whether taking a district's shortcut alley looks favorable from the
 * decision junction, simulating a player glancing down the street before committing.
 */
function shouldTakeShortcut(st, meta, district, direction) {
  const gateId = district === 'west' ? 'west_gate' : 'east_gate';
  const gate = st.gates.find((g) => g.id === gateId);

  const entryX =
    district === 'west'
      ? direction === 'east' ? 1 : 11
      : direction === 'east' ? 13 : 23;
  const distToGate = Math.abs(gate.x - entryX);
  const etaToGate = distToGate / meta.playerSpeed;

  const total = gate.openDur + gate.warnDur + gate.closedDur;
  const arrivalCyclePos = (gate.cyclePos + etaToGate) % total;
  const gatePassableAtArrival = arrivalCyclePos < gate.openDur + gate.warnDur - 0.15;
  const gateWaitAtArrival = gatePassableAtArrival ? 0 : total - arrivalCyclePos;

  // Safe detour costs ~4.4s; bail to Safe Boulevard whenever gate dead-wait exceeds 3.0s
  return gateWaitAtArrival <= 3.0;
}

/**
 * Runs a full 3-parcel scripted trajectory under one of four policies:
 *   - 'safe_only'
 *   - 'naive_shortcut'
 *   - 'adaptive_decision' (bails to Safe Boulevard when gate wait > 3s; yields to crossing sweeper)
 *   - 'smart_shortcut' (always takes shortcut, yields to crossing sweeper)
 */
function runPolicy(seed, policy) {
  const engine = createEngine(seed);
  const meta = engine.getMapMeta();
  const legs = [
    { parcelId: 1, districts: [['west', 'east'], ['east', 'east']], end: [23, 6], safeSide: 'north' },
    { parcelId: 2, districts: [['east', 'west'], ['west', 'west']], end: [1, 8], safeSide: 'south' },
    { parcelId: 3, districts: [['west', 'east'], ['east', 'east']], end: [23, 8], safeSide: 'south' },
  ];

  const decisionLog = [];

  for (const leg of legs) {
    for (const [district, dir] of leg.districts) {
      const stBefore = engine.getState();
      if (stBefore.status !== 'playing') break;

      let takeShortcut = false;
      if (policy === 'safe_only') {
        takeShortcut = false;
      } else if (policy === 'naive_shortcut' || policy === 'smart_shortcut') {
        takeShortcut = true;
      } else if (policy === 'adaptive_decision') {
        takeShortcut = shouldTakeShortcut(stBefore, meta, district, dir);
      }

      decisionLog.push({ leg: leg.parcelId, district, dir, takeShortcut });

      if (takeShortcut && (policy === 'smart_shortcut' || policy === 'adaptive_decision')) {
        // Yield briefly before the sweeper crossing if the sweeper is right across the alley
        const entryPt =
          district === 'west'
            ? dir === 'east' ? [1, 7] : [11, 7]
            : dir === 'east' ? [13, 7] : [23, 7];
        const sweeperId = district === 'west' ? 'west_sweeper' : 'east_sweeper';
        const sweeperX = district === 'west' ? 8 : 16;
        const holdX = dir === 'east' ? sweeperX - 1 : sweeperX + 1;
        const exitPts =
          district === 'west'
            ? dir === 'east' ? [[11, 7], [12, 7]] : [[1, 7]]
            : dir === 'east' ? [[23, 7]] : [[13, 7], [12, 7]];

        driveWaypoints(engine, [entryPt, [holdX, 7]]);
        let waitGuard = 0;
        while (waitGuard < 150) {
          const st = engine.getState();
          if (st.status !== 'playing') break;
          const sw = st.sweepers.find((s) => s.id === sweeperId);
          if (Math.abs(sw.y - 7.5) > 1.15) break;
          engine.step(DT, { up: false, down: false, left: false, right: false });
          waitGuard += 1;
        }
        driveWaypoints(engine, exitPts);
      } else {
        const wps = districtWaypoints(district, dir, takeShortcut, leg.safeSide);
        driveWaypoints(engine, wps);
      }
    }

    // Step onto the parcel porch
    if (engine.getState().status === 'playing') {
      driveWaypoints(engine, [leg.end]);
    }
  }

  return { state: engine.getState(), decisions: decisionLog };
}

// ============================================================================
// 1. STATIC ASSET & SELF-CONTAINMENT HYGIENE TESTS
// ============================================================================
function testSelfContainedAssets() {
  const html = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');
  const css = fs.readFileSync(path.join(__dirname, 'style.css'), 'utf8');
  const js = fs.readFileSync(path.join(__dirname, 'game.js'), 'utf8');

  for (const [name, content] of [['index.html', html], ['style.css', css], ['game.js', js]]) {
    assert.ok(!/https?:\/\//i.test(content), `${name} must not contain external URLs`);
    assert.ok(!/fonts\.googleapis|cdn\.|unpkg\.com/i.test(content), `${name} must not use external CDNs`);
    assert.ok(!/AudioContext|<audio|new Audio/i.test(content), `${name} must not include sound`);
  }

  // Required accessible controls and testing hook
  assert.ok(html.includes('data-dir="up"'), 'index.html must include touch up button');
  assert.ok(html.includes('data-dir="down"'), 'index.html must include touch down button');
  assert.ok(html.includes('data-dir="left"'), 'index.html must include touch left button');
  assert.ok(html.includes('data-dir="right"'), 'index.html must include touch right button');
  assert.ok(html.includes('id="hud-restart-btn"'), 'index.html must include restart button');
  assert.ok(js.includes('window.__NIGHT_COURIER__'), 'game.js must expose window.__NIGHT_COURIER__');
  console.log('PASS: self-contained assets, accessibility controls, and API hooks');
}

// ============================================================================
// 2. DETERMINISTIC RESET & READ-ONLY SNAPSHOT TESTS
// ============================================================================
function testResetAndDeterminism() {
  const e1 = createEngine(42);
  const e2 = createEngine(42);

  const s1 = e1.getState();
  const s2 = e2.getState();
  assert.deepEqual(s1, s2, 'Same seed must produce identical initial state');
  assert.equal(s1.timeRemaining, 90, 'Initial time must be 90s');
  assert.equal(s1.deliveredCount, 0, 'Initial delivered count must be 0');
  assert.equal(s1.status, 'playing', 'Initial status must be playing');

  // Mutating returned snapshot must not corrupt engine internal state
  s1.player.x = 999;
  s1.parcels[0].delivered = true;
  const fresh = e1.getState();
  assert.notEqual(fresh.player.x, 999, 'getState() must return a read-only copy');
  assert.equal(fresh.parcels[0].delivered, false, 'Parcel array must be cloned');

  // Advance, then reset(42) and verify exact restoration
  driveWaypoints(e1, [[1, 3], [5, 3]]);
  assert.ok(e1.getState().elapsed > 1, 'Engine must advance when stepped');
  const afterReset = e1.reset(42);
  assert.deepEqual(afterReset, s2, 'reset(42) must restore exact seeded initial state');
  console.log('PASS: deterministic seeding, read-only state getter, and restart reset');
}

// ============================================================================
// 3. CHANGING OBSTACLES (GATES & SWEEPERS) TESTS
// ============================================================================
function testChangingObstacles() {
  const engine = createEngine(7);
  const phasesSeen = new Set();
  const sweeperYs = [];

  for (let i = 0; i < 400; i++) {
    const st = engine.step(0.05, { up: false, down: false, left: false, right: false });
    phasesSeen.add(st.gates[0].phase);
    if (i % 20 === 0) sweeperYs.push(st.sweepers[0].y);
  }

  assert.ok(phasesSeen.has('open'), 'Roadwork gate must enter open phase');
  assert.ok(phasesSeen.has('warning'), 'Roadwork gate must enter warning phase');
  assert.ok(phasesSeen.has('closed'), 'Roadwork gate must enter closed phase');

  const minY = Math.min(...sweeperYs);
  const maxY = Math.max(...sweeperYs);
  assert.ok(maxY - minY > 3.0, `Sweeper must patrol across alley (observed span ${(maxY - minY).toFixed(2)})`);

  // Verify closed gate blocks movement and never soft-locks
  const eBlock = createEngine(1);
  // Drive to just left of West Gate (x=5, y=7) -> (4, 7)
  driveWaypoints(eBlock, [[1, 7], [4, 7]]);
  // Advance until West Gate is closed
  let guard = 0;
  while (eBlock.getState().gates[0].phase !== 'closed' && guard < 400) {
    eBlock.step(0.05, { up: false, down: false, left: false, right: false });
    guard += 1;
  }
  assert.equal(eBlock.getState().gates[0].phase, 'closed', 'West gate should reach closed phase');
  // Push right against closed gate for 0.5s
  for (let i = 0; i < 15; i++) {
    eBlock.step(DT, { up: false, down: false, left: false, right: true });
  }
  const blockedState = eBlock.getState();
  assert.ok(blockedState.player.x < 5.0, 'Closed gate must prevent crossing into x=5');
  assert.ok(blockedState.stats.gateBlocks >= 1, 'Closed gate collision must be recorded with feedback');

  console.log('PASS: changing obstacles (gate phases, blocking, sweeper patrol)');
}

// ============================================================================
// 4. BOTH ROUTES & PARCEL DELIVERY TESTS
// ============================================================================
function testBothRoutesAndParcels() {
  const safeRes = runPolicy(3, 'safe_only');
  assert.equal(safeRes.state.status, 'won', 'Safe Boulevard route must win within 90s');
  assert.equal(safeRes.state.deliveredCount, 3, 'Safe route must deliver all 3 parcels');
  assert.equal(safeRes.state.stats.alleyTilesEntered, 0, 'Safe route must not enter shortcut alleys');
  assert.equal(safeRes.state.stats.bumps, 0, 'Safe route must experience zero sweeper bumps');

  const shortRes = runPolicy(3, 'smart_shortcut');
  assert.equal(shortRes.state.status, 'won', 'Shortcut route must win within 90s');
  assert.equal(shortRes.state.deliveredCount, 3, 'Shortcut route must deliver all 3 parcels');
  assert.ok(shortRes.state.stats.alleyTilesEntered > 20, 'Shortcut route must traverse inner alleys');
  assert.ok(
    shortRes.state.stats.distanceTraveled < safeRes.state.stats.distanceTraveled - 30,
    'Shortcut route must be substantially shorter than Safe Boulevard'
  );
  assert.ok(
    shortRes.state.elapsed < safeRes.state.elapsed - 6,
    `Shortcut route (${shortRes.state.elapsed}s) must finish significantly faster than Safe Boulevard (${safeRes.state.elapsed}s)`
  );

  console.log(
    `PASS: both routes deliver all 3 parcels (Safe=${safeRes.state.elapsed.toFixed(1)}s / ${safeRes.state.stats.distanceTraveled.toFixed(1)} tiles vs Shortcut=${shortRes.state.elapsed.toFixed(1)}s / ${shortRes.state.stats.distanceTraveled.toFixed(1)} tiles)`
  );
}

// ============================================================================
// 5. TIMER LOSS & POST-END RESTART TESTS
// ============================================================================
function testTimerLossAndRestart() {
  const engine = createEngine(5);
  for (let i = 0; i < 950; i++) {
    engine.step(0.1, { up: false, down: false, left: false, right: false });
  }
  const lostState = engine.getState();
  assert.equal(lostState.status, 'lost', 'Running out of 90s must trigger loss');
  assert.equal(lostState.timeRemaining, 0, 'Time remaining must clamp to 0 on loss');
  assert.equal(lostState.deliveredCount, 0, 'Idle courier must have 0 delivered parcels');

  // Verify input after loss has no effect
  const posBefore = { ...lostState.player };
  engine.step(0.05, { up: false, down: true, left: false, right: false });
  assert.deepEqual(engine.getState().player, posBefore, 'Player must not move after round ends');

  // Restart after loss
  const restarted = engine.reset(9);
  assert.equal(restarted.status, 'playing', 'Reset after loss must return to playing');
  assert.equal(restarted.timeRemaining, 90, 'Reset must restore full 90s timer');
  assert.equal(restarted.deliveredCount, 0, 'Reset must clear parcel deliveries');
  console.log('PASS: 90s timer loss condition and clean post-loss restart');
}

// ============================================================================
// 6. G01 SCRIPTED PLAY-TRAJECTORY PROBE (SEEDS 1..10)
// ============================================================================
function runG01TrajectoryProbe() {
  const seeds = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
  const policies = ['safe_only', 'naive_shortcut', 'adaptive_decision', 'smart_shortcut'];

  console.log('\n--- G01 Scripted Play-Trajectory Probe (seeds 1..10) ---');
  const summary = {};

  for (const policy of policies) {
    const runs = seeds.map((seed) => runPolicy(seed, policy));
    const wins = runs.filter((r) => r.state.status === 'won').length;
    const avg = (fn) => runs.reduce((acc, r) => acc + fn(r), 0) / runs.length;
    const max = (fn) => Math.max(...runs.map(fn));

    const stats = {
      wins,
      meanElapsed: Number(avg((r) => r.state.elapsed).toFixed(2)),
      maxElapsed: Number(max((r) => r.state.elapsed).toFixed(2)),
      meanRemain: Number(avg((r) => r.state.timeRemaining).toFixed(2)),
      meanDist: Number(avg((r) => r.state.stats.distanceTraveled).toFixed(1)),
      meanIdleBlocked: Number(avg((r) => r.state.stats.idleOrBlockedTime).toFixed(2)),
      meanGateWait: Number(avg((r) => r.state.stats.gateWaitTime).toFixed(2)),
      maxGateWait: Number(max((r) => r.state.stats.gateWaitTime).toFixed(2)),
      meanStumble: Number(avg((r) => r.state.stats.stumbleTime).toFixed(2)),
      meanBumps: Number(avg((r) => r.state.stats.bumps).toFixed(2)),
      meanGateBlocks: Number(avg((r) => r.state.stats.gateBlocks).toFixed(2)),
      meanShortcuts: Number(avg((r) => r.state.stats.shortcutDecisions).toFixed(2)),
      meanSafeChoices: Number(avg((r) => r.state.stats.safeDecisions).toFixed(2)),
    };
    summary[policy] = stats;

    console.log(
      `${policy.padEnd(18)} | wins=${wins}/10 | time=${stats.meanElapsed}s (max ${stats.maxElapsed}s) | dist=${stats.meanDist} | dead/blocked=${stats.meanIdleBlocked}s (gateWait=${stats.meanGateWait}s, max=${stats.maxGateWait}s, stumble=${stats.meanStumble}s) | bumps=${stats.meanBumps} | choices(short/safe)=${stats.meanShortcuts}/${stats.meanSafeChoices}`
    );
  }

  // G01 Behavioral assertions
  assert.equal(summary.safe_only.wins, 10, 'Safe route must be reliably winnable on all 10 seeds');
  assert.ok(
    summary.safe_only.meanElapsed >= 55 && summary.safe_only.meanElapsed <= 78,
    `Safe route timing (${summary.safe_only.meanElapsed}s) should leave fair margin while keeping 90s timer meaningful`
  );
  assert.ok(
    summary.adaptive_decision.meanElapsed < summary.safe_only.meanElapsed - 8,
    `Adaptive route (${summary.adaptive_decision.meanElapsed}s) must meaningfully outperform Safe Boulevard (${summary.safe_only.meanElapsed}s)`
  );
  assert.ok(
    summary.smart_shortcut.meanElapsed < summary.naive_shortcut.meanElapsed,
    `Timed shortcut play (${summary.smart_shortcut.meanElapsed}s) must outperform blind naive shortcutting (${summary.naive_shortcut.meanElapsed}s)`
  );
  assert.ok(
    summary.adaptive_decision.meanIdleBlocked < summary.naive_shortcut.meanIdleBlocked - 3.0,
    `Adaptive junction reading must cut dead/blocked time substantially (${summary.adaptive_decision.meanIdleBlocked}s vs naive ${summary.naive_shortcut.meanIdleBlocked}s)`
  );
  assert.ok(
    summary.adaptive_decision.meanBumps < summary.naive_shortcut.meanBumps,
    `Adaptive play must suffer fewer sweeper bumps (${summary.adaptive_decision.meanBumps} vs naive ${summary.naive_shortcut.meanBumps})`
  );
  assert.ok(
    summary.naive_shortcut.meanGateWait < 9.0,
    `Gate wait dead-time (${summary.naive_shortcut.meanGateWait}s) must remain substantially below v1 baseline (12.79s)`
  );
  assert.ok(
    summary.naive_shortcut.meanBumps > 0 && summary.naive_shortcut.meanGateWait > 0.5,
    'Changing obstacles must create genuine hazards for careless shortcutting'
  );
  assert.ok(
    summary.adaptive_decision.meanShortcuts > 0 && summary.adaptive_decision.meanSafeChoices > 0,
    'Adaptive policy should use a genuine mix of safe and shortcut choices across seeds'
  );
  console.log('PASS: G01 behavioral trajectory invariants satisfied');
}

testSelfContainedAssets();
testResetAndDeterminism();
testChangingObstacles();
testBothRoutesAndParcels();
testTimerLossAndRestart();
runG01TrajectoryProbe();
console.log('\nALL TESTS PASSED');
