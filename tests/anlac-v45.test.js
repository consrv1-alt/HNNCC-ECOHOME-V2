import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {levelFor, awardMerit, MERIT_REWARDS} from '../assets/anlac/merit.js';

test('V4.5 merit and level system calculates tiers, progress, and level-up transitions', () => {
  const lv1 = levelFor(0);
  assert.equal(lv1.lv, 1);
  assert.equal(lv1.toNext, 50);

  const state = { points: 40, today: '2026-12-23', todayPoints: 0 };
  const res = awardMerit(state, 'incense', '2026-12-23');
  assert.equal(res.delta, MERIT_REWARDS.incense);
  assert.equal(res.leveledUp, true);
  assert.equal(res.after.lv, 2);
  assert.equal(state.points, 55);
  assert.equal(state.todayPoints, 15);

  const high = levelFor(2100);
  assert.ok(high.lv >= 9);
});

test('V4.5 wires bicycle rental, synchronized sky effects, and LV/merit HUD', () => {
  const html = readFileSync('anlac.html', 'utf8');
  const mg = readFileSync('assets/anlac/map-game.js', 'utf8');
  const light = readFileSync('assets/anlac/lighting.js', 'utf8');
  assert.ok(html.includes('id="bike-toggle"'));
  assert.ok(html.includes('id="hud-lv-pill"'));
  assert.ok(html.includes('id="merit-bar-fill"'));
  assert.match(html, /app\.js\?v=5\.5/);
  assert.match(html, /style\.css\?v=5\.5/);
  assert.match(mg, /export function toggleBike/);
  assert.match(mg, /function drawBike/);
  assert.match(light, /function drawSkyEffects/);
});
