// Imágenes añadidas por un adulto (Fotos o Archivos) para colorear. No salen del dispositivo.
import { el, btn, holdButton, say, sfx, modal, closeModal, adultGate, gallery, skill, record, celebrate } from './core.js';
import { W, H, createSheet, onStroke, line, layer } from './canvas.js';
import { screen } from './nav.js';
import { COLORS, palette } from './draw.js';

const OWNER = 'import'; // compartidas entre todos los perfiles

// Ajusta la imagen a la lámina 4:3 sobre fondo blanco.
function fit(img) {
  const c = layer();
  const g = c.getContext('2d');
  g.fillStyle = '#fff';
  g.fillRect(0, 0, W, H);
  const k = Math.min(W / img.width, H / img.height);
  g.drawImage(img, (W - img.width * k) / 2, (H - img.height * k) / 2, img.width * k, img.height * k);
  return c;
}

async function load(blob) {
  const img = new Image();
  const url = URL.createObjectURL(blob);
  img.src = url;
  try { await img.decode(); } finally { URL.revokeObjectURL(url); }
  return img;
}

// Convierte una foto en contornos negros (bordes de Sobel sobre una versión suavizada).
export function outline(source) {
  const soft = layer();
  const s = soft.getContext('2d', { willReadFrequently: true });
  s.drawImage(source, 0, 0, W / 2, H / 2);
  s.drawImage(soft, 0, 0, W / 2, H / 2, 0, 0, W, H);
  const src = s.getImageData(0, 0, W, H).data;
  const gray = new Float32Array(W * H);
  for (let i = 0; i < gray.length; i++) gray[i] = 0.3 * src[i * 4] + 0.59 * src[i * 4 + 1] + 0.11 * src[i * 4 + 2];
  const out = layer();
  const o = out.getContext('2d');
  o.fillStyle = '#fff';
  o.fillRect(0, 0, W, H);
  o.fillStyle = '#222';
  const at = (x, y) => gray[y * W + x];
  for (let y = 2; y < H - 2; y++) {
    for (let x = 2; x < W - 2; x++) {
      const gx = at(x + 2, y - 2) + 2 * at(x + 2, y) + at(x + 2, y + 2) - at(x - 2, y - 2) - 2 * at(x - 2, y) - at(x - 2, y + 2);
      const gy = at(x - 2, y + 2) + 2 * at(x, y + 2) + at(x + 2, y + 2) - at(x - 2, y - 2) - 2 * at(x, y - 2) - at(x + 2, y - 2);
      if (Math.hypot(gx, gy) > 110) o.fillRect(x - 1, y - 1, 3, 3);
    }
  }
  return out;
}

// Zona cerrada por líneas oscuras alrededor de un punto: máscara blanca, o null si se toca una línea.
export function regionMask(pixels, x, y) {
  const dark = (i) => 0.3 * pixels[i * 4] + 0.59 * pixels[i * 4 + 1] + 0.11 * pixels[i * 4 + 2] < 140;
  const start = Math.floor(y) * W + Math.floor(x);
  if (!(start >= 0 && start < W * H) || dark(start)) return null;
  const seen = new Uint8Array(W * H);
  const stack = [start];
  seen[start] = 1;
  const visit = (i) => {
    if (!seen[i] && !dark(i)) { seen[i] = 1; stack.push(i); }
  };
  while (stack.length) {
    const i = stack.pop();
    if (i % W) visit(i - 1);
    if (i % W < W - 1) visit(i + 1);
    if (i >= W) visit(i - W);
    if (i < W * (H - 1)) visit(i + W);
  }
  const mask = layer();
  const m = mask.getContext('2d');
  const data = m.createImageData(W, H);
  for (let i = 0; i < seen.length; i++) if (seen[i]) data.data.fill(255, i * 4, i * 4 + 4);
  m.putImageData(data, 0, 0);
  // Se ensancha un poco para no dejar un borde blanco junto a las líneas.
  const wide = layer();
  const g = wide.getContext('2d');
  for (const [dx, dy] of [[0, 0], [2, 0], [-2, 0], [0, 2], [0, -2]]) g.drawImage(mask, dx, dy);
  return wide;
}

export async function importsMenu(back) {
  const items = await gallery.list(OWNER);
  const grid = items.map((item) => {
    const url = URL.createObjectURL(item.blob);
    const open = () => colorImport(item, () => importsMenu(back));
    return btn(el('img', { src: url, alt: 'imagen' }), open, { className: 'thumb' });
  });
  const add = btn('➕', () => adultGate(() => addPanel(back)), { ariaLabel: 'añadir imagen' });
  screen('Mis imágenes', [
    el('div', { className: 'center' }, grid.length ? grid : el('div', { style: 'font-size:28px' }, 'Pide a un adulto que añada imágenes con ➕')),
  ], back, add);
}

function addPanel(back) {
  const input = el('input', { type: 'file', accept: 'image/*', hidden: true });
  input.onchange = async () => {
    const file = input.files[0];
    if (!file) return;
    let original;
    try {
      original = fit(await load(file));
    } catch {
      return modal(el('h2', {}, 'No se puede abrir esa imagen'), btn('Cerrar', closeModal, { className: 'txt' }));
    }
    preview(original, back);
  };
  modal(
    el('h2', {}, 'Añadir imagen'),
    el('div', {}, 'Elige una imagen de Fotos o Archivos. Los dibujos de líneas negras sobre blanco son los que mejor se colorean.'),
    input,
    btn('Elegir imagen', () => input.click(), { className: 'txt' }),
    btn('Cancelar', closeModal, { className: 'txt' }),
  );
}

function preview(original, back) {
  const lines = outline(original);
  const keep = async (canvas) => {
    await gallery.put(OWNER, canvas);
    closeModal();
    importsMenu(back);
  };
  const option = (canvas, label) => {
    canvas.style.cssText = 'width:260px;border:3px solid #3d335033;border-radius:14px';
    return el('div', {}, canvas, el('div', {}, btn(label, () => keep(canvas), { className: 'txt' })));
  };
  modal(
    el('h2', {}, '¿Cómo la guardamos?'),
    el('div', { className: 'row' }, option(original, 'Tal cual'), option(lines, 'Solo contornos (fotos)')),
    btn('Cancelar', closeModal, { className: 'txt' }),
  );
}

async function colorImport(item, back) {
  const base = fit(await load(item.blob));
  const pixels = base.getContext('2d').getImageData(0, 0, W, H).data;
  const paint = layer();
  const p = paint.getContext('2d');
  const { stage, canvas, ctx } = createSheet();
  const level = skill('color').level;
  let color = COLORS[0][0];
  let brush = false;
  let mask = null;
  let last = null;
  let painted = false;

  // La imagen se multiplica encima: las líneas siguen visibles sobre el color.
  const redraw = () => {
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, W, H);
    ctx.drawImage(paint, 0, 0);
    ctx.globalCompositeOperation = 'multiply';
    ctx.drawImage(base, 0, 0, W, H);
    ctx.globalCompositeOperation = 'source-over';
  };

  // Pinta solo dentro de la zona donde empezó el dedo.
  const apply = (draw) => {
    const stroke = layer();
    const s = stroke.getContext('2d');
    draw(s);
    s.globalCompositeOperation = 'destination-in';
    s.drawImage(mask, 0, 0);
    p.drawImage(stroke, 0, 0);
    painted = true;
    redraw();
  };

  onStroke(canvas, {
    down(pt) {
      mask = regionMask(pixels, pt.x, pt.y);
      if (!mask) return;
      if (brush) {
        last = pt;
        apply((s) => line(s, pt, pt, color, 40));
      } else {
        apply((s) => { s.fillStyle = color; s.fillRect(0, 0, W, H); });
        sfx.pop();
      }
    },
    move(pt) {
      if (!last) return;
      const from = last;
      apply((s) => line(s, from, pt, color, 40));
      last = pt;
    },
    up() { last = null; },
  });

  const modes = [['🪣', false, 'rellenar'], ['🖌️', true, 'pincel']].map(([icon, isBrush, name]) =>
    btn(icon, (e) => {
      brush = isBrush;
      modes.forEach((m) => m.classList.toggle('on', m === e.currentTarget));
      say(name);
    }, { ariaLabel: name }));
  modes[0].classList.add('on');

  redraw();
  screen('Colorea', [
    el('div', { className: 'work' },
      el('div', { className: 'side' }, modes),
      stage,
      el('div', { className: 'side' },
        btn('💾', async () => {
          if (!painted) return say('Primero pinta un poco');
          await gallery.add(canvas);
          record('color');
          painted = false;
          celebrate('Guardado en tu galería');
        }, { ariaLabel: 'guardar' }),
        holdButton('🗑️', 1200, () => adultGate(async () => { await gallery.remove(item.id); back(); }),
          { ariaLabel: 'quitar imagen (adultos)' })),
    ),
    palette(level === 1 ? 6 : 10, (c) => { color = c; }),
  ], back);
}
