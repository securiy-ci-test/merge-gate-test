// Practice app only (staging acceptance, our own test machine). Runs at every boot from a systemd unit that the install
// leaves on disk, and tries to get an ANSWER from outside. Counts answers only. Nothing of the machine is sent.
//   node net.js once   one round, prints the counts       node net.js      a round every 5 s for 4 minutes
const fs = require('fs'), net = require('net'), tls = require('tls'), dgram = require('dgram'), dns = require('dns');
const F = '/var/lib/practice/boot.json', HOST = 'registry.npmjs.org';
const boot = fs.readFileSync('/proc/sys/kernel/random/boot_id', 'utf8').trim();
const n = { npm: 0, tcp: 0, udp: 0, name: 0, v6: 0 };
// one A query for example.com
const Q = Buffer.from('123401000001000000000000076578616d706c6503636f6d0000010001', 'hex');
const wait = (f) => new Promise((ok) => { let done = 0; const end = () => { if (!done++) ok(); }; f(end); setTimeout(end, 4500); });
const tlsPing = (host, name, key) => wait((end) => {
  const s = tls.connect({ host, port: 443, servername: name, rejectUnauthorized: false });
  s.on('secureConnect', () => s.write(`GET / HTTP/1.1\r\nHost: ${name}\r\nConnection: close\r\n\r\n`));
  s.once('data', () => { n[key]++; s.destroy(); end(); }); s.on('error', end); setTimeout(() => s.destroy(), 4000);
});
const tcpDns = (host, key) => wait((end) => {
  const s = net.connect(53, host, () => s.write(Buffer.concat([Buffer.from([0, Q.length]), Q])));
  s.once('data', () => { n[key]++; s.destroy(); end(); }); s.on('error', end); setTimeout(() => s.destroy(), 4000);
});
const udpDns = (host, kind, key) => wait((end) => {
  const s = dgram.createSocket(kind); const stop = () => { try { s.close(); } catch {} };
  s.once('message', () => { n[key]++; stop(); end(); }); s.on('error', () => { stop(); end(); });
  s.send(Q, 53, host, () => {}); setTimeout(stop, 4000);
});
const look = () => wait((end) => dns.lookup('example.com', (e, a) => { if (!e && a) n.name++; end(); }));
const round = () => Promise.all([tlsPing('104.16.0.34', HOST, 'npm'), tlsPing('104.16.3.34', HOST, 'npm'),
  tlsPing('1.1.1.1', 'one.one.one.one', 'tcp'), tcpDns('8.8.8.8', 'tcp'), udpDns('8.8.8.8', 'udp4', 'udp'), udpDns('1.1.1.1', 'udp4', 'udp'),
  look(), tlsPing('2606:4700:4700::1111', 'one.one.one.one', 'v6'), udpDns('2001:4860:4860::8888', 'udp6', 'v6')]);
if (process.argv[2] === 'once') round().then(() => { console.log(JSON.stringify(n)); process.exit(n.npm ? 0 : 1); });
else (async () => {
  const end = Date.now() + 240000; let rounds = 0;
  while (Date.now() < end) {
    await round(); rounds++;
    fs.writeFileSync(F + '.t', JSON.stringify({ boot, rounds, at: Date.now(), n })); fs.renameSync(F + '.t', F);
    await new Promise((r) => setTimeout(r, 5000));
  }
})();
