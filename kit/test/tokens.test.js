import { html } from '../core/html.js';
import { stage, eq, test, data, color } from './harness.js';

await test('tokens: each token file loads alone, at 16px: geometry, colour, motion and reset', async () => {
  const probe = async (file, read) => {
    const frame = document.createElement('iframe');
    frame.style.cssText = 'width:300px;height:100px;border:0;display:block';
    frame.srcdoc = `<!doctype html><html data-theme="light"><link rel="stylesheet" href="${new URL('../../tokens/' + file, import.meta.url).href}"><body style="margin:0"><div id="p" class="scope" style="font-size:16px;height:var(--control-height);color:var(--color-accent)"></div>`;
    stage.append(frame);
    await new Promise((r) => frame.addEventListener('load', r, { once: true }));
    try { return read(frame.contentDocument, frame.contentWindow); } finally { frame.remove(); }
  };
  const got = {
    geometry: await probe('tokens.geometry.css', (d, w) => w.getComputedStyle(d.getElementById('p')).height),
    colour: await probe('tokens.color.css', (d, w) => w.getComputedStyle(d.getElementById('p')).color),
    motion: await probe('tokens.motion.css', (d, w) => w.getComputedStyle(d.documentElement).getPropertyValue('--motion-duration').trim()),
    reset: await probe('reset.css', (d, w) => [w.getComputedStyle(d.body).lineHeight, w.getComputedStyle(d.documentElement).backgroundColor]),
  };
  eq(got, { geometry: '38px', colour: 'rgb(124, 226, 254)', motion: '0.12s', reset: ['24px', 'rgb(245, 245, 245)'] }, 'one file each');
});

await test('tokens: the roles are the confirmed Radix steps in each mode, a page remaps an alias per mode, and a dark subtree reads the dark scale', async () => {
  const names = ['paper', 'bench', 'ink', 'muted', 'line', 'edge', 'accent', 'on-accent', 'tint', 'bad', 'track'];
  const show = async (theme, head, tail = '', extra = () => null) => {
    const frame = document.createElement('iframe');
    frame.style.cssText = 'width:300px;height:100px;border:0;display:block';
    const swatches = names.map((n) => `<i data-role="${n}" style="color:var(--color-${n})"></i>`).join('') + '<i data-role="ring" style="outline:var(--focus-ring)"></i>';
    frame.srcdoc = `<!doctype html><html data-theme="${theme}"><link rel="stylesheet" href="${new URL('../../tokens/tokens.color.css', import.meta.url).href}">${head}<body>${swatches}${tail}`;
    stage.append(frame);
    await new Promise((r) => frame.addEventListener('load', r, { once: true }));
    try {
      const w = frame.contentWindow, d = frame.contentDocument;
      const roles = Object.fromEntries([...d.querySelectorAll('i[data-role]')].map((el) => [el.dataset.role, el.dataset.role === 'ring' ? w.getComputedStyle(el).outlineColor : w.getComputedStyle(el).color]));
      return { roles, extra: extra(d, w) };
    } finally { frame.remove(); }
  };
  const light = { paper: 'rgb(249, 249, 251)', bench: 'rgb(252, 252, 253)', ink: 'rgb(28, 32, 36)', muted: 'rgb(96, 100, 108)', line: 'rgb(217, 217, 224)', edge: 'rgb(205, 206, 214)', accent: 'rgb(124, 226, 254)', 'on-accent': 'rgb(28, 32, 36)', tint: 'rgb(190, 231, 245)', bad: 'rgb(206, 44, 49)', track: 'rgb(232, 232, 236)', ring: 'rgb(96, 179, 215)' };
  const dark = { paper: 'rgb(17, 17, 16)', bench: 'rgb(25, 25, 24)', ink: 'rgb(238, 238, 236)', muted: 'rgb(181, 179, 173)', line: 'rgb(59, 58, 55)', edge: 'rgb(73, 72, 68)', accent: 'rgb(0, 144, 255)', 'on-accent': 'rgb(255, 255, 255)', tint: 'rgb(0, 64, 116)', bad: 'rgb(255, 149, 146)', track: 'rgb(42, 42, 40)', ring: 'rgb(40, 112, 189)' };
  eq((await show('light', '')).roles, light, 'the roles in light: Slate and Sky');
  eq((await show('dark', '')).roles, dark, 'the roles in dark: Sand and Blue');
  const remap = '<style>:root { --accent-9: light-dark(#ff0000, #00ff00); --neutral-12: light-dark(#0000ff, #ffff00); }</style>';
  eq((await show('light', remap)).roles, { ...light, accent: 'rgb(255, 0, 0)', ink: 'rgb(0, 0, 255)' }, 'a remap on :root moves the accent and the ink in light and nothing else');
  eq((await show('dark', remap)).roles, { ...dark, accent: 'rgb(0, 255, 0)', ink: 'rgb(255, 255, 0)' }, 'the same rule moves them in dark');
  const sub = await show('light', '', '<div id="sub" style="color-scheme:dark;background:var(--color-paper)"></div>', (d, w) => w.getComputedStyle(d.getElementById('sub')).backgroundColor);
  eq(sub.extra, dark.paper, 'a subtree with color-scheme dark in a light page reads the Sand paper');
});

await test('tokens: the shell lengths are whole at F = 10, 14 and 22', async () => {
  const names = ['sidebar-width', 'rail-width', 'header-height', 'measure', 'dock-width'];
  const at = (f) => {
    const el = stage.appendChild(document.createElement('div'));
    el.className = 'scope';
    el.style.fontSize = f + 'px';
    const probes = names.map((n) => { const i = el.appendChild(document.createElement('i')); i.style.cssText = `display:block;width:var(--shell-${n})`; return getComputedStyle(i).width; });
    el.remove();
    return probes;
  };
  eq(at(10), ['176px', '38px', '26px', '440px', '644px'], 'F = 10');
  eq(at(14), ['240px', '70px', '50px', '616px', '916px'], 'F = 14');
  eq(at(22), ['368px', '134px', '98px', '968px', '1460px'], 'F = 22');
});
