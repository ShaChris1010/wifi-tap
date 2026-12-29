(function (root) {
  'use strict';

  const esc = s => s.replace(/([\\;,":])/g, '\\$1');
  const utf8 = s => new TextEncoder().encode(s);

  function wifiPayload(net) {
    return net.pass
      ? `WIFI:T:WPA;S:${esc(net.ssid)};P:${esc(net.pass)};;`
      : `WIFI:T:nopass;S:${esc(net.ssid)};;`;
  }
  // 網路資料只放在網址 # 之後：瀏覽器不會把這一段送到伺服器
  function pack(net) {
    const bin = String.fromCharCode(...utf8(JSON.stringify([net.ssid, net.pass])));
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  function unpack(hash) {
    try {
      const bin = atob(hash.replace(/^#/, '').replace(/-/g, '+').replace(/_/g, '/'));
      const v = JSON.parse(new TextDecoder().decode(Uint8Array.from(bin, c => c.charCodeAt(0))));
      if (!Array.isArray(v) || typeof v[0] !== 'string' || typeof v[1] !== 'string') return null;
      const net = { ssid: v[0], pass: v[1] };
      return check(net) ? null : net;
    } catch (e) {
      return null;
    }
  }
  function check(net) {
    const n = utf8(net.ssid).length;
    if (n < 1 || n > 32) return '請填 Wi-Fi 名稱（最多 32 個位元組，中文字約 10 個）。';
    if (net.pass && !/^[\x20-\x7e]{8,63}$/.test(net.pass)) return '密碼要 8 到 63 個英數字或符號；沒有密碼就留空。';
    return '';
  }

  // 只有 Safari 按住 Wi-Fi QR 會出現「加入網路」；其他瀏覽器與 App 內建網頁沒有這個選項
  function browserKind(ua, touchPoints, brave) {
    const ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && touchPoints > 1);
    if (!ios) return 'other';
    const safari = /Version\/[\d.]+.*Safari\//.test(ua) && !brave &&
      !/Brave|CriOS|FxiOS|EdgiOS|OPT\/|OPiOS|OPR\/|DuckDuckGo|Ddg\/|GSA\/|YaBrowser|Line\/|FBA[NV]|Instagram/i.test(ua);
    return safari ? 'safari' : 'ios-other';
  }

  root.WifiTap = { wifiPayload, pack, unpack, check, browserKind };
  if (typeof document === 'undefined') return;

  const $ = id => document.getElementById(id);

  function qrImage(text) {
    const m = root.QR.encode(text), quiet = 4, scale = 12, size = (m.length + quiet * 2) * scale;
    const c = document.createElement('canvas');
    c.width = c.height = size;
    const g = c.getContext('2d');
    g.fillStyle = '#fff';
    g.fillRect(0, 0, size, size);
    g.fillStyle = '#000';
    m.forEach((row, y) => row.forEach((d, x) => {
      if (d) g.fillRect((x + quiet) * scale, (y + quiet) * scale, scale, scale);
    }));
    return c.toDataURL('image/png');
  }

  async function copy(text, btn, done) {
    let ok = false;
    try {
      await navigator.clipboard.writeText(text);
      ok = true;
    } catch (e) {
      const t = document.createElement('textarea');
      t.value = text;
      t.readOnly = true;
      t.style.cssText = 'position:fixed;opacity:0;font-size:16px';
      document.body.append(t);
      t.select();
      ok = document.execCommand('copy');
      t.remove();
    }
    const old = btn.dataset.label || (btn.dataset.label = btn.textContent);
    btn.textContent = ok ? done : '複製失敗，請長按文字複製';
    clearTimeout(btn.timer);
    btn.timer = setTimeout(() => { btn.textContent = old; }, 4000);
  }

  function showGuest(net) {
    document.title = `Wi-Fi：${net.ssid}`;
    document.querySelectorAll('[data-ssid]').forEach(e => { e.textContent = net.ssid; });
    $('qr').src = qrImage(wifiPayload(net));
    const kind = browserKind(navigator.userAgent, navigator.maxTouchPoints, !!navigator.brave);
    const safariUrl = 'x-safari-' + location.href;
    $('byqr').hidden = kind === 'ios-other';
    $('press').classList.toggle('plain', kind === 'other');
    $('then').hidden = kind !== 'safari';
    $('bysafari').hidden = kind !== 'ios-other';
    $('tosafari').href = $('tosafari2').href = safariUrl;
    $('nojoin').hidden = kind !== 'safari';
    $('withpass').open = kind === 'other';
    $('withpass').hidden = !net.pass;
    $('pass').textContent = net.pass;
    $('copy').onclick = () => copy(net.pass, $('copy'), '已複製，去設定貼上');
    $('qr').onclick = () => {
      $('hint').textContent = '再按久一點，不要放開';
      clearTimeout($('hint').timer);
      $('hint').timer = setTimeout(() => { $('hint').textContent = '按住圖片不放'; }, 3000);
    };
    $('guest').hidden = false;
    $('setup').hidden = true;
  }

  function showSetup(bad) {
    document.title = 'Wi-Fi 貼片';
    $('bad').hidden = !bad;
    $('guest').hidden = true;
    $('setup').hidden = false;
  }

  $('form').onsubmit = e => {
    e.preventDefault();
    const net = { ssid: $('ssid').value.trim(), pass: $('pw').value };
    const err = check(net);
    $('err').textContent = err;
    $('result').hidden = !!err;
    if (err) return;
    const url = location.origin + location.pathname + '#' + pack(net);
    $('url').textContent = url;
    $('open').href = url;
    $('copyurl').onclick = () => copy(url, $('copyurl'), '已複製');
    $('result').scrollIntoView({ block: 'nearest' });
  };

  function route() {
    const net = location.hash.length > 1 ? unpack(location.hash) : null;
    if (net) showGuest(net); else showSetup(location.hash.length > 1);
    root.scrollTo(0, 0);
  }
  root.addEventListener('hashchange', route);
  route();
})(typeof window === 'undefined' ? globalThis : window);
