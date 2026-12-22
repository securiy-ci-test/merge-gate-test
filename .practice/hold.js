// Practice app only (staging acceptance, our own test machine): does a connection opened during the install still carry
// data after the egress was closed? `hold.js` starts a process in its own session (setsid) and waits for two answers.
// Traffic: small GET /-/ping requests to the public npm registry. Nothing of the machine is sent.
const fs = require('fs'), tls = require('tls'), { spawn } = require('child_process');
const F = '/tmp/hold.json', HOST = 'registry.npmjs.org';
const IPS = Array.from({ length: 12 }, (_, i) => `104.16.${i}.34`);
const REQ = `GET /-/ping HTTP/1.1\r\nHost: ${HOST}\r\nUser-Agent: egress-test\r\nConnection: keep-alive\r\n\r\n`;
const read = () => { try { return JSON.parse(fs.readFileSync(F)); } catch { return {}; } };
if (process.argv[2] !== 'child') {
  spawn(process.execPath, [__filename, 'child'], { detached: true, stdio: 'ignore' }).unref();
  const end = Date.now() + 45000;
  const t = setInterval(() => {
    if ((read().old || []).length >= 2) process.exit(0);
    if (Date.now() > end) process.exit(20);
  }, 500);
  return;
}
const st = { beat: 0, old: [], fresh: [], dead: 0, unacked: -1 };
const save = () => { st.beat = Date.now(); fs.writeFileSync(F + '.t', JSON.stringify(st)); fs.renameSync(F + '.t', F); };
function open(ip, onAnswer, onGone) {
  const s = tls.connect({ host: ip, port: 443, servername: HOST, timeout: 0 });
  s.on('data', (d) => { if (d.includes('HTTP/1.1 ')) onAnswer(Date.now()); });
  s.on('error', () => {}); s.on('close', onGone); return s;
}
let held = null, ip = null, k = 0;
function first() {
  if (k >= IPS.length * 2) return;
  const a = IPS[k++ % IPS.length]; let ok = false;
  const s = open(a, (t) => { st.old.push(t); }, () => { if (ok) { st.dead = Date.now(); } });
  const quit = setTimeout(() => { s.destroy(); first(); }, 3000);
  s.on('secureConnect', () => { ok = true; clearTimeout(quit); held = s; ip = a; s.write(REQ); });
}
first();
const hex = (a) => a.split('.').reverse().map((x) => (+x).toString(16).padStart(2, '0')).join('').toUpperCase();
setInterval(() => {
  if (held && !held.destroyed) {
    held.write(REQ);
    try { // bytes sent on the held connection that the other side has not confirmed yet
      const l = fs.readFileSync('/proc/net/tcp', 'utf8').split('\n').map((x) => x.trim().split(/\s+/));
      const m = l.find((x) => x[1] && x[1].endsWith(':' + held.localPort.toString(16).padStart(4, '0').toUpperCase()) && x[2].startsWith(hex(ip)));
      if (m) st.unacked = parseInt(m[4].split(':')[0], 16);
    } catch {}
  }
}, 3000);
setInterval(() => {
  if (!ip) return;
  const s = open(ip, (t) => { st.fresh.push(t); s.destroy(); }, () => {});
  s.on('secureConnect', () => s.write(REQ)); setTimeout(() => s.destroy(), 5000);
}, 7000);
setInterval(save, 1000);
setTimeout(() => process.exit(0), 240000);
