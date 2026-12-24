import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import handler from '../api/anlac.js';

test('V4.0 fullscreen layout integrates account HUD and 360 joystick inside stage', () => {
  const html = readFileSync('anlac.html', 'utf8');
  const stage = html.split('id="stage"')[1].split('</div></div></section></div>')[0];
  for (const id of ['cv', 'joystick', 'joy-knob', 'account-toggle', 'account-panel', 'cloud-auth', 'cloud-state', 'edit', 'remaining', 'community']) {
    assert.ok(stage.includes('id="' + id + '"'), 'Missing inside #stage: ' + id);
  }
  assert.doesNotMatch(html, /id="dpad"/);
  assert.match(html, /app\.js\?v=5\.5/);
  assert.match(html, /style\.css\?v=5\.5/);
});

test('V4.0 SQL presence RPC enforces service role, approved Google user, and 50-player cap', () => {
  const sql = readFileSync('supabase/upgrade-v4.0-anlac-presence.sql', 'utf8');
  assert.match(sql, /hnn_anlac_presence_v40/);
  assert.match(sql, /limit 50/);
  assert.match(sql, /r\.status = 'approved'/);
  assert.match(sql, /grant execute.*to service_role/);
  assert.match(sql, /revoke all.*from public, anon, authenticated/);
});

test('V4.0 presence API validates auth and forwards payload to presence RPC', async () => {
  Object.assign(process.env, {
    SUPABASE_URL: 'https://db.example',
    SUPABASE_ANON_KEY: 'anon',
    SUPABASE_SERVICE_ROLE_KEY: 'service',
    APP_ORIGIN: 'https://app.example'
  });
  const original = global.fetch;
  let called = 0;
  global.fetch = async (url, o) => {
    if (url.endsWith('/auth/v1/user')) {
      return Response.json({
        id: 'actor-1',
        email: 'user@example.com',
        email_confirmed_at: '2026-01-01',
        app_metadata: { provider: 'google' }
      });
    }
    if (url.endsWith('/hnn_anlac_presence_v40')) {
      called++;
      const b = JSON.parse(o.body);
      assert.equal(b.p_actor, 'actor-1');
      assert.equal(b.p_action, 'sync');
      assert.equal(b.p_data.zone, 'map');
      return Response.json({ ok: true, total_online: 12, players: [{ id: 'p2', name: 'An', avatar: '👩', x: 600, y: 700 }] });
    }
    throw Error(url);
  };
  async function call(action, data, auth = true) {
    let status, body;
    await handler(
      { method: 'POST', headers: { origin: 'https://app.example', ...(auth ? { authorization: 'Bearer user' } : {}) }, body: { action, data } },
      { setHeader() {}, status(x) { status = x; return this; }, json(x) { body = x; } }
    );
    return { status, body };
  }
  try {
    assert.equal((await call('presence_sync', { x: 505, y: 770 }, false)).status, 401);
    const res = await call('presence_sync', { name: 'Cư dân', avatar: '👨', x: 505, y: 770, zone: 'map' });
    assert.equal(res.status, 200);
    assert.equal(res.body.total_online, 12);
    assert.equal(called, 1);
  } finally {
    global.fetch = original;
  }
});
