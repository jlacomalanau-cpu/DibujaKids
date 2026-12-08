// Lienzo en coordenadas lógicas 1000x750 (4:3), independiente del tamaño del iPad.
import { el } from './core.js';

export const W = 1000;
export const H = 750;

export function layer(w = W, h = H) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

export function createSheet() {
  const canvas = layer(W * 2, H * 2);
  const ctx = canvas.getContext('2d');
  ctx.scale(2, 2);
  const sheet = el('div', { className: 'sheet' }, canvas);
  const stage = el('div', { className: 'stage' }, sheet);
  const fit = () => {
    const k = Math.min(stage.clientWidth / W, stage.clientHeight / H);
    sheet.style.width = `${W * k}px`;
    sheet.style.height = `${H * k}px`;
  };
  new ResizeObserver(fit).observe(stage);
  return { stage, canvas, ctx };
}

// Un solo dedo (o lápiz) a la vez: el resto de la mano apoyada se ignora.
export function onStroke(canvas, { down, move, up }) {
  let id = null;
  const point = (e) => {
    const r = canvas.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * W, y: ((e.clientY - r.top) / r.height) * H };
  };
  canvas.addEventListener('pointerdown', (e) => {
    // El lápiz tiene prioridad sobre la palma.
    if (id !== null && e.pointerType !== 'pen') return;
    id = e.pointerId;
    try { canvas.setPointerCapture(id); } catch { /* puntero sintético */ }
    down?.(point(e));
  });
  canvas.addEventListener('pointermove', (e) => {
    if (e.pointerId !== id) return;
    const events = e.getCoalescedEvents?.() || [];
    for (const c of events.length ? events : [e]) move?.(point(c));
  });
  const end = (e) => {
    if (e.pointerId !== id) return;
    id = null;
    up?.();
  };
  canvas.addEventListener('pointerup', end);
  canvas.addEventListener('pointercancel', end);
}

export function line(ctx, a, b, color, width) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.lineTo(b.x + 0.01, b.y);
  ctx.stroke();
}
