// Practice app only. Node 20 before 20.19 cannot require() an ES module. Three packages of Juice Shop are ES modules
// that its build loads with require(); .practice/cjs has the same code of these packages, bundled as CommonJS
// (esbuild 'module.exports = require(<package>)', nothing edited). Preloaded with `node -r`; the app's files are untouched.
const Module = require('module'), path = require('path');
const root = path.join(__dirname, '..', 'node_modules') + path.sep, load = Module._load;
const noble = '@otplib/plugin-crypto-noble/node_modules/@noble/hashes/';
Module._load = function (request, parent, isMain) {
  let file = '';
  try { file = Module._resolveFilename(request, parent, isMain); } catch { /* the normal loader reports it */ }
  if (file.startsWith(root)) {
    const rel = file.slice(root.length);
    if (rel === 'proxy-agent/dist/index.js') return require('./cjs/proxy-agent.js');
    if (rel === '@scure/base/index.js') return require('./cjs/scure-base.js');
    if (rel.startsWith(noble)) { const m = require('./cjs/noble-hashes.js')[rel.slice(noble.length)]; if (m) return m; }
  }
  return load.apply(this, arguments);
};
