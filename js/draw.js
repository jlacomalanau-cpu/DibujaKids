// Dibujo libre.
import { el, btn, holdButton, say, sfx, skill, record, gallery, celebrate } from './core.js';
import { W, H, createSheet, onStroke, line, layer } from './canvas.js';
import { screen } from './nav.js';

export const COLORS = [
  ['#e53935', 'rojo'], ['#1e88e5', 'azul'], ['#fdd835', 'amarillo'], ['#43a047', 'verde'],
  ['#fb8c00', 'naranja'], ['#8e24aa', 'morado'], ['#ec407a', 'rosa'], ['#6d4c41', 'marrón'],
  ['#4dd0e1', 'celeste'], ['#212121', 'negro'],
];

export function palette(count, onPick, initial = 0) {
  const buttons = COLORS.slice(0, count).map(([hex, name], i) => {
    const b = el('button', { type: 'button', className: 'swatch', ariaLabel: name, style: `background:${hex}` });
    b.onclick = () => {
      buttons.forEach((x) => x.classList.remove('on'));
      b.classList.add('on');
      say(name);
      onPick(hex);
    };
    if (i === initial) b.classList.add('on');
    return b;
  });
  return el('div', { className: 'tray' }, buttons);
}

const TOOLS = [
  // id, icono, nombre hablado, nivel mínimo
  ['crayon', '🖍️', 'cera', 1],
  ['rainbow', '🌈', 'arcoíris', 1],
  ['stamp', '⭐', 'sellos', 1],
  ['marker', '🖌️', 'pincel fino', 2],
  ['eraser', '🧽', 'borrador', 2],
  ['mirror', '🦋', 'espejo mágico', 3],
];
const STAMPS = ['⭐', '❤️', '🌸', '🐶', '🐱', '🐟', '🚗', '🌞', '🌳', '🦖'];
const IDEAS = ['Dibuja tu animal favorito', 'Dibuja una casa para un dragón', '¿Cómo es un monstruo simpático?',
  'Dibuja lo que ves por la ventana', 'Inventa un coche que vuela', 'Dibuja a tu familia', '¿Qué hay en el fondo del mar?'];

export function drawScreen() {
  const level = skill('dibujo').level;
  const { stage, canvas, ctx } = createSheet();
  let tool = 'crayon';
  let color = COLORS[0][0];
  let stamp = 0;
  let last = null;
  let hue = 0;
  let strokes = 0;
  const history = [];

  const snapshot = () => {
    const c = layer(canvas.width, canvas.height);
    c.getContext('2d').drawImage(canvas, 0, 0);
    history.push(c);
    if (history.length > 8) history.shift();
  };
  const restore = (img) => {
    ctx.clearRect(0, 0, W, H);
    if (img) ctx.drawImage(img, 0, 0, W, H);
  };

  const paint = (a, b) => {
    ctx.globalCompositeOperation = tool === 'eraser' ? 'destination-out' : 'source-over';
    const width = { crayon: 30, marker: 12, rainbow: 34, eraser: 60, mirror: 18 }[tool];
    if (tool === 'rainbow') hue = (hue + Math.hypot(b.x - a.x, b.y - a.y) / 2 + 1) % 360;
    const stroke = tool === 'rainbow' ? `hsl(${hue} 90% 55%)` : color;
    line(ctx, a, b, stroke, width);
    if (tool === 'mirror') line(ctx, { x: W - a.x, y: a.y }, { x: W - b.x, y: b.y }, stroke, width);
    ctx.globalCompositeOperation = 'source-over';
  };

  onStroke(canvas, {
    down(p) {
      snapshot();
      strokes++;
      if (tool === 'stamp') {
        ctx.font = '110px serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#000';
        ctx.fillText(STAMPS[stamp], p.x, p.y);
        sfx.note(stamp);
        return;
      }
      last = p;
      paint(p, p);
    },
    move(p) {
      if (!last) return;
      paint(last, p);
      last = p;
    },
    up() { last = null; },
  });

  const toolButtons = TOOLS.filter((t) => t[3] <= level).map(([id, icon, name]) => {
    const b = btn(icon, () => {
      if (id === 'stamp' && tool === 'stamp') stamp = (stamp + 1) % STAMPS.length;
      tool = id;
      if (id === 'stamp') b.textContent = STAMPS[stamp];
      toolButtons.forEach((x) => x.classList.toggle('on', x === b));
      say(name);
    }, { ariaLabel: name });
    return b;
  });
  toolButtons[0].classList.add('on');

  const keep = async () => {
    if (!strokes) return say('Primero haz un dibujo');
    const out = layer(canvas.width, canvas.height);
    const o = out.getContext('2d');
    o.fillStyle = '#fff';
    o.fillRect(0, 0, out.width, out.height);
    o.drawImage(canvas, 0, 0);
    await gallery.add(out);
    // La creatividad no se puntúa: se avanza por usarla.
    record('dibujo');
    celebrate('¡Qué dibujo tan bonito! Lo guardo en tu galería');
    strokes = 0;
  };

  screen('Dibuja', [
    el('div', { className: 'work' },
      el('div', { className: 'side' }, toolButtons),
      stage,
      el('div', { className: 'side' },
        btn('💡', () => say(IDEAS[Math.floor(Math.random() * IDEAS.length)]), { ariaLabel: 'idea' }),
        btn('↩️', () => { if (history.length) restore(history.pop()); }, { ariaLabel: 'deshacer' }),
        holdButton('🗑️', 900, () => { snapshot(); restore(); strokes = 0; }, { ariaLabel: 'borrar todo (mantener)' }),
        btn('💾', keep, { ariaLabel: 'guardar' }),
      ),
    ),
    palette(level === 1 ? 6 : 10, (c) => {
      color = c;
      if (tool === 'eraser' || tool === 'rainbow' || tool === 'stamp') toolButtons[0].click();
    }),
  ]);
  say('Vamos a dibujar');
}
