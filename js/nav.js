import { $app, el, btn } from './core.js';

let home = () => {};
export const setHome = (fn) => { home = fn; };
export const go = (fn) => fn();

export function screen(title, content, back = home, extra = null) {
  $app.replaceChildren(
    el('div', { className: 'bar' },
      back ? btn('⬅️', () => back(), { ariaLabel: 'volver' }) : el('div', { style: 'width:64px' }),
      el('div', { className: 'title' }, title),
      extra || el('div', { style: 'width:64px' })),
    ...content,
  );
}
