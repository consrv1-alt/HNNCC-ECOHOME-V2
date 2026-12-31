export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store, max-age=0');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, X-Admin-Pass');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  const supabaseUrl = (process.env.SUPABASE_URL || '').replace(/\/+$/, '');
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
  const anonKey = process.env.SUPABASE_ANON_KEY || serviceKey;

  if (!supabaseUrl || !serviceKey) {
    return res.status(500).json({
      error: 'Thiếu biến môi trường SUPABASE_URL hoặc SUPABASE_SERVICE_ROLE_KEY trên Vercel'
    });
  }

  const tableUrl = `${supabaseUrl}/rest/v1/tatnien_2027_state`;

  // GET: Đọc dữ liệu công khai từ Supabase
  if (req.method === 'GET') {
    try {
      const r = await fetch(`${tableUrl}?id=eq.main&select=payload,updated_at`, {
        headers: {
          apikey: anonKey,
          Authorization: `Bearer ${anonKey}`
        }
      });
      if (!r.ok) {
        const txt = await r.text();
        return res.status(500).json({ error: `Lỗi đọc Supabase (${r.status}): ${txt}` });
      }
      const rows = await r.json();
      const row = Array.isArray(rows) && rows[0] ? rows[0] : null;
      const payload = (row && row.payload) || {};
      return res.status(200).json({
        updated_at: (row && row.updated_at) || payload.updated_at || null,
        config: payload.config || null,
        sponsors: Array.isArray(payload.sponsors) ? payload.sponsors : [],
        participants: Array.isArray(payload.participants) ? payload.participants : []
      });
    } catch (err) {
      return res.status(500).json({ error: err.message || 'Không thể kết nối Supabase' });
    }
  }

  // POST: Lưu dữ liệu từ Admin lên Supabase
  if (req.method === 'POST') {
    try {
      const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
      const expectedPass = process.env.TATNIEN_ADMIN_PASS || 'ecohome2027';
      const providedPass = String(req.headers['x-admin-pass'] || body.admin_pass || '').trim();

      if (providedPass !== expectedPass) {
        return res.status(401).json({ error: 'Mật khẩu quản trị không đúng (không được phép ghi Supabase)' });
      }

      const payload = body.payload || body.data || {};
      const nowIso = new Date().toISOString();
      const cleanPayload = {
        updated_at: nowIso,
        config: payload.config || {},
        sponsors: Array.isArray(payload.sponsors) ? payload.sponsors : [],
        participants: Array.isArray(payload.participants) ? payload.participants : []
      };

      const r = await fetch(`${tableUrl}?on_conflict=id`, {
        method: 'POST',
        headers: {
          apikey: serviceKey,
          Authorization: `Bearer ${serviceKey}`,
          'Content-Type': 'application/json',
          Prefer: 'resolution=merge-duplicates,return=representation'
        },
        body: JSON.stringify({
          id: 'main',
          payload: cleanPayload,
          updated_at: nowIso
        })
      });

      if (!r.ok) {
        const txt = await r.text();
        return res.status(500).json({ error: `Lỗi ghi Supabase (${r.status}): ${txt}` });
      }

      return res.status(200).json({ ok: true, updated_at: nowIso });
    } catch (err) {
      return res.status(500).json({ error: err.message || 'Không thể lưu dữ liệu lên Supabase' });
    }
  }

  return res.status(405).json({ error: 'Method not allowed' });
}
