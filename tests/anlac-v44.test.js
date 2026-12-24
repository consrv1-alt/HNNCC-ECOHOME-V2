import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {solarTimesVN, computeLighting} from '../assets/anlac/lighting.js';
import {normalizeCharacter, randomCharacter, HAIR_STYLES, ROBE_COLORS, ACCESSORIES} from '../assets/anlac/character.js';

test('V4.4 solar lighting differentiates winter vs summer sunset and applies 22:30 LED eco-dim', () => {
  const winter = solarTimesVN(355); // late Dec
  const summer = solarTimesVN(172); // late Jun
  assert.ok(winter.sunset < summer.sunset, 'Winter sunset should be earlier than summer sunset');
  assert.ok(winter.sunrise > summer.sunrise, 'Winter sunrise should be later than summer sunrise');

  const evening = computeLighting(20.0, 355);
  assert.equal(evening.streetLights, 1);
  assert.equal(evening.ledLights, 1);

  const lateNight = computeLighting(23.2, 355);
  assert.equal(lateNight.streetLights, 1);
  assert.ok(lateNight.ledLights < 0.8 && lateNight.ledLights > 0.6, 'LED should eco-dim after 22:30');
  assert.ok(lateNight.stars > 0.8);
});

test('V4.4 character customization normalizes options and wires studio UI', () => {
  const c = normalizeCharacter({ hairStyle: 'bun', hairColor: '#26201e', robeColor: '#4d8b78', accessory: 'lotus' });
  assert.equal(c.hairStyle, 'bun');
  assert.equal(c.accessory, 'lotus');
  const fallback = normalizeCharacter({ hairStyle: 'invalid', accessory: 'invalid' });
  assert.equal(fallback.hairStyle, 'default');
  assert.equal(fallback.accessory, 'none');
  const rnd = randomCharacter();
  assert.ok(HAIR_STYLES.some(x => x.id === rnd.hairStyle));
  assert.ok(ROBE_COLORS.some(x => x.id === rnd.robeColor));
  assert.ok(ACCESSORIES.some(x => x.id === rnd.accessory));

  const html = readFileSync('anlac.html', 'utf8');
  assert.ok(html.includes('id="char-preview"'));
  assert.ok(html.includes('id="char-hair-styles"'));
  assert.ok(html.includes('id="char-robe-colors"'));
  assert.match(html, /app\.js\?v=5\.5/);
  assert.match(html, /style\.css\?v=5\.5/);
});
