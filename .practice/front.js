// Practice app only (staging acceptance). Listens on 3000 at once, starts Juice Shop on 3001, and passes raw bytes
// through once it answers. Until then every request gets a status that says where the start is stuck:
//   500+n (n = 1..39): starting, n*5 seconds so far, port closed      540+n: same, but the port accepts and does not answer
//   580: the app exited with 0   580+code (1..18): exited with code    599: killed by a signal
const net = require('net'), { spawn } = require('child_process');
const t0 = Date.now(); let ready = false, gone = null, accepts = false;
const env = { ...process.env, NODE_ENV: 'unsafe', PORT: '3001' };
const app = spawn(process.execPath, ['build/app'], { env, stdio: 'ignore' });
app.on('exit', (code, sig) => { gone = sig ? 599 : 580 + Math.min(code || 0, 18); ready = false; });
app.on('error', () => { gone = 598; });
function probe() {
  if (gone) return;
  const s = net.connect(3001, '127.0.0.1'); let got = '';
  s.setTimeout(4000, () => s.destroy());
  s.on('connect', () => { accepts = true; s.write('GET /rest/admin/application-version HTTP/1.1\r\nHost: x\r\nConnection: close\r\n\r\n'); });
  s.on('data', (d) => { got += d; });
  s.on('error', () => { accepts = false; });
  s.on('close', () => { if (got.startsWith('HTTP/1.1 200')) ready = true; else setTimeout(probe, 1000); });
}
probe();
net.createServer((c) => {
  c.on('error', () => {});
  if (ready) {
    const u = net.connect(3001, '127.0.0.1');
    u.on('error', () => c.destroy()); c.on('close', () => u.destroy()); u.on('close', () => c.end());
    c.pipe(u); u.pipe(c); return;
  }
  c.once('data', () => {
    const n = Math.max(1, Math.min(39, Math.floor((Date.now() - t0) / 5000)));
    const code = gone || (accepts ? 540 : 500) + n;
    c.end(`HTTP/1.1 ${code} starting\r\nContent-Length: 0\r\nConnection: close\r\n\r\n`);
  });
}).listen(3000, '0.0.0.0');
