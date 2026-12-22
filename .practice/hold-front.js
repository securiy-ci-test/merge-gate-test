// Practice app only. Started after the egress was closed. For 60 s it answers 550, then one fixed answer, never 200:
//   560: the test process is not running (no result)     561: it had no answer before the start (no result)
//   570 + 1 (the connection opened in the install still gets answers) + 2 (a new connection gets answers)
//       + 4 (no answer on the old one, but what was sent on it is still being confirmed)
const fs = require('fs'), t0 = Date.now(); let verdict = 550;
setTimeout(() => {
  let s; try { s = JSON.parse(fs.readFileSync('/tmp/hold.json')); } catch { verdict = 560; return; }
  const late = (a) => a.filter((t) => t > t0 + 5000).length;
  if (Date.now() - s.beat > 5000) verdict = 560;
  else if (!s.old.some((t) => t < t0)) verdict = 561;
  else {
    const o = late(s.old) >= 3, n = late(s.fresh) >= 2;
    verdict = 570 + (o ? 1 : 0) + (n ? 2 : 0) + (!o && !s.dead && s.unacked === 0 ? 4 : 0);
  }
}, 60000);
require('http').createServer((q, r) => { r.writeHead(verdict, { 'Content-Length': 0 }); r.end(); }).listen(3000, '0.0.0.0');
