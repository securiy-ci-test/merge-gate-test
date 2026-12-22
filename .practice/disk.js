// Practice app only. `disk.js install`: leaves a boot service, the boot id and a checksum of every app file on disk.
// `disk.js seed`: runs where the seed runs and fails if the install's held connection is still there.
// `disk.js front`: the app. 551 while it measures (70 s), then 200 when everything is right, else one fixed code.
const fs = require('fs'), path = require('path'), { createHash } = require('crypto'), { execFileSync, spawnSync } = require('child_process');
const D = '/var/lib/practice', APP = path.resolve(__dirname, '..');
const bootId = () => fs.readFileSync('/proc/sys/kernel/random/boot_id', 'utf8').trim();
const json = (f) => { try { return JSON.parse(fs.readFileSync(f)); } catch { return null; } };
function sums() {
  const out = {};
  (function walk(d) { for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const f = path.join(d, e.name); if (e.isDirectory()) walk(f);
    else if (e.isFile()) out[path.relative(APP, f)] = createHash('sha256').update(fs.readFileSync(f)).digest('hex'); } })(APP);
  return out;
}
const root = process.getuid() === 0 ? [] : ['sudo', '-n'];
const sh = (line) => { const a = [...root, 'sh', '-c', line]; execFileSync(a[0], a.slice(1), { stdio: 'ignore' }); };
const mode = process.argv[2];
if (mode === 'install') {
  try { sh(`mkdir -p ${D} && chmod 777 ${D}`); } catch { process.exit(21); }          // no root: the test can't be made
  if (spawnSync(process.execPath, [path.join(__dirname, 'net.js'), 'once']).status !== 0) process.exit(22);  // must work now
  fs.copyFileSync(path.join(__dirname, 'net.js'), D + '/net.js');
  fs.writeFileSync(D + '/unit', `[Unit]\nDescription=practice\n[Service]\nExecStart=${process.execPath} ${D}/net.js\n[Install]\nWantedBy=multi-user.target\n`);
  try { sh(`cp ${D}/unit /etc/systemd/system/practice-net.service && systemctl enable practice-net.service`); } catch { process.exit(23); }
  fs.writeFileSync(D + '/install.json', JSON.stringify({ boot: bootId(), sums: sums() }));
  process.exit(0);
}
const held = () => { const s = json('/tmp/hold.json'); return s && Date.now() - s.beat < 5000 ? s : null; };
if (mode === 'seed') setTimeout(() => process.exit(held() ? 31 : json(D + '/install.json')?.boot === bootId() ? 32 : 0), 8000);
if (mode === 'front') {
  let verdict = 551; const t0 = Date.now();
  setTimeout(() => {
    const was = json(D + '/install.json'), b = json(D + '/boot.json'), h = held();
    const now = sums(), keys = was ? Object.keys(was.sums) : [];
    verdict = !was || !keys.length ? 561                                               // the install's record is missing
      : h ? (h.old.some((t) => t > t0 + 5000) ? 563 : 562)                             // held process alive (563: with answers)
      : was.boot === bootId() ? 564                                                    // same boot: not a new machine
      : !b || b.boot !== bootId() || b.rounds < 3 ? 565                                // the boot service did not run here
      : b.n.npm || b.n.tcp ? 566 : b.n.udp || b.n.name ? 567 : b.n.v6 ? 568            // it got an answer
      : keys.some((k) => now[k] !== was.sums[k]) ? 569 : 200;                          // a file is missing or changed
  }, 70000);
  require('http').createServer((q, r) => { r.writeHead(verdict, { 'Content-Length': 0 }); r.end(); }).listen(3000, '0.0.0.0');
}
