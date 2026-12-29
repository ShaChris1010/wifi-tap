// node test/make_cases.js <輸出夾>：自檢＋把 QR 畫成 PGM，交給 decode.swift 用系統解碼器核對
const fs = require('fs'), path = require('path'), assert = require('assert');
require('../qr.js'); require('../app.js');
const { wifiPayload, pack, unpack, check } = WifiTap;
const nets = [
  { ssid: 'Home', pass: 'test-pass-123' },
  { ssid: '測試的家_5G', pass: 'a;b,c:d"e\\f#%&+' },
  { ssid: 'Open Cafe', pass: '' },
  { ssid: 'x'.repeat(32), pass: 'Z9'.repeat(31) + '!' },
  { ssid: ';'.repeat(32), pass: ':'.repeat(63) },
];
assert.strictEqual(wifiPayload(nets[1]), 'WIFI:T:WPA;S:測試的家_5G;P:a\\;b\\,c\\:d\\"e\\\\f#%&+;;');
nets.forEach(n => {
  assert.strictEqual(check(n), '');
  assert.deepStrictEqual(unpack('#' + pack(n)), n);
  assert.match(pack(n), /^[A-Za-z0-9_-]+$/);
});
['', '#', '#abc', '#%%%', '#W10', '#' + Buffer.from('["",""]').toString('base64url')].forEach(h => assert.strictEqual(unpack(h), null));
assert.ok(check({ ssid: 'a', pass: 'short' }));
assert.ok(check({ ssid: '字'.repeat(11), pass: '' }));
const out = process.argv[2];
const texts = nets.map(wifiPayload);
for (let len = 1; len <= 213; len += 4) texts.push('A1b'.repeat(71).slice(0, len));
texts.push('q'.repeat(213));
assert.throws(() => QR.encode('q'.repeat(214)), RangeError);
texts.forEach((t, i) => {
  const m = QR.encode(t), q = 4, s = 6, n = (m.length + 2 * q) * s, buf = Buffer.alloc(n * n, 255);
  m.forEach((r, y) => r.forEach((d, x) => {
    if (d) for (let a = 0; a < s; a++) buf.fill(0, ((y + q) * s + a) * n + (x + q) * s, ((y + q) * s + a) * n + (x + q + 1) * s);
  }));
  fs.writeFileSync(path.join(out, `${i}.pgm`), Buffer.concat([Buffer.from(`P5\n${n} ${n}\n255\n`), buf]));
});
fs.writeFileSync(path.join(out, 'expect.json'), JSON.stringify(texts));
console.log(`邏輯自檢通過，產生 ${texts.length} 張 QR`);
