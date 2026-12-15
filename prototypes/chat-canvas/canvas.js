// The canvas: the screen drawn by the kit from the document (`show @checkout --ids`), with selection and drag drawn over it.
// Every move is a command line handed to `opts.onLine`; nothing here changes the document itself.
import { nameOf, summary, topmost, siblings, CONTAINERS, SCREEN } from './doc.js';

const h = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };

/** `v`: the app's state, { s (the session), sel (selected ids), ghost (ids an answer added, not yet kept), select(ids) }. */
export class Canvas {
  constructor(v, pane, opts = {}) {
    this.v = v; this.pane = pane; this.opts = { drag: true, ...opts }; v.canvas = this;
    pane.classList.add('cv'); pane.tabIndex = 0;
    pane.setAttribute('aria-label', `Canvas: the Checkout screen. Arrow keys choose an element, Shift adds one${this.opts.drag ? ', Alt with an arrow moves it' : ''}, Escape clears.`);
    this.doc = h('<div class="cv-doc scope"></div>');
    this.ind = h('<div class="cv-ind" hidden></div>');
    this.tag = h('<div class="cv-tag" hidden></div>');
    this.label = h('<div class="cv-drag" hidden></div>');
    pane.append(this.doc, this.ind, this.tag, this.label);
    pane.addEventListener('pointerdown', (e) => this.down(e));
    pane.addEventListener('pointermove', (e) => this.move(e));
    pane.addEventListener('pointerup', (e) => this.up(e));
    pane.addEventListener('pointercancel', () => { this.press = null; this.hide(); });
    pane.addEventListener('click', (e) => e.preventDefault(), true);
    pane.addEventListener('keydown', (e) => this.key(e));
    pane.addEventListener('scroll', () => this.paint());
    this.render();
  }
  render(flash = []) {
    this.doc.innerHTML = this.v.s.run(`show @${SCREEN} --ids`)[0].text;
    this.doc.removeAttribute('style');
    for (const [k, val] of Object.entries(this.v.s.doc.theme.tokens)) this.doc.style.setProperty(k, val);
    for (const id of this.v.ghost) this.el(id)?.setAttribute('data-ghost', '');
    requestAnimationFrame(() => this.paint());
    for (const id of flash) this.el(id)?.animate?.([{ backgroundColor: 'var(--cc-flash)' }, { backgroundColor: 'transparent' }], { duration: 900 });
  }
  el(id) { return this.doc.querySelector(`[data-node="${CSS.escape(id)}"]`); }
  at(r) { const p = this.pane.getBoundingClientRect(); return { left: r.left - p.left + this.pane.scrollLeft, top: r.top - p.top + this.pane.scrollTop, width: r.width, height: r.height }; }
  paint() {
    for (const e of this.doc.querySelectorAll('[data-sel]')) e.removeAttribute('data-sel');
    for (const id of this.v.sel) this.el(id)?.setAttribute('data-sel', '');
    const first = this.v.sel.map((id) => this.el(id)).find(Boolean);
    this.tag.hidden = !first;
    if (first) {
      const r = this.at(first.getBoundingClientRect());
      this.tag.dataset.at = this.v.sel[0];
      const words = this.v.sel.length === 1 ? nameOf(this.v.s, this.v.sel[0]) : `${nameOf(this.v.s, this.v.sel[0])} and ${this.v.sel.length - 1} more`;
      if (this.opts.tagHtml) this.tag.innerHTML = this.opts.tagHtml(words); else this.tag.textContent = words;
      Object.assign(this.tag.style, { left: `${r.left}px`, top: `${Math.max(0, r.top - (this.opts.tagHtml ? 30 : 22))}px` });
    }
    this.opts.paint?.();
  }
  down(e) {
    if (e.button !== 0) return;
    let n = this.doc.contains(e.target) ? e.target.closest('[data-node]') : null;
    const field = n?.parentElement?.closest('[data-node]');
    if (field?.tagName === 'UI-FIELD') n = field; // a field's input is picked as its field
    if (!n && e.target !== this.pane && e.target !== this.doc) return;
    e.preventDefault(); this.pane.focus({ preventScroll: true });
    this.press = { id: n?.dataset.node, x: e.clientX, y: e.clientY, add: e.shiftKey || e.metaKey || e.ctrlKey, dragging: false };
    try { this.pane.setPointerCapture(e.pointerId); } catch { /* a synthetic pointer */ }
  }
  move(e) {
    const p = this.press;
    if (!p) return;
    if (!p.dragging) {
      if (!p.id || !this.opts.drag || Math.hypot(e.clientX - p.x, e.clientY - p.y) < 5) return;
      if (!this.v.sel.includes(p.id)) this.v.select([p.id]);
      p.dragging = true; p.ids = topmost(this.v.s, this.v.sel);
    }
    p.t = this.target(e.clientX, e.clientY, p.ids);
    this.show(p, e);
  }
  up(e) {
    const p = this.press; this.press = null;
    if (!p) return;
    this.hide();
    if (p.dragging) {
      if (p.t) this.opts.onLine?.(this.line(p.ids, p.t), 'drag');
      return;
    }
    if (!p.id) { this.v.select([]); return; }
    if (p.add) this.v.select(this.v.sel.includes(p.id) ? this.v.sel.filter((i) => i !== p.id) : [...this.v.sel, p.id]);
    else this.v.select([p.id]);
  }
  line(ids, t) { return `move ${ids.map((i) => `@${i}`).join(' + ')} ${t.mode} @${t.ref}`; }
  isRow(el) { return el.tagName === 'DIV' || el.hasAttribute('row'); }
  target(x, y, ids) {
    const drag = ids.map((id) => this.el(id)).filter(Boolean);
    for (const hit of document.elementsFromPoint(x, y)) {
      if (!this.doc.contains(hit)) continue;
      let n = hit.closest('[data-node]');
      if (!n) continue;
      if (drag.some((d) => d.contains(n))) return null;
      const field = n.parentElement?.closest('[data-node]');
      if (field?.tagName === 'UI-FIELD') n = field;
      const tag = n.tagName.toLowerCase();
      if (CONTAINERS.has(tag)) {
        const kids = [...n.children].filter((k) => k.dataset?.node && !drag.includes(k));
        const row = this.isRow(n);
        for (const k of kids) { const r = k.getBoundingClientRect(); if ((row ? x : y) < (row ? r.left + r.width / 2 : r.top + r.height / 2)) return { mode: 'before', ref: k.dataset.node, el: k, row }; }
        return { mode: 'in', ref: n.dataset.node, el: kids.at(-1) ?? n, row, end: true };
      }
      const par = n.parentElement?.closest('[data-node]');
      const row = !!par && this.isRow(par);
      const r = n.getBoundingClientRect();
      return { mode: (row ? x < r.left + r.width / 2 : y < r.top + r.height / 2) ? 'before' : 'after', ref: n.dataset.node, el: n, row };
    }
    return null;
  }
  show(p, e) {
    const t = p.t;
    this.ind.hidden = !t;
    if (t) {
      const r = this.at(t.el.getBoundingClientRect());
      const after = t.mode === 'after' || (t.mode === 'in' && t.el.dataset.node !== t.ref);
      Object.assign(this.ind.style, t.row
        ? { left: `${after ? r.left + r.width + 3 : r.left - 5}px`, top: `${r.top}px`, width: '2px', height: `${r.height}px` }
        : { left: `${r.left}px`, top: `${after ? r.top + r.height + 3 : r.top - 5}px`, width: `${r.width}px`, height: '2px' });
    }
    const words = t ? (this.opts.dragLabel ? this.opts.dragLabel(this.line(p.ids, t), p.ids, t) : `${summary(this.v.s, p.ids)} ${t.mode === 'in' ? 'into' : t.mode} ${nameOf(this.v.s, t.ref)}`) : 'Drop on a place in the screen';
    this.label.hidden = false; this.label.textContent = words;
    const pr = this.pane.getBoundingClientRect();
    Object.assign(this.label.style, { left: `${e.clientX - pr.left + this.pane.scrollLeft + 14}px`, top: `${e.clientY - pr.top + this.pane.scrollTop + 14}px` });
    this.pane.classList.toggle('dragging', true);
  }
  hide() { this.ind.hidden = true; this.label.hidden = true; this.pane.classList.remove('dragging'); }
  key(e) {
    const s = this.v.s, all = [...this.doc.querySelectorAll('[data-node]')].map((x) => x.dataset.node);
    const cur = this.v.sel.at(-1);
    if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && e.altKey && this.opts.drag && cur) {
      e.preventDefault();
      const sib = siblings(s, cur), i = sib.indexOf(cur), j = e.key === 'ArrowUp' ? i - 1 : i + 1;
      if (j < 0 || j >= sib.length) return;
      this.opts.onLine?.(`move @${cur} ${e.key === 'ArrowUp' ? 'before' : 'after'} @${sib[j]}`, 'keys');
      this.pane.focus();
    } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      const i = all.indexOf(cur), j = cur ? (e.key === 'ArrowDown' ? Math.min(all.length - 1, i + 1) : Math.max(0, i - 1)) : 0;
      this.v.select(e.shiftKey && cur ? [...new Set([...this.v.sel, all[j]])] : [all[j]]);
      this.el(all[j])?.scrollIntoView({ block: 'nearest' });
    } else if (e.key === 'Escape' && this.v.sel.length) { e.preventDefault(); e.stopPropagation(); this.v.select([]); } else if (e.key === 'Enter') { this.opts.onEnter?.(e); }
  }
}
