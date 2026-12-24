import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {validate, validateLedStrips} from '../assets/anlac/settings.js';
import {DEFAULT_LED_STRIPS, polylineMetrics, pointAtDistance} from '../assets/anlac/lighting.js';

test('V4.3 validates custom LED polyline strips and computes exact arc-length points', () => {
  const valid = validate({
    led_strips: [{ color: '#ffe082', width: 3, chase: true, points: [[100, 200], [300, 200], [300, 400]] }]
  });
  assert.equal(valid.led_strips.length, 1);
  assert.deepEqual(valid.led_strips[0].points[1], [300, 200]);
  assert.throws(() => validateLedStrips([{ points: [[100, 200]] }]));
  assert.throws(() => validateLedStrips([{ points: [[2000, 200], [100, 200]] }]));

  const m = polylineMetrics([[0, 0], [100, 0], [100, 100]]);
  assert.equal(m.total, 200);
  assert.deepEqual(pointAtDistance(m, 50), [50, 0]);
  assert.deepEqual(pointAtDistance(m, 150), [100, 50]);
  assert.ok(DEFAULT_LED_STRIPS.length >= 3);
});

test('V4.3 integrates live LED editor and Admin LED config with v=4.3 cache busting', () => {
  const html = readFileSync('anlac.html', 'utf8');
  const mg = readFileSync('assets/anlac/map-game.js', 'utf8');
  const admin = readFileSync('assets/anlac/manage.js', 'utf8');
  assert.match(html, /app\.js\?v=5\.5/);
  assert.match(html, /style\.css\?v=5\.5/);
  assert.match(mg, /led-editor\.js\?v=5\.5/);
  assert.match(admin, /led_edit=1/);
  assert.match(admin, /led_strips/);
});
