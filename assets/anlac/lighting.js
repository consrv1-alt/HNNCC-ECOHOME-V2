// V4.4: Hệ thống chiếu sáng ban đêm chính xác theo lịch mặt trời Quy Nhơn / Việt Nam (UTC+7),
// tách riêng lịch bật đèn đường & LED viền chung cư (tự giảm công suất eco-dim sau 22:30).
const clamp01 = v => Math.max(0, Math.min(1, v));
const smooth = (a, b, x) => {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};

export function vnClock(now = new Date()) {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Ho_Chi_Minh',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false
  }).formatToParts(now);
  const get = t => Number(parts.find(p => p.type === t)?.value || 0);
  const year = get('year'), month = get('month'), day = get('day');
  const hour = get('hour') % 24, minute = get('minute'), second = get('second');
  const fractional = hour + minute / 60 + second / 3600;
  const hhmm = String(hour).padStart(2, '0') + ':' + String(minute).padStart(2, '0');
  const startOfYear = Date.UTC(year, 0, 1);
  const todayUtc = Date.UTC(year, month - 1, day);
  const dayOfYear = Math.max(1, Math.min(366, Math.floor((todayUtc - startOfYear) / 86400000) + 1));
  return { year, month, day, dayOfYear, hour, minute, second, fractional, hhmm };
}

// Tính giờ bình minh & hoàng hôn thực tế tại Quy Nhơn (13.78°N, 109.22°E, UTC+7)
export function solarTimesVN(dayOfYear = 355) {
  // Mùa đông (T12): mọc ~06:06, lặn ~17:22 | Mùa hè (T6): mọc ~05:18, lặn ~18:16
  const rad = ((dayOfYear - 172) / 365) * Math.PI * 2;
  const season = Math.cos(rad); // +1 gần hạ chí (21/6), -1 gần đông chí (21/12)
  const sunrise = 5.70 - 0.40 * season; // ~5.30 (05:18) đến ~6.10 (06:06)
  const sunset = 17.82 + 0.45 * season; // ~17.37 (17:22) đến ~18.27 (18:16)
  const fmt = h => {
    const hh = Math.floor(h);
    const mm = Math.round((h - hh) * 60);
    return String(hh + Math.floor(mm / 60)).padStart(2, '0') + ':' + String(mm % 60).padStart(2, '0');
  };
  return { sunrise, sunset, sunriseText: fmt(sunrise), sunsetText: fmt(sunset) };
}

export function computeLighting(h, dayOfYear = 355) {
  const solar = solarTimesVN(dayOfYear);
  const sr = solar.sunrise, ss = solar.sunset;
  let night = 0, sunset = 0, dawn = 0, streetLights = 0, ledLights = 0, stars = 0;
  let phase = 'day', label = 'Ban ngày', icon = '☀️';

  if (h >= sr - 0.75 && h < sr + 0.55) {
    phase = 'dawn'; label = 'Bình minh'; icon = '🌅';
    dawn = Math.sin(clamp01((h - (sr - 0.75)) / 1.3) * Math.PI) * 0.36;
    night = (1 - smooth(sr - 0.75, sr + 0.45, h)) * 0.62;
    streetLights = 1 - smooth(sr - 0.25, sr + 0.15, h);
    ledLights = (1 - smooth(sr - 0.35, sr + 0.05, h)) * 0.72;
    stars = (1 - smooth(sr - 0.75, sr - 0.1, h)) * 0.6;
  } else if (h >= sr + 0.55 && h < ss - 0.65) {
    phase = 'day'; label = 'Ban ngày'; icon = '☀️';
  } else if (h >= ss - 0.65 && h < ss + 0.65) {
    phase = 'dusk'; label = 'Chiều tối'; icon = '🌇';
    sunset = Math.sin(clamp01((h - (ss - 0.65)) / 1.3) * Math.PI) * 0.44;
    night = smooth(ss - 0.35, ss + 0.65, h) * 0.62;
    // Đèn đường bật trước hoàng hôn 15 phút, LED chung cư bật đồng bộ ngay sau đó
    streetLights = smooth(ss - 0.25, ss + 0.30, h);
    ledLights = smooth(ss - 0.15, ss + 0.25, h);
    stars = smooth(ss + 0.15, ss + 0.65, h) * 0.65;
  } else {
    const isLateNight = h >= 22.5 || h < 4.75;
    phase = 'night';
    label = isLateNight ? 'Đêm khuya' : 'Buổi tối';
    icon = isLateNight ? '🌌' : '🌙';
    night = isLateNight ? 0.64 : 0.58;
    streetLights = 1.0;
    // Chung cư giảm nhẹ độ sáng LED sau 22:30 (eco-dim 72%) giống vận hành thực tế
    ledLights = isLateNight ? 0.72 : 1.0;
    stars = isLateNight ? 0.95 : 0.75;
  }

  const lights = Math.max(streetLights, ledLights);
  return {
    phase, label, icon, night, sunset, dawn,
    lights, streetLights, ledLights, stars,
    sunriseText: solar.sunriseText, sunsetText: solar.sunsetText
  };
}

export const LIGHTING_MODES = ['auto', 'dusk', 'night', 'day'];

export function resolveLighting(mode = 'auto', now = new Date()) {
  const clk = vnClock(now);
  const solar = solarTimesVN(clk.dayOfYear);
  const sampleHour = mode === 'dusk' ? solar.sunset + 0.05
    : mode === 'night' ? 20.5
    : mode === 'day' ? 11.0
    : clk.fractional;
  return { ...computeLighting(sampleHour, clk.dayOfYear), mode, hhmm: clk.hhmm };
}

// Dải LED viền chung cư mặc định theo phối cảnh isometric (có thể căn chỉnh chuẩn pixel bằng ?led_edit=1)
export const DEFAULT_LED_STRIPS = [
  { color: '#ffe082', width: 3.0, chase: true, points: [[230, 520], [230, 148], [326, 118], [430, 144], [430, 528]] },
  { color: '#7ef2d4', width: 2.2, chase: false, points: [[234, 336], [326, 314], [426, 334]] },
  { color: '#ffd875', width: 2.8, chase: true, points: [[64, 510], [64, 182], [148, 158], [218, 176], [218, 514]] },
  { color: '#ffd875', width: 2.6, chase: true, points: [[444, 522], [444, 214], [508, 196], [568, 216], [568, 520]] }
];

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
  g.strokeStyle = color;
  g.globalAlpha = a * 0.22;
  g.lineWidth = w * 5.2;
  trace(); g.stroke();

  g.globalAlpha = a * 0.56;
  g.lineWidth = w * 2.3;
  trace(); g.stroke();

  g.strokeStyle = '#fffdf0';
  g.globalAlpha = a * 0.96;
  g.lineWidth = Math.max(1.2, w * 0.82);
  trace(); g.stroke();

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
      const speed = 135;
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

export function drawStreetPosts(g, streetLights, t) {
  for (let i = 0; i < STREET_LAMPS.length; i++) {
    const [x, y, dir] = STREET_LAMPS[i];
    const arm = dir * 10;
    // Hiệu ứng bật đèn theo cụm relay tự nhiên khi chuyển hoàng hôn
    const relay = clamp01((streetLights - (i % 4) * 0.06) / 0.76);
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
    g.fillStyle = relay > 0.05
      ? `rgba(255, 238, 168, ${Math.min(1, 0.45 + relay * 0.55 * pulse)})`
      : '#e7efe9';
    g.beginPath(); g.arc(lx, ly, 3.6, 0, 7); g.fill();
    g.restore();
  }
}

// V4.5: Hiệu ứng thiên nhiên & chiếu sáng đồng bộ thời gian thực (mây trôi, tia nắng sớm, chim bay, trăng sao, đèn đường & LED)
function drawSkyEffects(g, state, t) {
  const { phase, night, sunset, dawn, stars = 0 } = state;

  // 1. Mây mềm trôi nhẹ (ban ngày trắng trong, hoàng hôn ánh cam hồng, bình minh ánh vàng)
  if (night < 0.48) {
    g.save();
    const cloudAlpha = (1 - night * 1.4) * 0.24;
    const cloudColor = sunset > 0.1
      ? `rgba(255, 198, 168, ${cloudAlpha})`
      : dawn > 0.1
      ? `rgba(255, 232, 196, ${cloudAlpha})`
      : `rgba(255, 255, 255, ${cloudAlpha})`;
    g.fillStyle = cloudColor;
    for (let i = 0; i < 6; i++) {
      const cx = ((i * 340 + t * (9 + (i % 3) * 3)) % 1920) - 120;
      const cy = 46 + (i % 3) * 44;
      const s = 0.8 + (i % 3) * 0.25;
      g.beginPath();
      g.ellipse(cx, cy, 62 * s, 18 * s, 0, 0, 7);
      g.ellipse(cx - 32 * s, cy + 5 * s, 38 * s, 14 * s, 0, 0, 7);
      g.ellipse(cx + 34 * s, cy + 4 * s, 42 * s, 14 * s, 0, 0, 7);
      g.fill();
    }
    g.restore();
  }

  // 2. Tia nắng sớm (Bình minh) hoặc nắng chiều ấm (Hoàng hôn)
  if (dawn > 0.05 || sunset > 0.05) {
    g.save();
    g.globalCompositeOperation = 'lighter';
    const rayAlpha = Math.max(dawn, sunset) * 0.22;
    const isDawn = dawn >= sunset;
    const originX = isDawn ? 1560 : 120;
    const rayColor = isDawn ? `rgba(255, 232, 168, ${rayAlpha})` : `rgba(255, 168, 108, ${rayAlpha})`;
    for (let i = 0; i < 4; i++) {
      const spread = 160 + i * 240 + Math.sin(t * 0.4 + i) * 18;
      const grad = g.createLinearGradient(originX, 0, isDawn ? originX - spread : originX + spread, 720);
      grad.addColorStop(0, rayColor);
      grad.addColorStop(1, 'rgba(255, 200, 120, 0)');
      g.fillStyle = grad;
      g.beginPath();
      g.moveTo(originX, 0);
      g.lineTo(isDawn ? originX - spread : originX + spread, 720);
      g.lineTo(isDawn ? originX - spread - 120 : originX + spread + 120, 720);
      g.closePath();
      g.fill();
    }
    g.restore();
  }

  // 3. Đàn chim bay lượn nhẹ lúc bình minh & chiều tối
  if (phase === 'dawn' || phase === 'dusk') {
    g.save();
    g.strokeStyle = phase === 'dawn' ? 'rgba(62, 52, 46, 0.55)' : 'rgba(48, 28, 36, 0.55)';
    g.lineWidth = 1.8;
    g.lineCap = 'round';
    for (let i = 0; i < 5; i++) {
      const bx = ((t * 26 + i * 190) % 1840) - 80;
      const by = 92 + (i % 3) * 32 + Math.sin(t * 2 + i) * 8;
      const flap = Math.sin(t * 8 + i * 1.3) * 4.5;
      g.beginPath();
      g.moveTo(bx - 8, by + flap);
      g.quadraticCurveTo(bx - 3, by - 4, bx, by);
      g.quadraticCurveTo(bx + 3, by - 4, bx + 8, by + flap);
      g.stroke();
    }
    g.restore();
  }

  // 4. Trăng lưỡi liềm & sao lấp lánh ban đêm
  if (stars > 0.05) {
    g.save();
    for (let i = 0; i < 32; i++) {
      const sx = (i * 193 + 67) % 1620 + 24;
      const sy = (i * 47 + 18) % 135 + 12;
      const tw = 0.4 + 0.6 * Math.abs(Math.sin(t * 1.6 + i * 2.1));
      g.fillStyle = `rgba(255, 250, 224, ${stars * tw * 0.85})`;
      g.beginPath(); g.arc(sx, sy, (i % 3 === 0) ? 1.8 : 1.2, 0, 7); g.fill();
    }
    // Vầng trăng dịu ở góc phải trên
    const mx = 1480, my = 86;
    const moonGlow = g.createRadialGradient(mx, my, 6, mx, my, 62);
    moonGlow.addColorStop(0, `rgba(255, 246, 206, ${stars * 0.42})`);
    moonGlow.addColorStop(1, 'rgba(255, 240, 190, 0)');
    g.fillStyle = moonGlow;
    g.beginPath(); g.arc(mx, my, 62, 0, 7); g.fill();
    g.fillStyle = `rgba(255, 248, 214, ${stars * 0.92})`;
    g.beginPath(); g.arc(mx, my, 18, 0, 7); g.fill();
    g.fillStyle = 'rgba(12, 22, 48, 0.92)';
    g.beginPath(); g.arc(mx + 7, my - 4, 15, 0, 7); g.fill();
    g.restore();
  }
}

export function drawAtmosphereAndLights(g, state, t, customStrips = null) {
  const { night, sunset, dawn, streetLights = state.lights, ledLights = state.lights, stars = 0 } = state;

  if (night > 0.01) {
    const sky = g.createLinearGradient(0, 0, 0, 941);
    sky.addColorStop(0, `rgba(9, 18, 44, ${night * 0.92})`);
    sky.addColorStop(0.55, `rgba(14, 28, 56, ${night * 0.76})`);
    sky.addColorStop(1, `rgba(12, 24, 42, ${night * 0.64})`);
    g.fillStyle = sky;
    g.fillRect(0, 0, 1672, 941);
  }
  if (sunset > 0.01) {
    const dusk = g.createLinearGradient(0, 0, 0, 941);
    dusk.addColorStop(0, `rgba(242, 114, 52, ${sunset * 0.76})`);
    dusk.addColorStop(0.45, `rgba(196, 78, 92, ${sunset * 0.46})`);
    dusk.addColorStop(1, `rgba(48, 34, 78, ${sunset * 0.40})`);
    g.fillStyle = dusk;
    g.fillRect(0, 0, 1672, 941);
  }
  if (dawn > 0.01) {
    const morn = g.createLinearGradient(0, 0, 0, 941);
    morn.addColorStop(0, `rgba(255, 198, 134, ${dawn * 0.66})`);
    morn.addColorStop(1, `rgba(120, 168, 220, ${dawn * 0.28})`);
    g.fillStyle = morn;
    g.fillRect(0, 0, 1672, 941);
  }

  drawSkyEffects(g, state, t);

  if (streetLights <= 0.02 && ledLights <= 0.02) return;

  g.save();
  g.globalCompositeOperation = 'lighter';

  // 1. LED viền chung cư chính xác (theo ledLights, tự eco-dim sau 22:30)
  if (ledLights > 0.02) {
    const strips = Array.isArray(customStrips) && customStrips.length ? customStrips : DEFAULT_LED_STRIPS;
    for (let i = 0; i < strips.length; i++) {
      drawLedPolyline(g, strips[i], ledLights, t, i);
    }
  }

  // 2. Quầng sáng đèn đường theo cụm relay
  if (streetLights > 0.02) {
    for (let i = 0; i < STREET_LAMPS.length; i++) {
      const [x, y, dir] = STREET_LAMPS[i];
      const relay = clamp01((streetLights - (i % 4) * 0.06) / 0.76);
      if (relay <= 0.01) continue;
      const lx = x + dir * 10, ly = y - 37;
      const flick = 0.94 + Math.sin(t * 3.1 + i * 2.1) * 0.06;
      const a = relay * flick;

      const cone = g.createLinearGradient(lx, ly, lx, y + 18);
      cone.addColorStop(0, `rgba(255, 232, 150, ${a * 0.44})`);
      cone.addColorStop(1, 'rgba(255, 210, 100, 0)');
      g.fillStyle = cone;
      g.beginPath();
      g.moveTo(lx - 4, ly + 2);
      g.lineTo(lx + 4, ly + 2);
      g.lineTo(lx + 38, y + 18);
      g.lineTo(lx - 38, y + 18);
      g.closePath();
      g.fill();

      const bulb = g.createRadialGradient(lx, ly, 1, lx, ly, 26);
      bulb.addColorStop(0, `rgba(255, 250, 218, ${a * 0.96})`);
      bulb.addColorStop(0.4, `rgba(255, 216, 114, ${a * 0.52})`);
      bulb.addColorStop(1, 'rgba(255, 190, 70, 0)');
      g.fillStyle = bulb;
      g.beginPath(); g.arc(lx, ly, 26, 0, 7); g.fill();

      const pool = g.createRadialGradient(lx, y + 2, 2, lx, y + 2, 56);
      pool.addColorStop(0, `rgba(255, 224, 134, ${a * 0.38})`);
      pool.addColorStop(0.55, `rgba(255, 196, 92, ${a * 0.14})`);
      pool.addColorStop(1, 'rgba(255, 180, 60, 0)');
      g.fillStyle = pool;
      g.beginPath(); g.ellipse(lx, y + 2, 56, 24, 0, 0, 7); g.fill();
    }

    // 3. Đèn lồng Chùa An Lạc, Gác chuông & Cầu đá
    for (let i = 0; i < TEMPLE_LANTERNS.length; i++) {
      const [lx, ly] = TEMPLE_LANTERNS[i];
      const rad = 52 + Math.sin(t * 2.2 + i) * 5;
      const lan = g.createRadialGradient(lx, ly, 2, lx, ly, rad);
      lan.addColorStop(0, `rgba(255, 214, 120, ${streetLights * 0.74})`);
      lan.addColorStop(0.5, `rgba(255, 142, 68, ${streetLights * 0.28})`);
      lan.addColorStop(1, 'rgba(255, 120, 40, 0)');
      g.fillStyle = lan;
      g.beginPath(); g.arc(lx, ly, rad, 0, 7); g.fill();
    }

    // 4. Phản chiếu mặt hồ & đom đóm
    for (let i = 0; i < 16; i++) {
      const rx = 1105 + (i * 127) % 390;
      const ry = 485 + (i * 67) % 195;
      const ra = streetLights * (0.22 + 0.22 * Math.sin(t * 2.4 + i * 1.4));
      g.fillStyle = `rgba(255, 224, 132, ${ra})`;
      g.beginPath(); g.ellipse(rx, ry, 16 + (i % 3) * 5, 2.2, 0, 0, 7); g.fill();
    }
    for (let i = 0; i < 18; i++) {
      const fx = 660 + (i * 157) % 860 + Math.sin(t * 0.8 + i) * 28;
      const fy = 420 + (i * 93) % 390 + Math.cos(t * 1.1 + i * 1.7) * 18;
      const fa = streetLights * (0.35 + 0.55 * Math.max(0, Math.sin(t * 3.2 + i * 2.3)));
      g.fillStyle = `rgba(235, 255, 152, ${fa})`;
      g.beginPath(); g.arc(fx, fy, 2.4, 0, 7); g.fill();
    }
  }

  g.restore();
}
