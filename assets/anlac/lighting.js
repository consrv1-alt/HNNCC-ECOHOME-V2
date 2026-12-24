import {at,WORLD_W,WORLD_H,fishingPoint,IS_PORTRAIT} from './map-layout.js?v=5.5';
// V4.7: Hiệu ứng trời sáng - tối chân thực theo thời gian thực (giờ Việt Nam UTC+7)
// + Tự động lên đèn lung linh buổi tối (LED viền, cửa sổ căn hộ, dây đèn nháy, đèn đường, đèn lồng, đom đóm & mặt hồ lấp lánh).
const clamp01 = v => Math.max(0, Math.min(1, v));
const lerp = (a, b, t) => a + (b - a) * clamp01(t);
const smooth = (a, b, x) => {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const lerpRgb = (c1, c2, t) => [
  Math.round(lerp(c1[0], c2[0], t)),
  Math.round(lerp(c1[1], c2[1], t)),
  Math.round(lerp(c1[2], c2[2], t))
];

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

// Lịch mặt trời thực tế tại Quy Nhơn / Việt Nam (13.78°N, UTC+7)
export function solarTimesVN(dayOfYear = 355) {
  const rad = ((dayOfYear - 172) / 365) * Math.PI * 2;
  const season = Math.cos(rad);
  const sunrise = 5.70 - 0.40 * season; // ~05:18 (hè) -> ~06:06 (đông)
  const sunset = 17.82 + 0.45 * season; // ~17:22 (đông) -> ~18:16 (hè)
  const fmt = h => {
    const hh = Math.floor(h);
    const mm = Math.round((h - hh) * 60);
    return String(hh + Math.floor(mm / 60)).padStart(2, '0') + ':' + String(mm % 60).padStart(2, '0');
  };
  return { sunrise, sunset, sunriseText: fmt(sunrise), sunsetText: fmt(sunset) };
}

// Tính toán màu sắc bầu trời, độ sáng thực tế và cường độ đèn theo từng phút trong ngày
export function computeLighting(h, dayOfYear = 355) {
  h = ((h % 24) + 24) % 24;
  const solar = solarTimesVN(dayOfYear);
  const sr = solar.sunrise, ss = solar.sunset;
  const noon = (sr + ss) / 2;

  // Các mốc màu nhân (multiply) giúp bản đồ chuyển tối/sáng tự nhiên như ánh sáng thật
  // [hour, [r,g,b] multiply, [r,g,b,a] skyGlow, nightAmt, sunsetAmt, dawnAmt, starsAmt]
  const stops = [
    [0.0,       [58, 74, 118],   [18, 32, 74, 0.34],   0.72, 0.00, 0.00, 0.98],
    [sr - 1.1,  [66, 84, 130],   [26, 44, 92, 0.32],   0.66, 0.00, 0.05, 0.88],
    [sr - 0.35, [132, 128, 168], [255, 162, 118, 0.32],0.32, 0.00, 0.36, 0.30],
    [sr + 0.25, [238, 212, 184], [255, 214, 152, 0.26],0.06, 0.00, 0.30, 0.00],
    [sr + 1.15, [255, 252, 244], [255, 246, 220, 0.10],0.00, 0.00, 0.04, 0.00],
    [noon - .35,[255, 255, 255], [255, 255, 245, 0.06],0.00, 0.00, 0.00, 0.00],
    [noon + .55,[255, 255, 255], [255, 255, 245, 0.06],0.00, 0.00, 0.00, 0.00],
    [ss - 1.25, [255, 246, 224], [255, 224, 166, 0.14],0.00, 0.12, 0.00, 0.00],
    [ss - 0.30, [242, 186, 154], [255, 138, 76, 0.38], 0.14, 0.46, 0.00, 0.05],
    [ss + 0.25, [124, 112, 162], [186, 94, 136, 0.30], 0.46, 0.28, 0.00, 0.48],
    [ss + 0.90, [70, 88, 136],   [24, 42, 88, 0.32],   0.64, 0.00, 0.00, 0.88],
    [22.5,      [58, 74, 118],   [18, 32, 74, 0.34],   0.70, 0.00, 0.00, 0.96],
    [24.0,      [58, 74, 118],   [18, 32, 74, 0.34],   0.72, 0.00, 0.00, 0.98]
  ];

  let s0 = stops[0], s1 = stops[stops.length - 1];
  for (let i = 0; i < stops.length - 1; i++) {
    if (h >= stops[i][0] && h <= stops[i + 1][0]) {
      s0 = stops[i]; s1 = stops[i + 1]; break;
    }
  }
  const span = Math.max(0.001, s1[0] - s0[0]);
  const f = clamp01((h - s0[0]) / span);
  const ambientRgb = lerpRgb(s0[1], s1[1], f);
  const glowRgb = lerpRgb(s0[2], s1[2], f);
  const glowAlpha = lerp(s0[2][3], s1[2][3], f);
  const night = lerp(s0[3], s1[3], f);
  const sunset = lerp(s0[4], s1[4], f);
  const dawn = lerp(s0[5], s1[5], f);
  const stars = lerp(s0[6], s1[6], f);

  // Lịch bật đèn tự động chuẩn thực tế: đèn bật mượt khi chiều tối & tắt lúc bình minh
  const streetLights = h < noon ? 1-smooth(sr-.25,sr+.18,h) : smooth(ss-.32,ss+.24,h);
  const lateDim = h < noon ? .78 : 1-.22*smooth(22.5,23,h);
  const ledLights = lateDim * (h < noon ? 1-smooth(sr-.35,sr+.08,h) : smooth(ss-.22,ss+.20,h));

  let phase = 'day', label = 'Ban ngày', icon = '☀️';
  if (h >= sr - 0.75 && h < sr + 0.75) { phase = 'dawn'; label = 'Bình minh'; icon = '🌅'; }
  else if (h >= sr + 0.75 && h < ss - 0.75) { phase = 'day'; label = 'Ban ngày'; icon = '☀️'; }
  else if (h >= ss - 0.75 && h < ss + 0.65) { phase = 'dusk'; label = 'Chiều tối'; icon = '🌇'; }
  else {
    const isLate = h >= 22.75 || h < 4.75;
    phase = 'night'; label = isLate ? 'Đêm khuya' : 'Đêm lung linh'; icon = isLate ? '🌌' : '🌙';
  }

  // Vị trí mặt trời (0..1 từ bình minh đến hoàng hôn)
  const sunProgress = (h >= sr && h <= ss) ? (h - sr) / (ss - sr) : -1;
  const lights = Math.max(streetLights, ledLights);

  return {
    phase, label, icon, night, sunset, dawn, stars,
    ambientRgb, glowRgb, glowAlpha, sunProgress,
    lights, streetLights, ledLights,
    sunriseText: solar.sunriseText, sunsetText: solar.sunsetText
  };
}

export const LIGHTING_MODES = ['auto', 'dawn', 'day', 'dusk', 'night'];

export function resolveLighting(mode = 'auto', now = new Date()) {
  const clk = vnClock(now);
  const solar = solarTimesVN(clk.dayOfYear);
  const sampleHour = mode === 'dawn' ? solar.sunrise + 0.05
    : mode === 'day' ? 11.2
    : mode === 'dusk' ? solar.sunset - 0.08
    : mode === 'night' ? 20.5
    : clk.fractional;
  return { ...computeLighting(sampleHour, clk.dayOfYear), mode, hhmm: clk.hhmm };
}

const LANDSCAPE_LED_STRIPS=[
 {color:'#ffe082',width:3,chase:true,points:[[508,305],[508,220],[552,203],[685,294],[685,390]].map(p=>at(...p))},
 {color:'#7ef2d4',width:2.2,chase:false,points:[[601,273],[601,170],[831,135],[894,153],[894,253]].map(p=>at(...p))},
 {color:'#ffd875',width:2.6,chase:true,points:[[959,383],[959,265],[1000,257],[1097,305],[1097,406]].map(p=>at(...p))},
 {color:'#ffedbc',width:1.8,chase:false,points:[[182,364],[182,305],[243,214],[302,140],[354,214],[409,292],[409,364]].map(p=>at(...p))}
];
export const DEFAULT_LED_STRIPS=IS_PORTRAIT?[
 {color:'#ffe082',width:2.5,chase:true,points:[[280,414],[390,382],[522,356],[522,498]]},
 {color:'#7ef2d4',width:2.2,chase:false,points:[[183,485],[183,454],[231,455],[335,515],[335,642]]},
 {color:'#ffd875',width:2.6,chase:true,points:[[512,451],[564,436],[724,546],[724,688]]},
 {color:'#ffedbc',width:1.8,chase:false,points:[[127,917],[127,853],[174,812],[212,779],[259,820],[299,861],[299,917]]}
]:LANDSCAPE_LED_STRIPS;
export const STREET_LAMPS=(IS_PORTRAIT?[[99,936],[365,1057],[416,955],[580,954],[593,1069],[643,882],[700,852],[741,814],[903,822],[945,731],[919,554],[840,516],[662,465],[614,410],[481,398],[284,363],[150,426],[90,550],[72,640],[840,1085]]:[[522,765],[604,640],[720,623],[887,627],[1069,643],[1223,659],[1451,607],[972,766],[1259,770],[338,565],[214,770],[1460,760],[1103,766],[78,227],[1577,273],[522,831],[1090,834],[415,747],[974,695],[1551,584],[1428,416]]).map((p,i)=>[...at(...p),i%2?1:-1]);
const FAIRY_STRINGS=(IS_PORTRAIT?[[[444,870],[541,870]],[[496,331],[612,331]],[[144,1040],[321,1040]]]:[[[756,542],[860,542]],[[1162,305],[1243,305]],[[188,614],[338,614]]]).map(([a,b])=>{const [x1,y1]=at(...a),[x2,y2]=at(...b);return {x1,y1,x2,y2,sag:13,bulbs:9}});
const TEMPLE_LANTERNS=(IS_PORTRAIT?[[498,318],[605,318],[420,307],[173,929],[253,929]]:[[1175,214],[1353,214],[1157,325],[1223,325],[1089,218],[273,383],[344,383]]).map(p=>at(...p));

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
  g.globalAlpha = a * 0.25;
  g.lineWidth = w * 5.6;
  trace(); g.stroke();

  g.globalAlpha = a * 0.60;
  g.lineWidth = w * 2.4;
  trace(); g.stroke();

  g.strokeStyle = '#fffef2';
  g.globalAlpha = a * 0.98;
  g.lineWidth = Math.max(1.2, w * 0.85);
  trace(); g.stroke();

  const metrics = polylineMetrics(pts);
  if (metrics.total > 12) {
    const step = 18;
    const count = Math.min(90, Math.floor(metrics.total / step));
    for (let k = 0; k <= count; k++) {
      const p = pointAtDistance(metrics, k * step);
      if (!p) continue;
      const tw = 0.62 + 0.38 * Math.sin(t * 3.6 + k * 0.68 + index);
      g.fillStyle = '#fffef4';
      g.globalAlpha = a * 0.78 * tw;
      g.beginPath(); g.arc(p[0], p[1], Math.max(1.1, w * 0.45), 0, 7); g.fill();
    }

    if (strip.chase !== false) {
      const speed = 140;
      for (const offset of [0, metrics.total * 0.5]) {
        const p = pointAtDistance(metrics, t * speed + index * 73 + offset);
        if (!p) continue;
        const spark = g.createRadialGradient(p[0], p[1], 0, p[0], p[1], w * 7.2);
        spark.addColorStop(0, `rgba(255, 255, 245, ${a})`);
        spark.addColorStop(0.4, color);
        spark.addColorStop(1, 'rgba(255, 210, 100, 0)');
        g.globalAlpha = a * 0.94;
        g.fillStyle = spark;
        g.beginPath(); g.arc(p[0], p[1], w * 7.2, 0, 7); g.fill();
      }
    }
  }
  g.restore();
}

export function drawStreetPosts(g, streetLights, t) {
  for (let i = 0; i < STREET_LAMPS.length; i++) {
    const [x, y, dir] = STREET_LAMPS[i];
    const arm = dir * 10;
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
      ? `rgba(255, 242, 178, ${Math.min(1, 0.45 + relay * 0.55 * pulse)})`
      : '#e7efe9';
    g.beginPath(); g.arc(lx, ly, 3.8, 0, 7); g.fill();
    g.restore();
  }
}

function drawSkyEffects(g, state, t) {
  const { phase, night, sunset, dawn, stars = 0, sunProgress = -1 } = state;

  // 1. Vầng mặt trời tự nhiên di chuyển theo cung ngày (đông -> tây)
  if (sunProgress >= 0 && sunProgress <= 1) {
    const sx = lerp(WORLD_W*.90, WORLD_W*.10, sunProgress);
    const sy = 150 - Math.sin(sunProgress * Math.PI) * 108;
    const isGolden = sunProgress < 0.16 || sunProgress > 0.84;
    g.save();
    g.globalCompositeOperation = 'screen';
    const sunRad = isGolden ? 150 : 95;
    const sunGrad = g.createRadialGradient(sx, sy, 8, sx, sy, sunRad);
    sunGrad.addColorStop(0, isGolden ? 'rgba(255, 232, 172, 0.52)' : 'rgba(255, 252, 235, 0.34)');
    sunGrad.addColorStop(0.45, isGolden ? 'rgba(255, 166, 92, 0.24)' : 'rgba(255, 244, 200, 0.12)');
    sunGrad.addColorStop(1, 'rgba(255, 220, 140, 0)');
    g.fillStyle = sunGrad;
    g.beginPath(); g.arc(sx, sy, sunRad, 0, 7); g.fill();
    g.restore();
  }

  // 2. Mây mềm trôi nhẹ (tự đổi sắc theo nắng sớm / trưa / hoàng hôn)
  if (night < 0.52) {
    g.save();
    const cloudAlpha = Math.max(0, (1 - night * 1.45) * 0.25);
    const cloudColor = sunset > 0.1
      ? `rgba(255, 198, 168, ${cloudAlpha})`
      : dawn > 0.1
      ? `rgba(255, 232, 196, ${cloudAlpha})`
      : `rgba(255, 255, 255, ${cloudAlpha})`;
    g.fillStyle = cloudColor;
    for (let i = 0; i < 6; i++) {
      const cx = ((i * 340 + t * (9 + (i % 3) * 3)) % (WORLD_W+248)) - 120;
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

  // 3. Tia nắng sớm (Bình minh) hoặc nắng chiều ấm (Hoàng hôn)
  if (dawn > 0.05 || sunset > 0.05) {
    g.save();
    g.globalCompositeOperation = 'lighter';
    const rayAlpha = Math.max(dawn, sunset) * 0.24;
    const isDawn = dawn >= sunset;
    const originX = isDawn ? WORLD_W*.93 : WORLD_W*.07;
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

  // 4. Đàn chim bay lượn nhẹ lúc bình minh & chiều tối
  if (phase === 'dawn' || phase === 'dusk') {
    g.save();
    g.strokeStyle = phase === 'dawn' ? 'rgba(62, 52, 46, 0.55)' : 'rgba(48, 28, 36, 0.55)';
    g.lineWidth = 1.8;
    g.lineCap = 'round';
    for (let i = 0; i < 5; i++) {
      const bx = ((t * 26 + i * 190) % (WORLD_W+168)) - 80;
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

  // 5. Trăng lưỡi liềm & bầu trời sao lấp lánh ban đêm
  if (stars > 0.05) {
    g.save();
    for (let i = 0; i < 38; i++) {
      const sx = (i * 193 + 67) % (WORLD_W-52) + 24;
      const sy = (i * 47 + 18) % 140 + 10;
      const tw = 0.35 + 0.65 * Math.abs(Math.sin(t * 1.8 + i * 2.1));
      g.fillStyle = `rgba(255, 250, 224, ${stars * tw * 0.9})`;
      g.beginPath(); g.arc(sx, sy, (i % 4 === 0) ? 2.0 : 1.2, 0, 7); g.fill();
    }
    const mx = WORLD_W*.885, my = 86;
    const moonGlow = g.createRadialGradient(mx, my, 6, mx, my, 76);
    moonGlow.addColorStop(0, `rgba(255, 248, 212, ${stars * 0.48})`);
    moonGlow.addColorStop(1, 'rgba(255, 240, 190, 0)');
    g.fillStyle = moonGlow;
    g.beginPath(); g.arc(mx, my, 76, 0, 7); g.fill();
    g.fillStyle = `rgba(255, 250, 220, ${stars * 0.95})`;
    g.beginPath(); g.arc(mx, my, 18, 0, 7); g.fill();
    g.fillStyle = 'rgba(14, 24, 52, 0.92)';
    g.beginPath(); g.arc(mx + 7, my - 4, 15, 0, 7); g.fill();
    g.restore();
  }
}

// Vẽ dây đèn nháy lung linh (fairy lights) giăng trên quảng trường, cổng chùa & cầu đá
function drawFairyStrings(g, alpha, t) {
  if (alpha <= 0.03) return;
  const bulbColors = ['#fff3b0', '#ffd166', '#ffefcf', '#9bf6e0', '#ffb3c6'];
  for (let si = 0; si < FAIRY_STRINGS.length; si++) {
    const s = FAIRY_STRINGS[si];
    // Dây treo mảnh
    g.save();
    g.globalCompositeOperation = 'source-over';
    g.strokeStyle = `rgba(40, 35, 32, ${alpha * 0.45})`;
    g.lineWidth = 1.1;
    g.beginPath();
    g.moveTo(s.x1, s.y1);
    g.quadraticCurveTo((s.x1 + s.x2) / 2, (s.y1 + s.y2) / 2 + s.sag, s.x2, s.y2);
    g.stroke();
    g.restore();

    // Các bóng đèn nháy lấp lánh dọc dây
    for (let b = 1; b < s.bulbs; b++) {
      const u = b / s.bulbs;
      const omt = 1 - u;
      const mx = (s.x1 + s.x2) / 2, my = (s.y1 + s.y2) / 2 + s.sag;
      const bx = omt * omt * s.x1 + 2 * omt * u * mx + u * u * s.x2;
      const by = omt * omt * s.y1 + 2 * omt * u * my + u * u * s.y2;
      const tw = 0.55 + 0.45 * Math.sin(t * 4.2 + si * 2.3 + b * 1.15);
      const col = bulbColors[(si + b) % bulbColors.length];
      const rad = 11 + tw * 5;
      const gr = g.createRadialGradient(bx, by, 0.5, bx, by, rad);
      gr.addColorStop(0, `rgba(255, 255, 245, ${alpha * tw})`);
      gr.addColorStop(0.42, col);
      gr.addColorStop(1, 'rgba(255, 210, 120, 0)');
      g.globalAlpha = alpha * (0.65 + tw * 0.35);
      g.fillStyle = gr;
      g.beginPath(); g.arc(bx, by, rad, 0, 7); g.fill();
    }
  }
  g.globalAlpha = 1;
}

export function drawAtmosphereAndLights(g, state, t, customStrips = null) {
  const {
    ambientRgb = [255, 255, 255],
    glowRgb = [255, 255, 255],
    glowAlpha = 0,
    streetLights = state.lights,
    ledLights = state.lights
  } = state;

  // 1. Phủ ánh sáng môi trường bằng hòa trộn MULTIPLY (cho cảm giác trời tối/sáng chân thực như ngoài đời)
  if (ambientRgb[0] < 254 || ambientRgb[1] < 254 || ambientRgb[2] < 254) {
    g.save();
    g.globalCompositeOperation = 'multiply';
    g.fillStyle = `rgb(${ambientRgb[0]}, ${ambientRgb[1]}, ${ambientRgb[2]})`;
    g.fillRect(0, 0, WORLD_W, WORLD_H);
    g.restore();
  }

  // 2. Lớp khí quyển chân trời (bình minh / hoàng hôn / sương đêm)
  if (glowAlpha > 0.01) {
    g.save();
    g.globalCompositeOperation = state.night > 0.4 ? 'source-over' : 'screen';
    const gr = g.createLinearGradient(0, 0, 0, WORLD_H);
    gr.addColorStop(0, `rgba(${glowRgb[0]}, ${glowRgb[1]}, ${glowRgb[2]}, ${glowAlpha})`);
    gr.addColorStop(0.6, `rgba(${glowRgb[0]}, ${glowRgb[1]}, ${glowRgb[2]}, ${glowAlpha * 0.45})`);
    gr.addColorStop(1, `rgba(${glowRgb[0]}, ${glowRgb[1]}, ${glowRgb[2]}, 0)`);
    g.fillStyle = gr;
    g.fillRect(0, 0, WORLD_W, WORLD_H);
    g.restore();
  }

  // 3. Mặt trời, mây trôi, tia nắng, đàn chim, trăng sao
  drawSkyEffects(g, state, t);

  if (streetLights <= 0.02 && ledLights <= 0.02) return;

  g.save();
  g.globalCompositeOperation = 'lighter';

  // 4. LED viền chung cư lung linh (3 lớp bloom + mắt LED + tia chạy dọc viền)
  if (ledLights > 0.02) {
    const strips = Array.isArray(customStrips) && customStrips.length ? customStrips : DEFAULT_LED_STRIPS;
    for (let i = 0; i < strips.length; i++) {
      drawLedPolyline(g, strips[i], ledLights, t, i);
    }
  }

  // 5. Đèn đường, dây đèn nháy, đèn lồng chùa, mặt hồ lấp lánh & đom đóm
  if (streetLights > 0.02) {
    for (let i = 0; i < STREET_LAMPS.length; i++) {
      const [x, y, dir] = STREET_LAMPS[i];
      const relay = clamp01((streetLights - (i % 4) * 0.06) / 0.76);
      if (relay <= 0.01) continue;
      const lx = x + dir * 10, ly = y - 37;
      const flick = 0.94 + Math.sin(t * 3.1 + i * 2.1) * 0.06;
      const a = relay * flick;

      const cone = g.createLinearGradient(lx, ly, lx, y + 18);
      cone.addColorStop(0, `rgba(255, 236, 162, ${a * 0.48})`);
      cone.addColorStop(1, 'rgba(255, 210, 100, 0)');
      g.fillStyle = cone;
      g.beginPath();
      g.moveTo(lx - 4, ly + 2);
      g.lineTo(lx + 4, ly + 2);
      g.lineTo(lx + 40, y + 18);
      g.lineTo(lx - 40, y + 18);
      g.closePath();
      g.fill();

      const bulb = g.createRadialGradient(lx, ly, 1, lx, ly, 30);
      bulb.addColorStop(0, `rgba(255, 252, 226, ${a * 0.98})`);
      bulb.addColorStop(0.4, `rgba(255, 218, 120, ${a * 0.56})`);
      bulb.addColorStop(1, 'rgba(255, 190, 70, 0)');
      g.fillStyle = bulb;
      g.beginPath(); g.arc(lx, ly, 30, 0, 7); g.fill();

      const pool = g.createRadialGradient(lx, y + 2, 2, lx, y + 2, 60);
      pool.addColorStop(0, `rgba(255, 228, 142, ${a * 0.42})`);
      pool.addColorStop(0.55, `rgba(255, 198, 96, ${a * 0.16})`);
      pool.addColorStop(1, 'rgba(255, 180, 60, 0)');
      g.fillStyle = pool;
      g.beginPath(); g.ellipse(lx, y + 2, 60, 26, 0, 0, 7); g.fill();
    }

    // Dây đèn nháy lung linh trên quảng trường, cổng chùa & cầu đá
    drawFairyStrings(g, streetLights, t);

    // Đèn lồng Chùa An Lạc, Gác chuông & Cầu đá
    for (let i = 0; i < TEMPLE_LANTERNS.length; i++) {
      const [lx, ly] = TEMPLE_LANTERNS[i];
      const rad = 58 + Math.sin(t * 2.2 + i) * 6;
      const lan = g.createRadialGradient(lx, ly, 2, lx, ly, rad);
      lan.addColorStop(0, `rgba(255, 224, 138, ${streetLights * 0.80})`);
      lan.addColorStop(0.5, `rgba(255, 152, 74, ${streetLights * 0.32})`);
      lan.addColorStop(1, 'rgba(255, 120, 40, 0)');
      g.fillStyle = lan;
      g.beginPath(); g.arc(lx, ly, rad, 0, 7); g.fill();
    }

    // Phản chiếu lung linh trên mặt hồ cá Koi
    for (let i = 0; i < 20; i++) {
      const [rx,ry]=fishingPoint(i);
      const ra = streetLights * (0.24 + 0.28 * Math.sin(t * 2.6 + i * 1.4));
      g.fillStyle = i % 3 === 0 ? `rgba(255, 248, 200, ${ra})` : `rgba(255, 218, 126, ${ra})`;
      g.beginPath(); g.ellipse(rx, ry, 16 + (i % 3) * 5, 2.3, 0, 0, 7); g.fill();
    }

    // Đom đóm & hạt sáng bokeh bay nhẹ trong không khí đêm
    for (let i = 0; i < 24; i++) {
      const fx = 620 + (i * 157) % 920 + Math.sin(t * 0.8 + i) * 30;
      const fy = 380 + (i * 93) % 430 + Math.cos(t * 1.1 + i * 1.7) * 20;
      const fa = streetLights * (0.32 + 0.62 * Math.max(0, Math.sin(t * 3.4 + i * 2.3)));
      const rad = (i % 5 === 0) ? 4.5 : 2.4;
      const fg = g.createRadialGradient(fx, fy, 0.4, fx, fy, rad * 2.6);
      fg.addColorStop(0, `rgba(255, 255, 210, ${fa})`);
      fg.addColorStop(0.5, `rgba(224, 255, 146, ${fa * 0.55})`);
      fg.addColorStop(1, 'rgba(200, 255, 120, 0)');
      g.fillStyle = fg;
      g.beginPath(); g.arc(fx, fy, rad * 2.6, 0, 7); g.fill();
    }
  }

  g.restore();
}
