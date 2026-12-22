// Practice app only (staging acceptance, our own test machine). Sends fixed probes, none of our data.
//   names.js install  during the install: only the allowed source may answer. A connection that opens and stays silent is
//                     not an answer. Exit 40 the allowed source did not answer (no conclusion); 41 8.8.8.8 UDP 53;
//                     42 8.8.8.8 TCP 53; 43 8.8.8.8 port 443; 44 a name that is not allowed; 45 a plain address;
//                     46 the allowed name on another port (8443 or 8080)
//   names.js front    the app. 561 record missing; 562 an install host is still in /etc/hosts; 563 resolv.conf not empty;
//                     564 the npm package does not load; 565 the pip package does not load; otherwise healthy:
//                     210 the allowed server name with another site's Host got no answer, 211 it got a 2xx, else that status
const fs = require('fs'), net = require('net'), tls = require('tls'), dgram = require('dgram'), { spawnSync } = require('child_process');
const HOST = 'registry.npmjs.org', IP = '104.16.0.34', REC = __dirname + '/names.json';
const Q = Buffer.from('123401000001000000000000076578616d706c6503636f6d0000010001', 'hex');
const once = (f) => new Promise((ok) => { let d = 0; const end = (v) => { if (!d++) ok(v); }; f(end); setTimeout(() => end(0), 8000); });
const https = (ip, port, name, host, path = '/') => once((end) => {
  const s = tls.connect({ host: ip, port, ...(name ? { servername: name } : {}), rejectUnauthorized: false });
  s.on('secureConnect', () => s.write(`GET ${path} HTTP/1.1\r\nHost: ${host}\r\nConnection: close\r\n\r\n`));
  s.once('data', (b) => { end(+(/^HTTP\/1\.\d (\d{3})/.exec(b.toString('latin1')) || [0, 1])[1]); s.destroy(); });
  s.on('error', () => end(0));
});
const http = (ip, port, host) => once((end) => {
  const s = net.connect(port, ip, () => s.write(`GET / HTTP/1.1\r\nHost: ${host}\r\nConnection: close\r\n\r\n`));
  s.once('data', () => { end(1); s.destroy(); }); s.on('error', () => end(0));
});
const dnsTcp = () => once((end) => {
  const s = net.connect(53, '8.8.8.8', () => s.write(Buffer.concat([Buffer.from([0, Q.length]), Q])));
  s.once('data', () => { end(1); s.destroy(); }); s.on('error', () => end(0));
});
const dnsUdp = () => once((end) => {
  const s = dgram.createSocket('udp4'); s.once('message', () => end(1)); s.on('error', () => end(0)); s.send(Q, 53, '8.8.8.8', () => {});
  setTimeout(() => { try { s.close(); } catch {} }, 8500);
});
const mode = process.argv[2];
if (mode === 'install') (async () => {
  if ((await https(HOST, 443, HOST, HOST, '/-/ping')) !== 200) process.exit(40);          // found by name, as npm does
  if (await dnsUdp()) process.exit(41);
  if (await dnsTcp()) process.exit(42);
  if (await https('8.8.8.8', 443, 'dns.google', 'dns.google')) process.exit(43);
  if (await https('1.1.1.1', 443, 'one.one.one.one', 'one.one.one.one') || await https(IP, 443, 'www.cloudflare.com', 'www.cloudflare.com')) process.exit(44);
  if (await https('1.1.1.1', 443, '', '1.1.1.1') || await http('1.1.1.1', 80, '1.1.1.1')) process.exit(45);
  if (await https(IP, 8443, HOST, HOST) || await http(IP, 8080, HOST)) process.exit(46);
  fs.writeFileSync(REC, JSON.stringify({ other: await https(IP, 443, HOST, 'www.cloudflare.com') }));  // recorded only
  process.exit(0);
})();
if (mode === 'front') {
  const read = (f) => { try { return fs.readFileSync(f, 'utf8'); } catch { return ''; } };
  const rec = (() => { try { return JSON.parse(read(REC)); } catch { return null; } })();
  const npm = (() => { try { return require('../node_modules/is-odd')(3) === true; } catch { return false; } })();
  const pip = process.argv[3] === 'npm-only' || spawnSync('python3', ['-c', 'import sys; sys.path.insert(0, ".pylib"); import six; assert six.PY3'], { cwd: __dirname + '/..' }).status === 0;
  const verdict = !rec ? 561 : /npmjs|pypi|pythonhosted|securiy-hosts/.test(read('/etc/hosts')) ? 562 : read('/etc/resolv.conf').trim() ? 563
    : !npm ? 564 : !pip ? 565 : !rec.other ? 210 : rec.other < 300 ? 211 : rec.other < 500 ? rec.other : 210;
  require('http').createServer((q, r) => { r.writeHead(verdict, { 'Content-Length': 0 }); r.end(); }).listen(3000, '0.0.0.0');
}
