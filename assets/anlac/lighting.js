// V4.3: Hệ thống chiếu sáng thời gian thực, LED viền chung cư chính xác theo polyline & đèn đường tự động bật chiều tối.
const clamp01 = v => Math.max(0, Math.min(1, v));
const smooth = (a, b, x) => {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};

export function vnClock(now = new Date()) {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Ho_Chi_Minh',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false
  }).formatToParts(now);
  const get = t => Number(parts.find(p => p.type === t)?.value || 0);
  const hour = get('hour') % 24, minute = get('minute'), second = get('second');
  const fractional = hour + minute / 60 + second / 3600;
  const hhmm = String(hour).padStart(2, '0') + ':' + String(minute).padStart(2, '0');
  return { hour, minute, second, fractional, hhmm };
}

export function computeLighting(h) {
  let night = 0, sunset = 0, dawn = 0, lights = 0, phase = 'day', label = 'Ban ngày', icon = '☀️';
  if (h >= 5.0 && h < 6.5) {
    phase = 'dawn'; label = 'Bình minh'; icon = '🌅';
    dawn = Math.sin(((h - 5.0) / 1.5) * Math.PI) * 0.34;
    night = (1 - smooth(5.0, 6.4, h)) * 0.56;
    lights = 1 - smooth(5.3, 6.15, h);
  } else if (h >= 6.5 && h < 16.75) {
    phase = 'day'; label = 'Ban ngày'; icon = '☀️';
  } else if (h >= 16.75 && h < 18.25) {
    phase = 'dusk'; label = 'Chiều tối'; icon = '🌇';
    sunset = Math.sin(((h - 16.75) / 1.5) * Math.PI) * 0.42;
    night = smooth(17.0, 18.25, h) * 0.58;
    lights = smooth(17.0, 17.95, h);
  } else {
    phase = 'night'; label = 'Buổi tối'; icon = '🌙';
    night = 0.58;
    lights = 1.0;
  }
  return { phase, label, icon, night, sunset, dawn, lights };
}

export const LIGHTING_MODES = ['auto', 'dusk', 'night', 'day'];

export function resolveLighting(mode = 'auto', now = new Date()) {
  const clk = vnClock(now);
  const sampleHour = mode === 'dusk' ? 17.55 : mode === 'night' ? 20.5 : mode === 'day' ? 11.0 : clk.fractional;
  return { ...computeLighting(sampleHour), mode, hhmm: clk.hhmm };
}

// Dải LED viền chung cư mặc định theo phối cảnh isometric (có thể căn chỉnh chính xác từng pixel bằng ?led_edit=1)
export const DEFAULT_LED_STRIPS = [
  // Khối tòa chính Ecohome (viền mái + 2 cạnh đứng)
  { color: '#ffe082', width: 3.0, chase: true, points: [[230, 520], [230, 148], [326, 118], [430, 144], [430, 528]] },
  // Đường nhấn mặt đứng ngang giữa tòa chính
  { color: '#7ef2d4', width: 2.2, chase: false, points: [[234, 336], [326, 314], [426, 334]] },
  // Khối tòa trái
  { color: '#ffd875', width: 2.8, chase: true, points: [[64, 510], [64, 182], [148, 158], [218, 176], [218, 514]] },
  // Khối tòa phải
  { color: '#ffd875', width: 2.6, chase: true, points: [[444, 522], [444, 214], [508, 196], [568, 216], [568, 520]] }
];

// Hệ thống 25 đèn đường bố trí dọc lối đi nội khu, quảng trường, đường lên chùa và ven hồ cá
export const STREET_LAMPS = [
  [432, 686, 1], [526, 666, -1], [562, 760, -1], [628, 692, 1],
  [704, 622, 1], [790, 560, 1], [882, 526, 1], [958, 484, 1],
  [996, 426, 1], [1020, 372, 1], [1058, 288, 1], [1116, 260, 1],
  [1168, 382, 1], [1260, 354, 0], [1352, 378, -1], [1484, 404, -1],
  [1560, 514, -1], [1554, 634, -1], [1456, 756, -1], [1312, 792, 0],
  [1146, 804, 0], [982, 788, 1], [866, 744, 1], [738, 734, 1],
  [1036, 704, -1]
];

const TEMPLE_LANTERNS = [
  [1158, 224], [1226, 224], [1077, 280], [958, 198], [1260, 348]
];

export function polylineMetrics(points) {
  const segs = [];
  let total = 0;
  for (let i = 0; i < points.length - 1; i++) {
    const [x1, y1] = points[i], [x2, y2] = points[i + 1];
    const len = Math.hypot(x2 - x1, y2 - y1);
    if (len > 0.001) {
      segs.push({ x1, y1, x2, y2, len, start: total, end: total + len });
      total += len;
    }
  }
  return { segs, total };
}

export function pointAtDistance(metrics, dist) {
  if (!metrics.segs.length || metrics.total <= 0) return null;
  const d = ((dist % metrics.total) + metrics.total) % metrics.total;
  for (const s of metrics.segs) {
    if (d <= s.end || s === metrics.segs[metrics.segs.length - 1]) {
      const f = clamp01((d - s.start) / s.len);
      return [s.x1 + (s.x2 - s.x1) * f, s.y1 + (s.y2 - s.y1) * f];
    }
  }
  return null;
}

// Vẽ dải LED viền kiến trúc 3 lớp quang học (bloom + neon body + lõi sáng) kèm chấm bóng LED & tia sáng chạy dọc viền
export function drawLedPolyline(g, strip, alpha, t, index = 0) {
  const pts = strip?.points;
  if (!Array.isArray(pts) || pts.length < 2 || alpha <= 0.01) return;
  const color = strip.color || '#ffd875';
  const w = Math.max(1.5, Math.min(6, Number(strip.width) || 2.8));
  const breathe = 0.90 + Math.sin(t * 2.0 + index * 1.4) * 0.10;
  const a = clamp01(alpha * breathe);

  const trace = () => {
    g.beginPath();
    g.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]);
  };

  g.save();
  g.lineCap = 'round';
  g.lineJoin = 'round';

  // Lớp 1: Quầng sáng bloom rộng mềm
  g.strokeStyle = color;
  g.globalAlpha = a * 0.22;
  g.lineWidth = w * 5.2;
  trace(); g.stroke();

  // Lớp 2: Quầng màu LED trung gian
  g.globalAlpha = a * 0.56;
  g.lineWidth = w * 2.3;
  trace(); g.stroke();

  // Lớp 3: Lõi dây LED trắng-vàng sắc nét
  g.strokeStyle = '#fffdf0';
  g.globalAlpha = a * 0.96;
  g.lineWidth = Math.max(1.2, w * 0.82);
  trace(); g.stroke();

  // Các điểm mắt LED (diode) li ti đều nhau dọc theo viền + tia sáng chạy (chase)
  const metrics = polylineMetrics(pts);
  if (metrics.total > 12) {
    const step = 18;
    const count = Math.min(90, Math.floor(metrics.total / step));
    for (let k = 0; k <= count; k++) {
      const p = pointAtDistance(metrics, k * step);
      if (!p) continue;
      const tw = 0.65 + 0.35 * Math.sin(t * 3.4 + k * 0.65 + index);
      g.fillStyle = '#fffef4';
      g.globalAlpha = a * 0.72 * tw;
      g.beginPath(); g.arc(p[0], p[1], Math.max(1.1, w * 0.44), 0, 7); g.fill();
    }

    if (strip.chase !== false) {
      const speed = 135; // pixel/giây
      for (const offset of [0, metrics.total * 0.5]) {
        const p = pointAtDistance(metrics, t * speed + index * 73 + offset);
        if (!p) continue;
        const spark = g.createRadialGradient(p[0], p[1], 0, p[0], p[1], w * 6.5);
        spark.addColorStop(0, `rgba(255, 255, 240, ${a})`);
        spark.addColorStop(0.4, color);
        spark.addColorStop(1, 'rgba(255, 210, 100, 0)');
        g.globalAlpha = a * 0.9;
        g.fillStyle = spark;
        g.beginPath(); g.arc(p[0], p[1], w * 6.5, 0, 7); g.fill();
      }
    }
  }

  g.restore();
}

// Vẽ cột đèn đường (hiện cả ban ngày để khung cảnh đồng bộ, ban đêm phát sáng rực rỡ)
export function drawStreetPosts(g, lights, t) {
  for (let i = 0; i < STREET_LAMPS.length; i++) {
    const [x, y, dir] = STREET_LAMPS[i];
    const arm = dir * 10;
    g.save();
    g.fillStyle = 'rgba(10, 24, 20, 0.28)';
    g.beginPath(); g.ellipse(x, y + 2, 7, 2.5, 0, 0, 7); g.fill();
    g.strokeStyle = '#243532';
    g.lineWidth = 3.2;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x, y - 34);
    if (arm !== 0) g.quadraticCurveTo(x, y - 40, x + arm, y - 38);
    g.stroke();
    const lx = x + arm, ly = y - 37;
    g.fillStyle = '#1b2b28';
    g.beginPath(); g.ellipse(lx, ly - 3, 6.5, 2.6, 0, 0, 7); g.fill();
    const pulse = 0.92 + Math.sin(t * 2.6 + i * 1.3) * 0.08;
    g.fillStyle = lights > 0.05
      ? `rgba(255, 238, 168, ${Math.min(1, 0.45 + lights * 0.55 * pulse)})`
      : '#e7efe9';
    g.beginPath(); g.arc(lx, ly, 3.6, 0, 7); g.fill();
    g.restore();
  }
}

// Vẽ lớp khí quyển theo thời gian thực + LED viền chung cư chính xác + đèn đường + đèn lồng + đom đóm
export function drawAtmosphereAndLights(g, state, t, customStrips = null) {
  const { night, sunset, dawn, lights } = state;

  if (night > 0.01) {
    const sky = g.createLinearGradient(0, 0, 0, 941);
    sky.addColorStop(0, `rgba(10, 20, 48, ${night * 0.92})`);
    sky.addColorStop(0.55, `rgba(14, 28, 56, ${night * 0.78})`);
    sky.addColorStop(1, `rgba(12, 24, 42, ${night * 0.68})`);
    g.fillStyle = sky;
    g.fillRect(0, 0, 1672, 941);
  }
  if (sunset > 0.01) {
    const dusk = g.createLinearGradient(0, 0, 0, 941);
    dusk.addColorStop(0, `rgba(240, 112, 54, ${sunset * 0.75})`);
    dusk.addColorStop(0.45, `rgba(194, 78, 92, ${sunset * 0.48})`);
    dusk.addColorStop(1, `rgba(48, 34, 78, ${sunset * 0.42})`);
    g.fillStyle = dusk;
    g.fillRect(0, 0, 1672, 941);
  }
  if (dawn > 0.01) {
    const morn = g.createLinearGradient(0, 0, 0, 941);
    morn.addColorStop(0, `rgba(255, 196, 132, ${dawn * 0.65})`);
    morn.addColorStop(1, `rgba(120, 168, 220, ${dawn * 0.28})`);
    g.fillStyle = morn;
    g.fillRect(0, 0, 1672, 941);
  }

  if (lights <= 0.02) return;

  g.save();
  g.globalCompositeOperation = 'lighter';

  // 1. LED viền chung cư chính xác theo danh sách polyline
  const strips = Array.isArray(customStrips) && customStrips.length ? customStrips : DEFAULT_LED_STRIPS;
  for (let i = 0; i < strips.length; i++) {
    drawLedPolyline(g, strips[i], lights, t, i);
  }

  // 2. Quầng sáng đèn đường & vệt chiếu xuống mặt đường
  for (let i = 0; i < STREET_LAMPS.length; i++) {
    const [x, y, dir] = STREET_LAMPS[i];
    const lx = x + dir * 10, ly = y - 37;
    const flick = 0.94 + Math.sin(t * 3.1 + i * 2.1) * 0.06;
    const a = lights * flick;

    const cone = g.createLinearGradient(lx, ly, lx, y + 18);
    cone.addColorStop(0, `rgba(255, 232, 150, ${a * 0.42})`);
    cone.addColorStop(1, 'rgba(255, 210, 100, 0)');
    g.fillStyle = cone;
    g.beginPath();
    g.moveTo(lx - 4, ly + 2);
    g.lineTo(lx + 4, ly + 2);
    g.lineTo(lx + 36, y + 18);
    g.lineTo(lx - 36, y + 18);
    g.closePath();
    g.fill();

    const bulb = g.createRadialGradient(lx, ly, 1, lx, ly, 26);
    bulb.addColorStop(0, `rgba(255, 250, 218, ${a * 0.95})`);
    bulb.addColorStop(0.4, `rgba(255, 216, 114, ${a * 0.5})`);
    bulb.addColorStop(1, 'rgba(255, 190, 70, 0)');
    g.fillStyle = bulb;
    g.beginPath(); g.arc(lx, ly, 26, 0, 7); g.fill();

    const pool = g.createRadialGradient(lx, y + 2, 2, lx, y + 2, 54);
    pool.addColorStop(0, `rgba(255, 224, 134, ${a * 0.36})`);
    pool.addColorStop(0.55, `rgba(255, 196, 92, ${a * 0.14})`);
    pool.addColorStop(1, 'rgba(255, 180, 60, 0)');
    g.fillStyle = pool;
    g.beginPath(); g.ellipse(lx, y + 2, 54, 24, 0, 0, 7); g.fill();
  }

  // 3. Đèn lồng Chùa An Lạc, Gác chuông & Cầu đá
  for (let i = 0; i < TEMPLE_LANTERNS.length; i++) {
    const [lx, ly] = TEMPLE_LANTERNS[i];
    const rad = 52 + Math.sin(t * 2.2 + i) * 5;
    const lan = g.createRadialGradient(lx, ly, 2, lx, ly, rad);
    lan.addColorStop(0, `rgba(255, 214, 120, ${lights * 0.72})`);
    lan.addColorStop(0.5, `rgba(255, 142, 68, ${lights * 0.28})`);
    lan.addColorStop(1, 'rgba(255, 120, 40, 0)');
    g.fillStyle = lan;
    g.beginPath(); g.arc(lx, ly, rad, 0, 7); g.fill();
  }

  // 4. Phản chiếu mặt hồ & đom đóm
  for (let i = 0; i < 16; i++) {
    const rx = 1105 + (i * 127) % 390;
    const ry = 485 + (i * 67) % 195;
    const ra = lights * (0.22 + 0.22 * Math.sin(t * 2.4 + i * 1.4));
    g.fillStyle = `rgba(255, 224, 132, ${ra})`;
    g.beginPath(); g.ellipse(rx, ry, 16 + (i % 3) * 5, 2.2, 0, 0, 7); g.fill();
  }
  for (let i = 0; i < 18; i++) {
    const fx = 660 + (i * 157) % 860 + Math.sin(t * 0.8 + i) * 28;
    const fy = 420 + (i * 93) % 390 + Math.cos(t * 1.1 + i * 1.7) * 18;
    const fa = lights * (0.35 + 0.55 * Math.max(0, Math.sin(t * 3.2 + i * 2.3)));
    g.fillStyle = `rgba(235, 255, 152, ${fa})`;
    g.beginPath(); g.arc(fx, fy, 2.4, 0, 7); g.fill();
  }

  g.restore();
}
