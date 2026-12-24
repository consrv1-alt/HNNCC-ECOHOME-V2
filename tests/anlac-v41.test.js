import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

test('V4.1 includes animated welcome banner inside stage and bumps assets to v=4.1', () => {
  const html = readFileSync('anlac.html', 'utf8');
  const stage = html.split('id="stage"')[1].split('</div></div></section></div>')[0];
  for (const id of ['welcome-banner', 'welcome-avatar', 'welcome-title', 'welcome-sub', 'welcome-close']) {
    assert.ok(stage.includes('id="' + id + '"'), 'Missing in stage: ' + id);
  }
  assert.match(html, /app\.js\?v=5\.5/);
  assert.match(html, /style\.css\?v=5\.5/);
});

test('V4.1 renders seated character on hall scene with 3-bow realistic worship animation', () => {
  const hall = readFileSync('assets/anlac/hall.js', 'utf8');
  const seats = readFileSync('assets/anlac/hall-seats.js', 'utf8');
  assert.match(hall, /function seatProjection/);
  assert.match(hall, /function drawSceneCushion/);
  assert.match(hall, /function drawHallWorshipper/);
  assert.match(hall, /Vái thứ/);
  assert.match(seats, /onPray/);
  assert.match(seats, /onChange/);
});
