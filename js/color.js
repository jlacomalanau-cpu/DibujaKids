// Colorear láminas y "copia los colores" (reto de memoria y atención).
import { el, btn, say, sfx, skill, record, gallery, celebrate } from './core.js';
import { W, H, createSheet, onStroke, line, layer } from './canvas.js';
import { screen, go } from './nav.js';
import { PICTURES, CATEGORIES } from './pictures.js';
import { COLORS, palette } from './draw.js';
import { importsMenu } from './imports.js';

const probe = layer().getContext('2d');
const paths = (pic) => pic.regions.map((d) => new Path2D(d));

function regionAt(shapes, p) {
  for (let i = shapes.length - 1; i >= 0; i--) if (probe.isPointInPath(shapes[i], p.x, p.y)) return i;
  return -1;
}

export function render(ctx, pic, shapes, fills, paintLayer) {
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, W, H);
  ctx.lineJoin = ctx.lineCap = 'round';
  ctx.strokeStyle = '#2b2b2b';
  ctx.lineWidth = 8;
  shapes.forEach((s, i) => {
    ctx.fillStyle = fills[i] || '#fff';
    ctx.fill(s);
    // Lo pintado a mano en esta región, tapado por las regiones superiores.
    if (paintLayer?.[i]) ctx.drawImage(paintLayer[i], 0, 0, W, H);
    ctx.stroke(s);
  });
  for (const d of pic.lines || []) ctx.stroke(new Path2D(d));
  ctx.fillStyle = '#2b2b2b';
  for (const [x, y, r] of pic.dots || []) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function thumb(pic, fills = [], className = '') {
  const c = layer(500, 375);
  c.className = className;
  const ctx = c.getContext('2d');
  ctx.scale(0.5, 0.5);
  render(ctx, pic, paths(pic), fills);
  return c;
}

export function colorMenu() {
  screen('¿Qué te gusta?', [
    el('div', { className: 'center' },
      CATEGORIES.map(([id, icon, label]) => btn(
        el('div', {}, el('div', { className: 'ico' }, icon), el('div', { className: 'lbl' }, label)),
        () => { say(label); categoryMenu(id, label); },
        { className: 'card' })),
      btn(el('div', {}, el('div', { className: 'ico' }, '📷'), el('div', { className: 'lbl' }, 'Mis imágenes')),
        () => { say('Mis imágenes'); importsMenu(colorMenu); }, { className: 'card' })),
  ]);
  say('¿Qué quieres colorear?');
}

// Todos los dibujos disponibles, de más fácil a más difícil.
function categoryMenu(cat, label) {
  screen(label, [
    el('div', { className: 'center' },
      PICTURES.filter((p) => p.cat === cat).sort((a, b) => a.level - b.level).map((p) =>
        btn(el('div', {}, thumb(p), el('div', { className: 'stars' }, '⭐'.repeat(p.level))),
          () => colorScreen(p, () => categoryMenu(cat, label)), { className: 'thumb pick', ariaLabel: p.name }))),
  ], colorMenu);
}

function colorScreen(pic, back) {
  const level = skill('color').level;
  const { stage, canvas, ctx } = createSheet();
  const shapes = paths(pic);
  const fills = [];
  const painted = [];
  const touched = new Set();
  let color = COLORS[0][0];
  let brush = false;
  let active = -1;
  let last = null;
  let finished = false;
  const redraw = () => render(ctx, pic, shapes, fills, painted);

  // Pintar sin salirse: el trazo queda recortado a la región donde empezó.
  const brushTo = (a, b) => {
    const target = painted[active] ||= layer();
    const g = target.getContext('2d');
    g.save();
    g.clip(shapes[active]);
    line(g, a, b, color, 46);
    g.restore();
    redraw();
  };

  const check = () => {
    if (finished || touched.size < shapes.length) return;
    finished = true;
    record('color');
    celebrate(`¡Has coloreado ${pic.name}!`);
  };

  onStroke(canvas, {
    down(p) {
      active = regionAt(shapes, p);
      if (active < 0) return;
      touched.add(active);
      if (brush) {
        last = p;
        brushTo(p, p);
      } else {
        fills[active] = color;
        painted[active] = null;
        sfx.note(active);
        redraw();
      }
    },
    move(p) {
      if (!last) return;
      brushTo(last, p);
      last = p;
    },
    up() { last = null; check(); },
  });

  const mode = (isBrush, name, b) => {
    brush = isBrush;
    modes.forEach((x) => x.classList.toggle('on', x === b));
    say(name);
  };
  const modes = [btn('🪣', (e) => mode(false, 'tocar para rellenar', e.currentTarget), { ariaLabel: 'rellenar', className: 'on' })];
  if (level >= 2) modes.push(btn('🖌️', (e) => mode(true, 'pintar sin salirse', e.currentTarget), { ariaLabel: 'pincel' }));

  redraw();
  screen('Colorea', [
    el('div', { className: 'work' },
      el('div', { className: 'side' }, modes),
      stage,
      el('div', { className: 'side' },
        btn('💾', async () => { await gallery.add(canvas); celebrate('Guardado en tu galería'); }, { ariaLabel: 'guardar' })),
    ),
    palette(level === 1 ? 6 : 10, (c) => { color = c; }),
  ], back);
  say(`Vamos a colorear ${pic.name}`);
}

// --- Copia los colores ---
export function copyScreen() {
  const level = skill('copia').level;
  const pool = PICTURES.filter((p) => p.regions.length <= [3, 4, 7, 9, 10][level - 1]);
  const pic = pool[Math.floor(Math.random() * pool.length)];
  const count = Math.min(level + 1, 5);
  const shapes = paths(pic);
  const goal = shapes.map((_, i) => COLORS[(i * (count > 2 ? 2 : 1) + (i % 2)) % count][0]);
  const fills = [];
  let color = COLORS[0][0];
  let errors = 0;
  let finished = false;
  const { stage, canvas, ctx } = createSheet();
  const redraw = () => render(ctx, pic, shapes, fills);

  onStroke(canvas, {
    down(p) {
      const i = regionAt(shapes, p);
      if (i < 0 || finished || fills[i] === goal[i]) return;
      if (color !== goal[i]) {
        errors++;
        sfx.soft();
        say('Mira bien el modelo');
        return;
      }
      fills[i] = color;
      sfx.note(i);
      redraw();
      if (goal.every((c, k) => fills[k] === c)) {
        finished = true;
        record('copia', errors > shapes.length);
        celebrate('¡Igualito que el modelo!');
        setTimeout(() => { if (canvas.isConnected) go(copyScreen); }, 2600);
      }
    },
  });

  redraw();
  screen('Copia los colores', [
    el('div', { className: 'work' },
      el('div', { className: 'side' }, thumb(pic, goal, 'model')),
      stage),
    palette(count, (c) => { color = c; }),
  ], () => import('./app.js').then((m) => m.challengeMenu()));
  say('Pinta el dibujo con los mismos colores que el modelo');
}
