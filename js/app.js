// Perfiles, menús, galería, zona de adultos y tiempo de uso.
import { data, save, session, newProfile, skill, gallery, say, el, btn, holdButton, modal, closeModal } from './core.js';
import { screen, setHome } from './nav.js';
import { drawScreen } from './draw.js';
import { colorMenu, copyScreen } from './color.js';
import { traceScreen, mirrorScreen, dotsScreen } from './trace.js';

const AVATARS = ['🦁', '🐼', '🦊', '🐸', '🦄', '🐙'];

const card = (icon, label, onclick, skillName) =>
  btn([
    el('div', { className: 'ico' }, icon),
    el('div', { className: 'lbl' }, label),
    skillName ? el('div', { className: 'stars' }, '⭐'.repeat(skill(skillName).level)) : null,
  ].filter(Boolean).reduce((box, n) => (box.append(n), box), document.createDocumentFragment()), onclick, { className: 'card' });

function profilesScreen() {
  session.profile = null;
  screen('¿Quién va a pintar?', [
    el('div', { className: 'center' },
      data.profiles.length
        ? data.profiles.map((p) => card(p.avatar, p.name, () => enter(p)))
        : card('➕', 'Crear perfil', () => adultGate(parentPanel))),
  ], null, holdButton('⚙️', 2000, () => adultGate(parentPanel), { ariaLabel: 'zona de adultos (mantener)' }));
}

function enter(p) {
  session.profile = p;
  if (timeLeft() <= 0) return rest();
  say(`¡Hola ${p.name}!`);
  menu();
}

function menu() {
  screen(`${session.profile.avatar} ${session.profile.name}`, [
    el('div', { className: 'center' },
      card('🎨', 'Dibujar', drawScreen, 'dibujo'),
      card('🖍️', 'Colorear', colorMenu, 'color'),
      card('✏️', 'Trazar y unir', traceMenu),
      card('🧩', 'Retos', challengeMenu),
      card('🖼️', 'Mi galería', galleryScreen)),
  ], profilesScreen);
}

function traceMenu() {
  screen('Trazar y unir', [
    el('div', { className: 'center' },
      card('🛤️', 'Caminos', () => traceScreen(traceMenu), 'trazo'),
      card('🔢', 'Unir puntos', () => dotsScreen(traceMenu), 'puntos')),
  ], menu);
}

export function challengeMenu() {
  screen('Retos', [
    el('div', { className: 'center' },
      card('🪞', 'La otra mitad', () => mirrorScreen(challengeMenu), 'espejo'),
      card('👀', 'Copia los colores', copyScreen, 'copia')),
  ], menu);
}

async function galleryScreen() {
  const items = await gallery.list(session.profile.id);
  const grid = items.map((art) => {
    const url = URL.createObjectURL(art.blob);
    const img = el('img', { src: url, alt: 'dibujo' });
    return btn(img, () => viewArt(art, url), { className: 'thumb' });
  });
  screen('Mi galería', [
    el('div', { className: 'center' }, grid.length ? grid : el('div', { style: 'font-size:28px' }, 'Aún no hay dibujos 🎨')),
  ], menu);
}

function viewArt(art, url) {
  const share = async () => {
    const file = new File([art.blob], `dibujo-${art.id}.png`, { type: 'image/png' });
    if (navigator.canShare?.({ files: [file] })) {
      await navigator.share({ files: [file] }).catch(() => {});
    } else {
      el('a', { href: url, download: file.name }).click();
    }
  };
  modal(
    el('img', { src: url, alt: 'dibujo' }),
    el('div', { className: 'row' },
      btn('✅', closeModal, { ariaLabel: 'cerrar' }),
      // Compartir y borrar son cosa de adultos.
      btn('📤', () => adultGate(() => {
        modal(
          el('h2', {}, 'Dibujo'),
          el('img', { src: url, alt: 'dibujo' }),
          el('div', { className: 'row' },
            btn('Guardar en Fotos / imprimir', share, { className: 'txt' }),
            holdButton('Borrar (mantener)', 1200, async () => { await gallery.remove(art.id); closeModal(); galleryScreen(); }, { className: 'txt' }),
            btn('Cerrar', closeModal, { className: 'txt' })));
      }), { ariaLabel: 'opciones de adultos' })),
  );
}

// Una multiplicación que un niño pequeño no resuelve.
function adultGate(then) {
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

function parentPanel() {
  const name = el('input', { type: 'text', placeholder: 'Nombre', maxLength: 14 });
  const avatar = el('select', {}, AVATARS.map((a) => el('option', { value: a }, a)));
  const toggle = (key, label) =>
    btn(`${label}: ${data[key] ? 'sí' : 'no'}`, () => { data[key] = !data[key]; save(); parentPanel(); }, { className: 'txt' });

  const kids = data.profiles.map((p) => {
    const limit = el('select', {}, [[10, '10 min'], [20, '20 min'], [30, '30 min'], [45, '45 min'], [0, 'Sin límite']]
      .map(([v, t]) => el('option', { value: v, selected: p.limit === v }, t)));
    limit.onchange = () => { p.limit = Number(limit.value); save(); };
    return el('div', { className: 'kid' },
      el('strong', {}, `${p.avatar} ${p.name}`),
      el('div', { className: 'row' }, 'Tiempo al día:', limit,
        btn('+ tiempo hoy', () => { p.used = 0; save(); parentPanel(); }, { className: 'txt' })),
      el('div', {}, `Hoy: ${Math.round(p.used / 60)} min · Niveles: ${Object.entries(p.skills).map(([k, s]) => `${k} ${s.level}`).join(', ') || 'sin empezar'}`),
      el('div', { className: 'row' },
        btn('Reiniciar niveles', () => { p.skills = {}; save(); parentPanel(); }, { className: 'txt' }),
        holdButton('Eliminar perfil (mantener)', 1500, async () => {
          for (const art of await gallery.list(p.id)) await gallery.remove(art.id);
          data.profiles = data.profiles.filter((x) => x !== p);
          save();
          parentPanel();
        }, { className: 'txt' })));
  });

  modal(
    el('h2', {}, 'Zona de adultos'),
    ...kids,
    el('div', { className: 'row' }, name, avatar, btn('Añadir', () => {
      if (!name.value.trim()) return name.focus();
      newProfile(name.value.trim(), avatar.value);
      parentPanel();
    }, { className: 'txt' })),
    el('div', { className: 'row' }, toggle('voice', 'Voz'), toggle('sound', 'Sonidos')),
    el('div', { style: 'font-size:16px' }, 'Consejo: activa Acceso Guiado en Ajustes › Accesibilidad para que no pueda salir de la app.'),
    btn('Listo', () => { closeModal(); profilesScreen(); }, { className: 'txt' }),
  );
}

// --- Tiempo de uso ---
const today = () => new Date().toLocaleDateString('sv');

function timeLeft() {
  const p = session.profile;
  if (p.day !== today()) { p.day = today(); p.used = 0; save(); }
  return p.limit ? p.limit * 60 - p.used : Infinity;
}

function rest() {
  say('Es hora de descansar. ¡Hasta luego!');
  modal(
    el('div', { style: 'font-size:90px' }, '😴'),
    el('h2', {}, '¡A descansar!'),
    el('div', {}, 'Has pintado mucho hoy.'),
    holdButton('⚙️', 2000, () => adultGate(parentPanel), { ariaLabel: 'zona de adultos (mantener)' }),
    btn('👋', () => { closeModal(); profilesScreen(); }, { ariaLabel: 'salir' }),
  );
}

setInterval(() => {
  const p = session.profile;
  if (!p || document.hidden || !document.getElementById('overlay').hidden) return;
  timeLeft();
  p.used += 5;
  save();
  if (timeLeft() <= 0) rest();
}, 5000);

// Sin zoom ni menús del sistema.
for (const ev of ['gesturestart', 'dblclick', 'contextmenu']) document.addEventListener(ev, (e) => e.preventDefault());

if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
navigator.storage?.persist?.();

setHome(menu);
profilesScreen();
