import {IS_PORTRAIT} from './map-layout.js?v=5.4';
// V4.3: Công cụ căn chỉnh LED viền chung cư trực tiếp trên ảnh world.png (?led_edit=1 hoặc Shift+L)
import {DEFAULT_LED_STRIPS} from './lighting.js?v=5.4';
import {settings} from './cloud.js?v=5.4';

const LOCAL_KEY = 'anlac-led-eco-v53';
const COLORS = [
  ['#ffe082', 'Vàng ấm'],
  ['#ffd25a', 'Vàng nắng'],
  ['#fff8e1', 'Trắng ấm'],
  ['#7ef2d4', 'Xanh ngọc'],
  ['#ff9ec4', 'Hồng sen']
];

const clone = x => JSON.parse(JSON.stringify(x));

export function loadLocalLedDraft() {
  try {
    const raw = localStorage.getItem(LOCAL_KEY);
    if (!raw) return null;
    const arr = JSON.parse(raw);
    if (Array.isArray(arr) && arr.length) return arr;
  } catch {}
  return null;
}

export function getActiveLedStrips(editor) {
  if (IS_PORTRAIT) return DEFAULT_LED_STRIPS;
  if (editor?.active) return editor.strips;
  const local = loadLocalLedDraft();
  if (local) return local;
  if (settings.led_map_version==='eco-v53' && Array.isArray(settings.led_strips) && settings.led_strips.length) return settings.led_strips;
  return DEFAULT_LED_STRIPS;
}

export function createLedEditor({ canvas, onNightPreview, onStatus }) {
  const state = {
    active: false,
    strips: [],
    selected: 0,
    drag: null,
    panel: null
  };

  function seedStrips() {
    const src = loadLocalLedDraft()
      || (settings.led_map_version==='eco-v53' && Array.isArray(settings.led_strips) && settings.led_strips.length ? settings.led_strips : DEFAULT_LED_STRIPS);
    state.strips = clone(src);
    if (!state.strips.length) state.strips.push({ color: '#ffe082', width: 2.8, chase: true, points: [] });
    state.selected = Math.min(state.selected, state.strips.length - 1);
  }

  function saveDraft() {
    try {
      const valid = state.strips.filter(s => s.points.length >= 2);
      if (valid.length) localStorage.setItem(LOCAL_KEY, JSON.stringify(valid));
      else localStorage.removeItem(LOCAL_KEY);
    } catch {}
  }

  function buildPanel() {
    if (state.panel) return state.panel;
    const el = document.createElement('aside');
    el.id = 'led-editor-bar';
    el.className = 'led-editor-bar';
    el.setAttribute('aria-label', 'Căn chỉnh LED viền chung cư');
    el.innerHTML = `
      <div class="led-ed-head">
        <strong>✨ Căn chỉnh LED viền chung cư</strong>
        <button type="button" data-ed="close" aria-label="Đóng công cụ">×</button>
      </div>
      <p class="led-ed-tip">Chạm trực tiếp lên từng góc mái &amp; mép tường chung cư để chấm điểm LED. Kéo chấm tròn để tinh chỉnh chuẩn từng pixel.</p>
      <div class="led-ed-row">
        <label>Dải LED <select data-ed="strip"></select></label>
        <label>Màu <select data-ed="color">${COLORS.map(([c, l]) => `<option value="${c}">${l}</option>`).join('')}</select></label>
        <label>Độ dày <input type="range" min="1.5" max="5" step="0.3" value="2.8" data-ed="width"></label>
      </div>
      <div class="led-ed-actions">
        <button type="button" data-ed="new">+ Dải mới</button>
        <button type="button" data-ed="undo">↶ Bỏ điểm cuối</button>
        <button type="button" data-ed="del">🗑 Xóa dải</button>
        <button type="button" data-ed="copy" class="primary">📋 Sao chép mã LED</button>
        <button type="button" data-ed="reset">↺ Mặc định</button>
      </div>
      <small data-ed="info" class="led-ed-info"></small>
    `;
    document.getElementById('stage').append(el);
    state.panel = el;

    const $e = k => el.querySelector(`[data-ed="${k}"]`);
    $e('strip').onchange = () => { state.selected = Number($e('strip').value) || 0; syncPanel(); };
    $e('color').onchange = () => { const cur = state.strips[state.selected]; if (cur) { cur.color = $e('color').value; saveDraft(); } };
    $e('width').oninput = () => { const cur = state.strips[state.selected]; if (cur) { cur.width = Number($e('width').value); saveDraft(); } };
    $e('new').onclick = () => {
      state.strips.push({ color: $e('color').value || '#ffe082', width: Number($e('width').value) || 2.8, chase: true, points: [] });
      state.selected = state.strips.length - 1;
      syncPanel();
      onStatus?.('Đã thêm dải LED mới. Chạm lên mép chung cư để chấm các điểm nối.');
    };
    $e('undo').onclick = () => {
      const cur = state.strips[state.selected];
      if (cur?.points.length) { cur.points.pop(); saveDraft(); syncPanel(); }
    };
    $e('del').onclick = () => {
      if (state.strips.length <= 1) { state.strips[0].points = []; }
      else { state.strips.splice(state.selected, 1); state.selected = Math.max(0, state.selected - 1); }
      saveDraft(); syncPanel();
    };
    $e('reset').onclick = () => {
      try { localStorage.removeItem(LOCAL_KEY); } catch {}
      state.strips = clone(DEFAULT_LED_STRIPS);
      state.selected = 0;
      syncPanel();
      onStatus?.('Đã khôi phục dải LED mặc định.');
    };
    $e('copy').onclick = async () => {
      const valid = state.strips.filter(s => s.points.length >= 2);
      const json = JSON.stringify(valid);
      saveDraft();
      try {
        await navigator.clipboard.writeText(json);
        $e('info').textContent = `Đã sao chép ${valid.length} dải LED! Dán vào Admin → Quản trị An Lạc → LED viền chung cư → Lưu & áp dụng.`;
        onStatus?.('Đã sao chép cấu hình LED chuẩn! Dán vào trang Admin để áp dụng cho toàn bộ cư dân.');
      } catch {
        prompt('Sao chép mã LED bên dưới rồi dán vào Admin → Quản trị An Lạc:', json);
      }
    };
    $e('close').onclick = () => close();
    return el;
  }

  function syncPanel() {
    if (!state.panel) return;
    const $e = k => state.panel.querySelector(`[data-ed="${k}"]`);
    const sel = $e('strip');
    sel.replaceChildren(...state.strips.map((s, i) => Object.assign(document.createElement('option'), {
      value: String(i),
      textContent: `Dải ${i + 1} (${s.points.length} điểm)`
    })));
    sel.value = String(state.selected);
    const cur = state.strips[state.selected];
    if (cur) {
      $e('color').value = COLORS.some(([c]) => c === cur.color) ? cur.color : '#ffe082';
      $e('width').value = String(cur.width || 2.8);
    }
    $e('info').textContent = `Đang chọn Dải ${state.selected + 1} (${cur?.points.length || 0} điểm). Bản nháp tự lưu trên máy để xem ngay.`;
  }

  function open() {
    if(IS_PORTRAIT){onStatus?.("Căn LED tùy chỉnh trên bản đồ ngang (?map=landscape).");return;}
    seedStrips();
    state.active = true;
    buildPanel().hidden = false;
    syncPanel();
    onNightPreview?.();
    onStatus?.('Chế độ Căn chỉnh LED: Chạm mép tòa chung cư để chấm điểm, kéo chấm tròn để chỉnh chuẩn xác.');
  }

  function close() {
    state.active = false;
    state.drag = null;
    if (state.panel) state.panel.hidden = true;
    saveDraft();
    onStatus?.('Đã lưu tạm cấu hình LED viền chung cư trên thiết bị.');
  }

  function toggle() { state.active ? close() : open(); }

  function scenePoint(e) {
    if (!canvas.toScene) return null;
    const r = canvas.getBoundingClientRect();
    const [x, y] = canvas.toScene(e.clientX - r.left, e.clientY - r.top);
    return [Math.max(0, Math.min(1672, Math.round(x))), Math.max(0, Math.min(854, Math.round(y)))];
  }

  function handlePointerDown(e) {
    if (!state.active || e.button !== 0) return false;
    const p = scenePoint(e);
    if (!p) return false;
    // Kiểm tra xem có chạm vào chấm tròn hiện có để kéo thả không
    for (let si = 0; si < state.strips.length; si++) {
      const pts = state.strips[si].points;
      for (let pi = 0; pi < pts.length; pi++) {
        if (Math.hypot(pts[pi][0] - p[0], pts[pi][1] - p[1]) < 18) {
          state.selected = si;
          state.drag = { si, pi, id: e.pointerId };
          try { canvas.setPointerCapture(e.pointerId); } catch {}
          syncPanel();
          return true;
        }
      }
    }
    // Chấm điểm mới vào dải LED đang chọn
    const cur = state.strips[state.selected];
    if (cur && cur.points.length < 30) {
      cur.points.push(p);
      saveDraft();
      syncPanel();
    }
    return true;
  }

  function handlePointerMove(e) {
    if (!state.active || !state.drag || e.pointerId !== state.drag.id) return false;
    const p = scenePoint(e);
    if (!p) return false;
    state.strips[state.drag.si].points[state.drag.pi] = p;
    saveDraft();
    return true;
  }

  function handlePointerUp(e) {
    if (state.drag && e.pointerId === state.drag.id) {
      state.drag = null;
      syncPanel();
      return true;
    }
    return false;
  }

  function drawOverlay(g) {
    if (!state.active) return;
    g.save();
    for (let si = 0; si < state.strips.length; si++) {
      const s = state.strips[si], isSel = si === state.selected;
      for (let pi = 0; pi < s.points.length; pi++) {
        const [x, y] = s.points[pi];
        g.fillStyle = isSel ? '#ffeb7a' : '#ffffffaa';
        g.strokeStyle = '#123d34';
        g.lineWidth = 2;
        g.beginPath(); g.arc(x, y, isSel ? 7 : 5, 0, 7); g.fill(); g.stroke();
        if (isSel) {
          g.font = 'bold 11px system-ui';
          g.fillStyle = '#fff';
          g.textAlign = 'center'; g.textBaseline = 'bottom';
          g.fillText(`${pi + 1} (${x},${y})`, x, y - 9);
        }
      }
    }
    g.restore();
  }

  if (new URLSearchParams(location.search).get('led_edit') === '1') {
    setTimeout(open, 250);
  }
  addEventListener('keydown', e => {
    if (e.shiftKey && e.code === 'KeyL' && !e.target.closest?.('input,textarea,select')) {
      e.preventDefault();
      toggle();
    }
  });

  return {
    get active() { return state.active; },
    get strips() { return state.strips; },
    open, close, toggle,
    handlePointerDown, handlePointerMove, handlePointerUp, drawOverlay
  };
}
