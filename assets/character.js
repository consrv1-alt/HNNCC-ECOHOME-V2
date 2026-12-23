// V4.4: Tùy chỉnh nhân vật chuyên nghiệp (kiểu tóc, màu tóc, trang phục, phụ kiện) + lưu localStorage.
const STORAGE_KEY = 'anlac-char-v44';

export const HAIR_STYLES = [
  { id: 'default', label: 'Mặc định' },
  { id: 'short', label: 'Ngắn gọn' },
  { id: 'bun', label: 'Búi cao' },
  { id: 'long', label: 'Dài mượt' },
  { id: 'bob', label: 'Tóc bob' },
  { id: 'curly', label: 'Xoăn nhẹ' }
];

export const HAIR_COLORS = [
  { id: 'auto', label: 'Theo mẫu', hex: '' },
  { id: '#26201e', label: 'Đen tuyền', hex: '#26201e' },
  { id: '#4a2f27', label: 'Nâu hạt dẻ', hex: '#4a2f27' },
  { id: '#7a5238', label: 'Nâu trà', hex: '#7a5238' },
  { id: '#c8c8c5', label: 'Bạc hiền', hex: '#c8c8c5' },
  { id: '#6e2c26', label: 'Nâu đỏ', hex: '#6e2c26' },
  { id: '#253244', label: 'Xanh đen', hex: '#253244' }
];

export const ROBE_COLORS = [
  { id: 'auto', label: 'Theo mẫu', hex: '' },
  { id: '#5a7fa8', label: 'Lam thiền', hex: '#5a7fa8' },
  { id: '#4d8b78', label: 'Ngọc An Lạc', hex: '#4d8b78' },
  { id: '#8a6b4f', label: 'Nâu đất', hex: '#8a6b4f' },
  { id: '#d8d5cc', label: 'Trắng ngà', hex: '#d8d5cc' },
  { id: '#d49a3a', label: 'Vàng mật', hex: '#d49a3a' },
  { id: '#dc7f96', label: 'Hồng sen', hex: '#dc7f96' },
  { id: '#856494', label: 'Tím Huế', hex: '#856494' },
  { id: '#a83c3c', label: 'Đỏ lễ hội', hex: '#a83c3c' }
];

export const ACCESSORIES = [
  { id: 'none', label: 'Không' },
  { id: 'lotus', label: '🪷 Hoa sen' },
  { id: 'hat', label: '👒 Nón lá' },
  { id: 'glasses', label: '👓 Kính tròn' },
  { id: 'beads', label: '📿 Tràng hạt' },
  { id: 'scarf', label: '🧣 Khăn nhẹ' }
];

export function defaultCharacter() {
  return { hairStyle: 'default', hairColor: 'auto', robeColor: 'auto', accessory: 'none' };
}

export function normalizeCharacter(input) {
  const d = defaultCharacter();
  if (!input || typeof input !== 'object') return d;
  return {
    hairStyle: HAIR_STYLES.some(x => x.id === input.hairStyle) ? input.hairStyle : d.hairStyle,
    hairColor: HAIR_COLORS.some(x => x.id === input.hairColor) ? input.hairColor : d.hairColor,
    robeColor: ROBE_COLORS.some(x => x.id === input.robeColor) ? input.robeColor : d.robeColor,
    accessory: ACCESSORIES.some(x => x.id === input.accessory) ? input.accessory : d.accessory
  };
}

export function loadCharacter() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return normalizeCharacter(JSON.parse(raw));
  } catch {}
  return defaultCharacter();
}

export function saveCharacter(look) {
  const clean = normalizeCharacter(look);
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(clean)); } catch {}
  return clean;
}

export function randomCharacter() {
  const pick = arr => arr[Math.floor(Math.random() * arr.length)].id;
  return normalizeCharacter({
    hairStyle: pick(HAIR_STYLES),
    hairColor: pick(HAIR_COLORS.slice(1)),
    robeColor: pick(ROBE_COLORS.slice(1)),
    accessory: pick(ACCESSORIES)
  });
}
