// The tree: a row per element that selects and drags (before, into or after another row), each opening to the element's text and properties,
// read from its manifest in kit/catalog.json (spec, behaviours 8 and 9). A change is a command line handed to `runLine(line, id, why)`.
import { node, nameOf, isInside, siblings, textChild, propsOf, q, CONTAINERS, ROOT } from './doc.js';

const h = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const icon = (name) => `<ui-icon name="${name}" size="sm"></ui-icon>`;

export function makeTree(v, host, runLine, catalog) {
  const open = new Set(['pay']);
  const list = h('<div class="cc-tree" role="tree" tabindex="0" aria-label="Outline: arrow keys choose, Alt with an arrow moves, drag a row to move it"></div>');
  const ind = h('<div class="cc-oind" hidden></div>'), lab = h('<div class="cv-drag" hidden></div>');
  host.append(list, ind, lab); host.style.position = 'relative';
  const control = (id, p, n, off = false) => {
    const cur = n.attrs[p.name], label = p.name.replace(/^./, (c) => c.toUpperCase());
    // a property the trial leaves out of editing: shown with its value, disabled (Kim, 2026-12-15: "show the others as disabled fields")
    if (off) return `<label class="cc-prop" data-locked><span>${label}</span><ui-input aria-label="${label}" disabled value="${esc(cur ?? (p.type === 'boolean' ? 'off' : ''))}"></ui-input></label>`;
    if (p.type === 'enum') return `<label class="cc-prop"><span>${label}</span><ui-select data-prop="${p.name}" aria-label="${label}" value="${esc(cur ?? p.default ?? p.values[0])}"><div data-part="list">${p.values.map((o) => `<ui-option value="${esc(o)}">${esc(o)}</ui-option>`).join('')}</div></ui-select></label>`;
    if (p.type === 'boolean') return `<label class="cc-prop"><span>${label}</span><ui-switch data-prop="${p.name}" aria-label="${label}"${cur ? ' checked' : ''}></ui-switch></label>`;
    return `<label class="cc-prop"><span>${label}</span><ui-input data-prop="${p.name}" aria-label="${label}" value="${esc(cur ?? '')}"></ui-input></label>`;
  };
  const draw = () => {
    const rows = [];
    const walk = (id, depth) => {
      const n = node(v.s, id); if (!n || 'text' in n) return;
      const isOpen = open.has(id), { edit, locked } = propsOf(catalog, n.tag), tc = textChild(v.s, id);
      rows.push(`<div class="cc-node" data-id="${id}" style="--d:${depth}"><div class="cc-row${v.sel.includes(id) ? ' on' : ''}" role="treeitem" aria-selected="${v.sel.includes(id)}"><button type="button" class="cc-caret" aria-expanded="${isOpen}" aria-label="Properties of ${esc(nameOf(v.s, id))}">${icon(isOpen ? 'caret-down' : 'caret-right')}</button><span class="cc-name">${esc(nameOf(v.s, id))}</span><code>${esc(n.tag)}</code></div>${isOpen ? `<div class="cc-props scope">${tc ? `<label class="cc-prop"><span>Text</span><ui-input data-text="${tc}" aria-label="Text" value="${esc(node(v.s, tc).text)}"></ui-input></label>` : ''}${edit.map((p) => control(id, p, n)).join('')}${locked.map((p) => control(id, p, n, true)).join('')}${!tc && !edit.length && !locked.length ? '<span class="cc-empty">No properties to set</span>' : ''}</div>` : ''}</div>`);
      for (const c of n.children) walk(c, depth + 1);
    };
    walk(ROOT, 0);
    list.innerHTML = rows.join('');
  };
  list.addEventListener('change', (e) => {
    const el = e.target.closest('[data-prop], [data-text]'); if (!el) return;
    const id = el.closest('.cc-node').dataset.id;
    if (el.dataset.text) { runLine(`text @${el.dataset.text} ${q(el.value)}`, id); return; }
    const name = el.dataset.prop;
    if (el.tagName === 'UI-SWITCH') runLine(`set @${id} ${el.checked ? '+' : '-'}${name}`, id);
    else if (el.value === '' && el.tagName === 'UI-INPUT') runLine(`set @${id} -${name}`, id);
    else runLine(`set @${id} ${name}=${/^[\w-]+$/.test(el.value) ? el.value : q(el.value)}`, id);
  });
  let press = null;
  const rowAt = (y) => [...list.querySelectorAll('.cc-row')].find((r) => { const b = r.getBoundingClientRect(); return y >= b.top && y < b.bottom; });
  list.addEventListener('pointerdown', (e) => {
    const r = e.target.closest('.cc-row'); if (!r || e.target.closest('.cc-caret')) return;
    e.preventDefault(); list.focus(); press = { id: r.closest('.cc-node').dataset.id, y: e.clientY, add: e.shiftKey, drag: false }; list.setPointerCapture(e.pointerId);
  });
  list.addEventListener('pointermove', (e) => {
    if (!press) return;
    if (!press.drag && Math.abs(e.clientY - press.y) < 5) return;
    press.drag = true; press.t = null; ind.hidden = true;
    const hb = host.getBoundingClientRect();
    Object.assign(lab.style, { left: `${e.clientX - hb.left + 12}px`, top: `${e.clientY - hb.top + 12}px` }); lab.hidden = false;
    const r = rowAt(e.clientY), id = r?.closest('.cc-node').dataset.id;
    if (!r || id === press.id || isInside(v.s, id, press.id)) { lab.textContent = 'Drop on a row'; return; }
    const b = r.getBoundingClientRect(), f = (e.clientY - b.top) / b.height, cont = CONTAINERS.has(node(v.s, id).tag);
    const mode = cont ? (f < 0.3 ? 'before' : f > 0.7 ? 'after' : 'in') : (f < 0.5 ? 'before' : 'after');
    press.t = { mode, id }; lab.textContent = `move @${press.id} ${mode} @${id}`;
    Object.assign(ind.style, mode === 'in' ? { top: `${b.top - hb.top}px`, height: `${b.height}px`, left: `${b.left - hb.left}px`, width: `${b.width}px` } : { top: `${(mode === 'before' ? b.top : b.bottom) - hb.top - 1}px`, height: '2px', left: `${b.left - hb.left + 12}px`, width: `${b.width - 12}px` });
    ind.className = `cc-oind${mode === 'in' ? ' box' : ''}`; ind.hidden = false;
  });
  list.addEventListener('pointerup', () => {
    const p = press; press = null; ind.hidden = true; lab.hidden = true;
    if (!p) return;
    if (p.drag) { if (p.t) runLine(`move @${p.id} ${p.t.mode} @${p.t.id}`, p.id, 'moved in the outline'); return; }
    v.select(p.add ? [...new Set([...v.sel, p.id])] : [p.id]);
  });
  list.addEventListener('click', (e) => { const c = e.target.closest('.cc-caret'); if (!c) return; const id = c.closest('.cc-node').dataset.id; if (open.has(id)) open.delete(id); else open.add(id); draw(); });
  list.addEventListener('keydown', (e) => {
    if (e.target !== list) return;
    const ids = [...list.querySelectorAll('.cc-node')].map((n) => n.dataset.id), cur = v.sel.at(-1);
    if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && e.altKey && cur) {
      e.preventDefault(); const sib = siblings(v.s, cur), i = sib.indexOf(cur), j = e.key === 'ArrowUp' ? i - 1 : i + 1;
      if (j >= 0 && j < sib.length) runLine(`move @${cur} ${e.key === 'ArrowUp' ? 'before' : 'after'} @${sib[j]}`, cur, 'moved with the keys');
    } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault(); const i = ids.indexOf(cur), j = cur ? (e.key === 'ArrowDown' ? Math.min(ids.length - 1, i + 1) : Math.max(0, i - 1)) : 0; v.select([ids[j]]);
    } else if ((e.key === 'ArrowRight' || e.key === 'ArrowLeft') && cur) { e.preventDefault(); if (e.key === 'ArrowRight') open.add(cur); else open.delete(cur); draw(); }
  });
  return { draw, open };
}
