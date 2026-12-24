import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {computeLighting, resolveLighting, STREET_LAMPS, solarTimesVN} from '../assets/anlac/lighting.js';

test('V4.2 real-time lighting turns on apartment LEDs and street lights automatically at dusk/night', () => {
  const noon = computeLighting(12.0);
  assert.equal(noon.phase, 'day');
  assert.equal(noon.lights, 0);
  assert.equal(noon.night, 0);

  const dusk = computeLighting(solarTimesVN().sunset);
  assert.equal(dusk.phase, 'dusk');
  assert.ok(dusk.lights > 0 && dusk.lights < 1);
  assert.ok(dusk.sunset > 0.2);

  const evening = computeLighting(19.5);
  assert.equal(evening.phase, 'night');
  assert.equal(evening.lights, 1);
  assert.ok(evening.night > 0.5);

  const dawn = computeLighting(solarTimesVN().sunrise);
  assert.equal(dawn.phase, 'dawn');
  assert.ok(dawn.lights > 0 && dawn.lights < 1);

  assert.equal(resolveLighting('night').lights, 1);
  assert.equal(resolveLighting('day').lights, 0);
  assert.ok(STREET_LAMPS.length >= 20);
});

test('V4.2 wires lighting module and time-mode pill into HTML and map-game', () => {
  const html = readFileSync('anlac.html', 'utf8');
  const mg = readFileSync('assets/anlac/map-game.js', 'utf8');
  assert.ok(html.includes('id="time-mode"'));
  assert.match(html, /app\.js\?v=5\.5/);
  assert.match(html, /style\.css\?v=5\.5/);
  assert.match(mg, /lighting\.js\?v=5\.5/);
  assert.match(mg, /drawStreetPosts/);
  assert.match(mg, /drawAtmosphereAndLights/);
});
