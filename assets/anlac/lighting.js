// V4.2: Hệ thống chiếu sáng thời gian thực (giờ Việt Nam), LED viền chung cư & đèn đường tự động bật chiều tối.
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

// Khối chung cư Ecohome Nhơn Bình (phía trái bản đồ 1672x941) với đường viền LED kiến trúc & cửa sổ sáng
const BUILDINGS = [
  {
    name: 'NOXH-A',
    x: 68, y: 158, w: 154, h: 356,
    floors: 12, cols: 5,
    ledColor: '#ffd875',
    accentColor: '#7ef2d4',
    roofTilt: -10
  },
  {
    name: 'ECOHOME',
    x: 242, y: 122, w: 182, h: 416,
    floors: 14, cols: 6,
    ledColor: '#ffe082',
    accentColor: '#88f5d2',
    roofTilt: -6,
    crown: true
  },
  {
    name: 'NOXH-B',
    x: 440, y: 196, w: 126, h: 332,
    floors: 11, cols: 4,
    ledColor: '#ffd470',
    accentColor: '#7be8cc',
    roofTilt: 8
  }
];

// Hệ thống đèn đường bố trí dọc lối đi nội khu, quảng trường, đường lên chùa và ven hồ cá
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

function drawLedTube(g, x1, y1, x2, y2, alpha, color, width = 3.2) {
  g.save();
  g.lineCap = 'round';
  // Lớp quầng sáng LED mềm
  g.strokeStyle = color;
  g.globalAlpha = alpha * 0.28;
  g.lineWidth = width * 4.2;
  g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke();
  // Lớp viền trung gian
  g.globalAlpha = alpha * 0.62;
  g.lineWidth = width * 2.0;
  g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke();
  // Lõi LED sáng sắc nét
  g.strokeStyle = '#fff9e6';
  g.globalAlpha = alpha * 0.96;
  g.lineWidth = width * 0.85;
  g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke();
  g.restore();
}

// Vẽ cột đèn đường (hiện cả ban ngày để khung cảnh đồng bộ, ban đêm phát sáng rực rỡ)
export function drawStreetPosts(g, lights, t) {
  for (let i = 0; i < STREET_LAMPS.length; i++) {
    const [x, y, dir] = STREET_LAMPS[i];
    const arm = dir * 10;
    g.save();
    // Bóng chân cột
    g.fillStyle = 'rgba(10, 24, 20, 0.28)';
    g.beginPath(); g.ellipse(x, y + 2, 7, 2.5, 0, 0, 7); g.fill();
    // Thân cột đèn sắt cổ điển
    g.strokeStyle = '#243532';
    g.lineWidth = 3.2;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x, y - 34);
    if (arm !== 0) g.quadraticCurveTo(x, y - 40, x + arm, y - 38);
    g.stroke();
    // Chụp đèn
    const lx = x + arm, ly = y - 37;
    g.fillStyle = '#1b2b28';
    g.beginPath(); g.ellipse(lx, ly - 3, 6.5, 2.6, 0, 0, 7); g.fill();
    // Bóng đèn
    const pulse = 0.92 + Math.sin(t * 2.6 + i * 1.3) * 0.08;
    g.fillStyle = lights > 0.05
      ? `rgba(255, 238, 168, ${Math.min(1, 0.45 + lights * 0.55 * pulse)})`
      : '#e7efe9';
    g.beginPath(); g.arc(lx, ly, 3.6, 0, 7); g.fill();
    g.restore();
  }
}

// Vẽ toàn bộ lớp ánh sáng chiều tối / ban đêm, LED viền chung cư, quầng sáng đèn đường và đom đóm
export function drawAtmosphereAndLights(g, state, t) {
  const { night, sunset, dawn, lights } = state;

  // 1. Lớp phủ khí quyển theo thời gian thực (bình minh / hoàng hôn / đêm)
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

  // 2. LED viền kiến trúc chung cư Ecohome + ánh sáng cửa sổ căn hộ
  for (let bIdx = 0; bIdx < BUILDINGS.length; bIdx++) {
    const b = BUILDINGS[bIdx];
    const x1 = b.x, x2 = b.x + b.w;
    const yTopL = b.y + (b.roofTilt < 0 ? Math.abs(b.roofTilt) : 0);
    const yTopR = b.y + (b.roofTilt > 0 ? b.roofTilt : 0);
    const yBot = b.y + b.h;
    const breathe = 0.86 + Math.sin(t * 1.8 + bIdx * 1.7) * 0.14;
    const alpha = lights * breathe;

    // Quầng sáng ấm hắt ra quanh khối tòa nhà
    const bGlow = g.createRadialGradient(
      (x1 + x2) / 2, (b.y + yBot) / 2, 20,
      (x1 + x2) / 2, (b.y + yBot) / 2, Math.max(b.w, b.h) * 0.68
    );
    bGlow.addColorStop(0, `rgba(255, 212, 118, ${lights * 0.16})`);
    bGlow.addColorStop(1, 'rgba(255, 180, 70, 0)');
    g.fillStyle = bGlow;
    g.fillRect(x1 - 70, b.y - 60, b.w + 140, b.h + 110);

    // Dải LED chạy viền mái & 2 cạnh đứng tòa nhà
    drawLedTube(g, x1, yTopL, x2, yTopR, alpha, b.ledColor, 3.4);
    drawLedTube(g, x1, yTopL, x1, yBot, alpha * 0.92, b.ledColor, 2.8);
    drawLedTube(g, x2, yTopR, x2, yBot, alpha * 0.92, b.ledColor, 2.8);

    // Dải LED nhấn ngang phân tầng (tạo dáng chung cư hiện đại)
    for (const frac of [0.33, 0.67, 0.96]) {
      const ly = b.y + b.h * frac;
      drawLedTube(g, x1 + 4, ly, x2 - 4, ly, alpha * 0.65, frac > 0.9 ? b.accentColor : b.ledColor, 2.0);
    }

    // Điểm sáng LED chạy lướt dọc mái chung cư (marquee shimmer)
    const runPos = (t * 0.28 + bIdx * 0.37) % 1;
    const rx = x1 + (x2 - x1) * runPos;
    const ry = yTopL + (yTopR - yTopL) * runPos;
    const spark = g.createRadialGradient(rx, ry, 0, rx, ry, 24);
    spark.addColorStop(0, `rgba(255, 252, 224, ${lights * 0.95})`);
    spark.addColorStop(0.5, `rgba(255, 218, 120, ${lights * 0.45})`);
    spark.addColorStop(1, 'rgba(255, 200, 80, 0)');
    g.fillStyle = spark;
    g.beginPath(); g.arc(rx, ry, 24, 0, 7); g.fill();

    // Bảng LED chữ ECOHOME phát sáng dịu trên đỉnh tòa giữa
    if (b.crown) {
      g.save();
      g.font = 'bold 15px system-ui';
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.shadowColor = '#ffd86b'; g.shadowBlur = 14 * lights;
      g.fillStyle = `rgba(255, 246, 204, ${lights * 0.95})`;
      g.fillText('✦ ECOHOME ✦', (x1 + x2) / 2, Math.min(yTopL, yTopR) - 14);
      g.restore();
    }

    // Cửa sổ căn hộ sáng đèn ấm ngẫu nhiên (ổn định, không chớp loạn)
    const padX = 14, padY = 22;
    const cellW = (b.w - padX * 2) / b.cols;
    const cellH = (b.h - padY * 2) / b.floors;
    for (let fl = 0; fl < b.floors; fl++) {
      for (let col = 0; col < b.cols; col++) {
        const seed = (bIdx + 1) * 97 + fl * 31 + col * 17;
        if ((seed % 11) > 5) continue; // ~55% căn hộ bật đèn buổi tối
        const wx = x1 + padX + col * cellW + cellW * 0.22;
        const wy = b.y + padY + fl * cellH + cellH * 0.24;
        const ww = Math.max(6, cellW * 0.56);
        const wh = Math.max(5, cellH * 0.46);
        const warm = (seed % 3 === 0) ? '255,240,196' : (seed % 3 === 1) ? '255,214,132' : '255,228,168';
        const wAlpha = lights * (0.58 + 0.16 * Math.sin(t * 0.9 + seed));
        g.fillStyle = `rgba(${warm}, ${wAlpha})`;
        g.fillRect(wx, wy, ww, wh);
      }
    }
  }

  // 3. Quầng sáng đèn đường & vệt chiếu xuống mặt đường
  for (let i = 0; i < STREET_LAMPS.length; i++) {
    const [x, y, dir] = STREET_LAMPS[i];
    const lx = x + dir * 10, ly = y - 37;
    const flick = 0.94 + Math.sin(t * 3.1 + i * 2.1) * 0.06;
    const a = lights * flick;

    // Tia sáng hình nón từ chụp đèn xuống đường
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

    // Quầng sáng tròn tại bóng đèn
    const bulb = g.createRadialGradient(lx, ly, 1, lx, ly, 26);
    bulb.addColorStop(0, `rgba(255, 250, 218, ${a * 0.95})`);
    bulb.addColorStop(0.4, `rgba(255, 216, 114, ${a * 0.5})`);
    bulb.addColorStop(1, 'rgba(255, 190, 70, 0)');
    g.fillStyle = bulb;
    g.beginPath(); g.arc(lx, ly, 26, 0, 7); g.fill();

    // Vùng sáng loang ấm trên mặt đường
    const pool = g.createRadialGradient(lx, y + 2, 2, lx, y + 2, 54);
    pool.addColorStop(0, `rgba(255, 224, 134, ${a * 0.36})`);
    pool.addColorStop(0.55, `rgba(255, 196, 92, ${a * 0.14})`);
    pool.addColorStop(1, 'rgba(255, 180, 60, 0)');
    g.fillStyle = pool;
    g.beginPath(); g.ellipse(lx, y + 2, 54, 24, 0, 0, 7); g.fill();
  }

  // 4. Đèn lồng Chùa An Lạc, Gác chuông & Cầu đá ban đêm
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

  // 5. Ánh phản chiếu lung linh trên mặt hồ cá & đom đóm bay nhẹ ban đêm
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
