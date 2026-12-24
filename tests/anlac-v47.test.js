import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {computeLighting, resolveLighting, LIGHTING_MODES} from '../assets/anlac/lighting.js';

test('V4.7 realistic 24h multiply ambient color grading and automatic sparkling night lights', () => {
  assert.ok(LIGHTING_MODES.includes('dawn'));
  const noon = computeLighting(12.0, 355);
  assert.deepEqual(noon.ambientRgb, [255, 255, 255]);
  assert.equal(noon.lights, 0);
  assert.ok(noon.sunProgress > 0.4 && noon.sunProgress < 0.6);

  const night = computeLighting(20.5, 355);
  assert.ok(night.ambientRgb[0] < 90 && night.ambientRgb[2] > night.ambientRgb[0], 'Night tint should be deep natural blue');
  assert.equal(night.streetLights, 1);
  assert.equal(night.ledLights, 1);
  assert.ok(night.stars > 0.8);

  const dusk = resolveLighting('dusk');
  assert.ok(dusk.lights > 0.2);

  const lightSrc = readFileSync('assets/anlac/lighting.js', 'utf8');
  assert.match(lightSrc, /globalCompositeOperation = 'multiply'/);
  assert.match(lightSrc, /drawFairyStrings/);
  const html = readFileSync('anlac.html', 'utf8');
  assert.match(html, /app\.js\?v=5\.5/);
  assert.match(html, /style\.css\?v=5\.5/);
});
