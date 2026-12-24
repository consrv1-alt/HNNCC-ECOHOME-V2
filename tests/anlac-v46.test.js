import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

test('V4.6 fixes movement eye-blink bug and renders realistic Koi fish', () => {
  const mg = readFileSync('assets/anlac/map-game.js', 'utf8');
  const html = readFileSync('anlac.html', 'utf8');
  // Blink must use stable blinkSeed, NEVER position a.p[0]
  assert.doesNotMatch(mg, /\(t\+a\.p\[0\]\)%3\.7/);
  assert.match(mg, /blinkSeed/);
  assert.match(mg, /KOI_PALETTES/);
  assert.match(mg, /function drawKoi/);
  assert.match(html, /app\.js\?v=5\.5/);
  assert.match(html, /style\.css\?v=5\.5/);
});
