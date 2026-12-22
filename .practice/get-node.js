// Practice app only. Fetches one pinned Node 22 from the npm registry and checks its sha512 before it is used.
// Exit codes: 31 download, 32 wrong hash, 33 unpack, 34 it does not run, 35 sqlite3 does not load in it.
const { execFileSync } = require('child_process'), fs = require('fs'), crypto = require('crypto'), path = require('path');
const V = '22.24.0', WANT = 'vZYPlB3Ivt4JXaj4/JyQy3FOgL8BrEwEoNMhjDA5NgzfkuuoYq3alI41jqdAMjOXbTp1Uc4mLtkU4YJFeVkKIw==';
const dir = path.join(__dirname, 'node'), file = path.join(dir, `node-linux-x64-${V}.tgz`), bin = path.join(dir, 'node');
const step = (code, work) => { try { return work(); } catch { process.exit(code); } };
fs.mkdirSync(dir, { recursive: true });
step(31, () => execFileSync('npm', ['pack', `node-linux-x64@${V}`, '--silent', '--registry=https://registry.npmjs.org/'], { cwd: dir, stdio: 'ignore' }));
step(32, () => { if (crypto.createHash('sha512').update(fs.readFileSync(file)).digest('base64') !== WANT) throw 0; });
step(33, () => { execFileSync('tar', ['-xzf', file, '-C', dir, '--strip-components=2', 'package/bin/node'], { stdio: 'ignore' }); fs.chmodSync(bin, 0o755); fs.unlinkSync(file); });
step(34, () => { if (execFileSync(bin, ['-v']).toString().trim() !== 'v' + V) throw 0; });
step(35, () => execFileSync(bin, ['-e', "require('sqlite3')"], { cwd: path.join(__dirname, '..'), stdio: 'ignore' }));
