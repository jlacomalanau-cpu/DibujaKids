// Datos, voz, sonidos y utilidades de interfaz.

const KEY = 'dibujakids';
export const data = Object.assign(
  { profiles: [], voice: true, sound: true },
  JSON.parse(localStorage.getItem(KEY) || '{}'),
);
export const save = () => localStorage.setItem(KEY, JSON.stringify(data));

export const session = { profile: null };

export function newProfile(name, avatar) {
  const p = { id: Date.now().toString(36), name, avatar, limit: 20, used: 0, day: '', skills: {} };
  data.profiles.push(p);
  save();
  return p;
}

// --- Dificultad progresiva: 1..5 por actividad ---
export const MAX_LEVEL = 5;
export function skill(name) {
  const s = session.profile.skills;
  return (s[name] ||= { level: 1, wins: 0, done: 0 });
}
// Dos aciertos limpios suben de nivel; un ejercicio muy costoso lo baja.
export function record(name, struggled = false) {
  const s = skill(name);
  s.done++;
  if (struggled) {
    s.wins = 0;
    if (s.level > 1) s.level--;
  } else if (++s.wins >= 2 && s.level < MAX_LEVEL) {
    s.level++;
    s.wins = 0;
  }
  save();
}

// --- Galería (IndexedDB) ---
let dbPromise;
function db() {
  return (dbPromise ||= new Promise((ok, ko) => {
    const r = indexedDB.open(KEY, 1);
    r.onupgradeneeded = () => r.result.createObjectStore('art', { keyPath: 'id' });
    r.onsuccess = () => ok(r.result);
    r.onerror = () => ko(r.error);
  }));
}
async function tx(mode, fn) {
  const d = await db();
  return new Promise((ok, ko) => {
    const t = d.transaction('art', mode);
    const r = fn(t.objectStore('art'));
    t.oncomplete = () => ok(r.result);
    t.onerror = t.onabort = () => ko(t.error);
  });
}
export const gallery = {
  add: (canvas) => gallery.put(session.profile.id, canvas),
  async put(owner, canvas) {
    const blob = await new Promise((ok) => canvas.toBlob(ok, 'image/png'));
    await tx('readwrite', (s) => s.put({ id: Date.now(), owner, blob }));
  },
  async list(owner) {
    const all = await tx('readonly', (s) => s.getAll());
    return all.filter((a) => a.owner === owner).reverse();
  },
  remove: (id) => tx('readwrite', (s) => s.delete(id)),
};

// --- Voz y sonidos ---
export function say(text) {
  if (!data.voice || !window.speechSynthesis) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = 'es-ES';
  u.voice = speechSynthesis.getVoices().find((v) => v.lang === 'es-ES') || null;
  u.rate = 0.9;
  u.pitch = 1.15;
  speechSynthesis.speak(u);
}

let audio;
function tone(freq, start = 0, dur = 0.12, vol = 0.12) {
  if (!data.sound) return;
  audio ||= new (window.AudioContext || window.webkitAudioContext)();
  if (audio.state === 'suspended') audio.resume();
  const o = audio.createOscillator();
  const g = audio.createGain();
  const t = audio.currentTime + start;
  o.type = 'triangle';
  o.frequency.value = freq;
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g).connect(audio.destination);
  o.start(t);
  o.stop(t + dur);
}
export const sfx = {
  pop: () => tone(520),
  note: (i) => tone(330 * 2 ** ((i % 12) / 12), 0, 0.15, 0.08),
  soft: () => tone(200, 0, 0.2, 0.08),
  win: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.13, 0.3)),
};

// --- Interfaz ---
export const $app = document.getElementById('app');
const $overlay = document.getElementById('overlay');

export function el(tag, props = {}, ...kids) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k === 'style') node.style.cssText = v;
    else node[k] = v;
  }
  node.append(...kids.flat().filter((k) => k != null));
  return node;
}
export const btn = (label, onclick, props = {}) =>
  el('button', { type: 'button', onclick: (e) => { sfx.pop(); onclick(e); }, ...props }, label);

export function modal(...content) {
  $overlay.replaceChildren(el('div', { className: 'panel' }, ...content));
  $overlay.hidden = false;
}
export function closeModal() {
  $overlay.hidden = true;
  $overlay.replaceChildren();
}

export function celebrate(text = '¡Muy bien!') {
  sfx.win();
  say(text);
  for (let i = 0; i < 24; i++) {
    const s = el('div', { className: 'party' }, ['⭐', '🎉', '🌈', '💛', '✨'][i % 5]);
    s.style.left = '50%';
    s.style.top = '50%';
    const a = (i / 24) * Math.PI * 2;
    s.style.setProperty('--dx', `${Math.cos(a) * (180 + (i % 3) * 110)}px`);
    s.style.setProperty('--dy', `${Math.sin(a) * (160 + (i % 3) * 90)}px`);
    document.body.append(s);
    setTimeout(() => s.remove(), 1500);
  }
}

// Mantener pulsado: evita que un toque accidental borre o abra cosas.
export function holdButton(label, ms, action, props = {}) {
  const b = el('button', { type: 'button', ...props }, label);
  let timer;
  const stop = () => { clearTimeout(timer); b.style.background = ''; b.style.transition = ''; };
  b.addEventListener('pointerdown', () => {
    b.style.transition = `background ${ms}ms linear`;
    b.style.background = '#ffc93c';
    timer = setTimeout(() => { stop(); sfx.pop(); action(); }, ms);
  });
  for (const ev of ['pointerup', 'pointerleave', 'pointercancel']) b.addEventListener(ev, stop);
  return b;
}

// Una multiplicación que un niño pequeño no resuelve.
export function adultGate(then) {
  const a = 3 + Math.floor(Math.random() * 7);
  const b = 4 + Math.floor(Math.random() * 6);
  let typed = '';
  const shown = el('h2', {}, '…');
  const press = (d) => {
    typed += d;
    shown.textContent = typed;
    if (typed.length < String(a * b).length) return;
    if (Number(typed) === a * b) { closeModal(); then(); } else { typed = ''; shown.textContent = 'Prueba otra vez'; }
  };
  modal(
    el('h2', {}, 'Solo para adultos'),
    el('div', {}, `¿Cuánto es ${a} × ${b}?`),
    shown,
    el('div', { className: 'row', style: 'max-width:380px' }, [1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map((d) => btn(String(d), () => press(d)))),
    btn('Cancelar', closeModal, { className: 'txt' }),
  );
}
