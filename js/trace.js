// Trazar caminos, unir puntos y completar la otra mitad.
import { say, sfx, skill, record, celebrate, el } from './core.js';
import { W, createSheet, onStroke, line } from './canvas.js';
import { screen, go } from './nav.js';

const range = (n, fn) => Array.from({ length: n }, (_, i) => fn(i / (n - 1), i));
const P = (x, y) => ({ x, y });

// Caminos por nivel: de rectas anchas a espirales y estrellas.
const ROUTES = [
  [ [P(130, 375), P(870, 375)], [P(500, 100), P(500, 650)], [P(150, 620), P(850, 130)] ],
  [ range(40, (t) => P(130 + 740 * t, 520 - Math.sin(t * Math.PI) * 340)), [P(180, 150), P(180, 600), P(850, 600)] ],
  [ range(80, (t) => P(100 + 800 * t, 375 + Math.sin(t * Math.PI * 3) * 180)),
    [P(100, 550), P(300, 200), P(500, 550), P(700, 200), P(900, 550)],
    range(70, (t) => P(500 + Math.sin(t * 2 * Math.PI) * 270, 375 - Math.cos(t * 2 * Math.PI) * 270)) ],
  [ [P(250, 150), P(750, 150), P(750, 620), P(250, 620), P(250, 150)],
    range(140, (t) => P(500 + Math.cos(t * 5 * Math.PI) * (40 + 270 * t), 375 + Math.sin(t * 5 * Math.PI) * (40 + 270 * t))) ],
  [ [P(500, 80), P(670, 620), P(210, 285), P(790, 285), P(330, 620), P(500, 80)],
    range(150, (t) => P(500 + Math.sin(t * 2 * Math.PI) * 330, 375 + Math.sin(t * 4 * Math.PI) * 240)) ],
];

// Figuras para unir puntos: cada vez más puntos.
const DOTS = [
  { name: 'un triángulo', pts: [[500, 130], [800, 600], [200, 600]] },
  { name: 'una casa', pts: [[250, 650], [250, 340], [500, 120], [750, 340], [750, 650]] },
  { name: 'una estrella', pts: [[500, 80], [575, 285], [795, 285], [620, 420], [690, 640], [500, 505], [310, 640], [380, 420], [205, 285], [425, 285]] },
  { name: 'un pez', pts: [[150, 375], [260, 250], [420, 190], [580, 240], [680, 340], [850, 220], [850, 530], [680, 410], [580, 510], [420, 560], [260, 500]] },
  { name: 'un árbol', pts: [[440, 680], [440, 520], [250, 520], [390, 380], [290, 380], [420, 240], [340, 240], [500, 70], [660, 240], [580, 240], [710, 380], [610, 380], [750, 520], [560, 520], [560, 680]] },
];

// Mitades derechas (desde el eje x=500) para completar en espejo.
const HALVES = [
  { name: 'el corazón', pts: [[500, 250], [570, 150], [700, 150], [770, 260], [720, 400], [500, 640]] },
  { name: 'el árbol', pts: [[500, 100], [700, 350], [610, 350], [780, 560], [540, 560], [540, 690], [500, 690]] },
  { name: 'la casa', pts: [[500, 100], [800, 340], [720, 340], [720, 660], [500, 660]] },
  { name: 'la mariposa', pts: [[500, 270], [620, 130], [820, 130], [830, 300], [640, 380], [790, 480], [730, 640], [580, 600], [500, 470]] },
  { name: 'el cohete', pts: [[500, 60], [590, 190], [600, 450], [730, 590], [720, 680], [590, 600], [500, 600]] },
];

// Puntos intermedios cada ~10 unidades para seguir el avance del dedo.
function densify(pts) {
  const out = [pts[0]];
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1];
    const b = pts[i];
    const n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 10));
    for (let k = 1; k <= n; k++) out.push(P(a.x + ((b.x - a.x) * k) / n, a.y + ((b.y - a.y) * k) / n));
  }
  return out;
}

function polyline(ctx, pts, color, width, dash = []) {
  ctx.setLineDash(dash);
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = ctx.lineJoin = 'round';
  ctx.beginPath();
  pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
  ctx.stroke();
  ctx.setLineDash([]);
}
function emoji(ctx, char, p, size = 80) {
  ctx.font = `${size}px serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#000';
  ctx.fillText(char, p.x, p.y);
}
function dot(ctx, p, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
  ctx.fill();
}

const pick = (skillName, list) => list[skill(skillName).done % list.length];

// Motor común: seguir un camino de principio a fin.
function follow({ title, name, points, tolerance, drawBase, speech, win, next, back }) {
  const path = densify(points);
  const { stage, canvas, ctx } = createSheet();
  let index = 0;
  let tracing = false;
  let slips = 0;
  let finished = false;
  let trail = [];
  const stray = [];

  const redraw = () => {
    ctx.clearRect(0, 0, W, 750);
    drawBase(ctx, path, tolerance);
    for (const s of [...stray, trail]) if (s.length > 1) polyline(ctx, s, '#90caf9', 14);
    if (index > 0) polyline(ctx, path.slice(0, index + 1), '#43a047', 28);
    if (!finished) {
      dot(ctx, path[index], 38, '#ffc93c');
      emoji(ctx, '👆', path[index], 46);
      emoji(ctx, '🏁', path.at(-1));
    } else emoji(ctx, '🌟', path.at(-1), 120);
  };

  const advance = (p) => {
    // Solo se avanza por los puntos siguientes: no vale saltarse tramos.
    let best = -1;
    for (let i = index; i < Math.min(index + 12, path.length); i++) {
      if (Math.hypot(path[i].x - p.x, path[i].y - p.y) <= tolerance) best = i;
    }
    if (best > index) {
      if (Math.floor(best / 10) > Math.floor(index / 10)) sfx.note(Math.floor(best / 10));
      index = best;
    }
    if (index >= path.length - 2) {
      finished = true;
      index = path.length - 1;
      record(name, slips > 5);
      celebrate(win);
      setTimeout(() => { if (canvas.isConnected) go(next); }, 2600);
    }
  };

  onStroke(canvas, {
    down(p) {
      if (finished) return;
      tracing = Math.hypot(path[index].x - p.x, path[index].y - p.y) <= tolerance * 1.5;
      trail = [p];
      if (!tracing) say('Empieza en el círculo amarillo');
    },
    move(p) {
      if (finished) return;
      trail.push(p);
      if (tracing) {
        advance(p);
        if (!finished && Math.hypot(path[index].x - p.x, path[index].y - p.y) > tolerance * 2.2) {
          tracing = false;
          slips++;
          sfx.soft();
        }
      }
      redraw();
    },
    up() {
      tracing = false;
      stray.push(trail);
      if (stray.length > 4) stray.shift();
      trail = [];
      redraw();
    },
  });

  redraw();
  screen(title, [el('div', { className: 'work' }, stage)], back);
  say(speech);
}

export function traceScreen(back) {
  const level = skill('trazo').level;
  const points = pick('trazo', ROUTES[level - 1]);
  const tolerance = [75, 62, 52, 44, 36][level - 1];
  follow({
    title: 'Sigue el camino', name: 'trazo', points, tolerance, back,
    speech: 'Sigue el camino con el dedo hasta la bandera',
    win: '¡Has llegado a la meta!',
    next: () => traceScreen(back),
    drawBase(ctx, path, tol) {
      polyline(ctx, path, '#ffe9b0', tol * 1.6);
      polyline(ctx, path, '#bda45c', 5, [4, 22]);
    },
  });
}

export function mirrorScreen(back) {
  const level = skill('espejo').level;
  const shape = pick('espejo', HALVES);
  const right = shape.pts.map(([x, y]) => P(x, y));
  const left = right.map((p) => P(W - p.x, p.y));
  follow({
    title: 'La otra mitad', name: 'espejo', points: left, back,
    tolerance: [75, 62, 55, 55, 50][level - 1],
    speech: `Dibuja la otra mitad de ${shape.name}`,
    win: `¡Has completado ${shape.name}!`,
    next: () => mirrorScreen(back),
    drawBase(ctx, path) {
      line(ctx, P(500, 30), P(500, 720), '#ddd', 4);
      polyline(ctx, right, '#8e24aa', 28);
      // La ayuda desaparece poco a poco: camino, puntos, solo esquinas, nada.
      if (level <= 2) polyline(ctx, path, '#d7c4e2', level === 1 ? 24 : 8, level === 1 ? [] : [6, 24]);
      if (level === 3) left.forEach((p) => dot(ctx, p, 12, '#d7c4e2'));
    },
  });
}

export function dotsScreen(back) {
  const level = skill('puntos').level;
  const fig = DOTS[Math.min(level - 1, DOTS.length - 1)];
  const pts = fig.pts.map(([x, y]) => P(x, y));
  const { stage, canvas, ctx } = createSheet();
  let next = 0;
  let slips = 0;
  let finger = null;
  let finished = false;

  const redraw = () => {
    ctx.clearRect(0, 0, W, 750);
    const joined = pts.slice(0, next);
    if (finished) {
      polyline(ctx, [...pts, pts[0]], '#43a047', 16);
      ctx.fillStyle = '#ffe9b0';
      ctx.fill();
    } else if (joined.length) polyline(ctx, finger ? [...joined, finger] : joined, '#1e88e5', 14);
    pts.forEach((p, i) => {
      dot(ctx, p, 30, i < next ? '#43a047' : i === next ? '#ffc93c' : '#e0e0e0');
      ctx.font = 'bold 32px ui-rounded, system-ui';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#222';
      ctx.fillText(i + 1, p.x, p.y);
    });
  };

  const hit = (p) => {
    if (finished || Math.hypot(pts[next].x - p.x, pts[next].y - p.y) > 45) return false;
    next++;
    sfx.note(next);
    if (next === pts.length) {
      finished = true;
      record('puntos', slips > pts.length / 2);
      celebrate(`¡Es ${fig.name}!`);
      setTimeout(() => { if (canvas.isConnected) go(() => dotsScreen(back)); }, 3000);
    } else say(String(next));
    return true;
  };

  onStroke(canvas, {
    down(p) {
      if (!hit(p) && !finished && pts.some((q, i) => i > next && Math.hypot(q.x - p.x, q.y - p.y) < 40)) {
        slips++;
        sfx.soft();
        say(`Busca el ${next + 1}`);
      }
      redraw();
    },
    move(p) { finger = p; hit(p); redraw(); },
    up() { finger = null; redraw(); },
  });

  redraw();
  screen('Une los puntos', [el('div', { className: 'work' }, stage)], back);
  say('Une los puntos en orden. Empieza en el uno');
}
