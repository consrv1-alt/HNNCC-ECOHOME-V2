// V4.5: Hệ thống Điểm Phước & Cấp độ (LV) tích lũy từ các hoạt động hằng ngày.
const STORAGE_KEY = 'ecohome-anlac-merit-v1';

export const MERIT_REWARDS = {
  incense: 15,
  fish: 12,
  tree: 10,
  wish: 8,
  bell: 6,
  visit: 5,
  lotus: 10,
  lotus_all: 25,
  pray: 15,
  bike: 5,
  custom: 8
};

export const LEVEL_TIERS = [
  { lv: 1, min: 0, title: 'Khách An Lạc', icon: '🌿' },
  { lv: 2, min: 50, title: 'Cư Dân Thân Thiện', icon: '🌱' },
  { lv: 3, min: 130, title: 'Người Gieo Duyên', icon: '🌼' },
  { lv: 4, min: 240, title: 'Tâm An Lạc', icon: '🪷' },
  { lv: 5, min: 400, title: 'Hộ Pháp Khu Vườn', icon: '🏮' },
  { lv: 6, min: 620, title: 'Liên Hoa Sứ Giả', icon: '✨' },
  { lv: 7, min: 900, title: 'Hiền Nhân Ecohome', icon: '🌟' },
  { lv: 8, min: 1250, title: 'Bồ Đề Đại Thiện', icon: '👑' }
];

export function levelFor(points = 0) {
  const pts = Math.max(0, Math.floor(Number(points) || 0));
  let cur = LEVEL_TIERS[0], next = LEVEL_TIERS[1] || null;
  for (let i = 0; i < LEVEL_TIERS.length; i++) {
    if (pts >= LEVEL_TIERS[i].min) {
      cur = LEVEL_TIERS[i];
      next = LEVEL_TIERS[i + 1] || null;
    }
  }
  // Cấp vô hạn sau mốc cao nhất: mỗi +400 Phước tăng 1 LV
  if (!next && pts >= cur.min + 400) {
    const extra = Math.floor((pts - cur.min) / 400);
    const baseMin = cur.min + extra * 400;
    const nextMin = baseMin + 400;
    return {
      lv: cur.lv + extra,
      title: cur.title,
      icon: cur.icon,
      points: pts,
      currentMin: baseMin,
      nextMin,
      progress: (pts - baseMin) / 400,
      toNext: nextMin - pts
    };
  }
  const span = next ? (next.min - cur.min) : 400;
  const nextMin = next ? next.min : cur.min + 400;
  return {
    lv: cur.lv,
    title: cur.title,
    icon: cur.icon,
    points: pts,
    currentMin: cur.min,
    nextMin,
    progress: Math.max(0, Math.min(1, (pts - cur.min) / span)),
    toNext: Math.max(0, nextMin - pts)
  };
}

export function estimateLegacyPoints(data) {
  if (!data?.profile) return 0;
  const inc = Number(data.profile.incense_total || 0);
  const fish = Number(data.profile.fish_total || 0);
  const days = Array.isArray(data.days) ? data.days.length : 0;
  return inc * MERIT_REWARDS.incense + fish * MERIT_REWARDS.fish + days * 10;
}

export function loadMerit(legacyData = null) {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const saved = JSON.parse(raw);
      if (saved && Number.isFinite(Number(saved.points))) {
        return { points: Math.max(0, Math.floor(Number(saved.points))), today: saved.today || '', todayPoints: Number(saved.todayPoints || 0) };
      }
    }
  } catch {}
  const initial = estimateLegacyPoints(legacyData);
  const state = { points: initial, today: '', todayPoints: 0 };
  saveMerit(state);
  return state;
}

export function saveMerit(state) {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch {}
}

export function awardMerit(state, kind, vnDayStr = '', customAmount = null) {
  const delta = customAmount !== null ? Math.max(0, Math.floor(customAmount)) : (MERIT_REWARDS[kind] || 5);
  const before = levelFor(state.points);
  state.points += delta;
  if (vnDayStr) {
    if (state.today !== vnDayStr) { state.today = vnDayStr; state.todayPoints = 0; }
    state.todayPoints += delta;
  }
  saveMerit(state);
  const after = levelFor(state.points);
  return { delta, before, after, leveledUp: after.lv > before.lv };
}
