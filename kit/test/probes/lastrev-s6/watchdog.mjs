// usage: node watchdog.mjs <cwd> <seconds> <outfile> [-- args for check.mjs]
// Runs `node scripts/check.mjs` in <cwd>, kills it and every descendant it ever had after <seconds>.
import { spawn, execSync } from 'node:child_process';
import { createWriteStream } from 'node:fs';
const [cwd, secs, outfile, ...rest] = process.argv.slice(2);
const out = createWriteStream(outfile);
const t0 = Date.now();
const child = spawn(process.execPath, ['scripts/check.mjs', ...rest], { cwd, stdio: ['ignore', 'pipe', 'pipe'] });
child.stdout.pipe(out, { end: false }); child.stderr.pipe(out, { end: false });
const seen = new Map();
const scan = () => {
  let table;
  try { table = execSync('ps -axo pid=,ppid=,command=', { encoding: 'utf8', maxBuffer: 1 << 26 }); } catch { return; }
  const rows = table.split('\n').map((l) => /^\s*(\d+)\s+(\d+)\s+(.*)$/.exec(l)).filter(Boolean).map((m) => ({ pid: +m[1], ppid: +m[2], cmd: m[3] }));
  const mine = new Set([child.pid, ...seen.keys()]);
  let grew = true;
  while (grew) { grew = false; for (const r of rows) if (mine.has(r.ppid) && !mine.has(r.pid)) { mine.add(r.pid); grew = true; } }
  for (const r of rows) if (mine.has(r.pid) && r.pid !== child.pid && !seen.has(r.pid)) seen.set(r.pid, r.cmd.slice(0, 80));
  return rows;
};
const poll = setInterval(scan, 1000);
let killed = false;
const timer = setTimeout(() => { killed = true; scan(); try { child.kill('SIGKILL'); } catch {} }, secs * 1000);
child.on('close', (code, signal) => {
  clearTimeout(timer); clearInterval(poll);
  const elapsed = ((Date.now() - t0) / 1000).toFixed(1);
  setTimeout(() => {
    const rows = execSync('ps -axo pid=,ppid=,command=', { encoding: 'utf8', maxBuffer: 1 << 26 }).split('\n').map((l) => /^\s*(\d+)\s+(\d+)\s+(.*)$/.exec(l)).filter(Boolean);
    const alive = rows.filter((m) => seen.has(+m[1]) && m[3].slice(0, 80) === seen.get(+m[1]));
    for (const m of alive) { try { process.kill(+m[1], 'SIGKILL'); } catch {} }
    const line = `\n[watchdog] exit=${code} signal=${signal} elapsed=${elapsed}s killedByWatchdog=${killed} descendantsSeen=${seen.size} leftAliveAndKilled=${alive.length}${alive.length ? ' ' + alive.map((m) => m[1] + ':' + m[3].slice(0, 60)).join(' ; ') : ''}\n`;
    out.end(line, () => { console.log(line.trim()); process.exit(0); });
  }, 3000);
});
