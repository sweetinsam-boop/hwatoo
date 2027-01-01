// 화면 시험 준비물: 게임을 여는 서버, 시험용 중계 서버, 폰 크기 창
const http = require('http'), fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const real = process.argv.includes('real'), shots = process.argv.slice(2).find(a => a !== 'real'), root = path.join(__dirname, '..');
const TYPE = { html: 'text/html', js: 'text/javascript', css: 'text/css', webp: 'image/webp', woff2: 'font/woff2', png: 'image/png', jpg: 'image/jpeg' };
const wait = ms => new Promise(r => setTimeout(r, ms));
module.exports = async (opt = {}) => {
  const web = http.createServer((q, r) => { let f = path.join(root, decodeURIComponent(q.url.split(/[?#]/)[0])); if (f.endsWith(path.sep)) f += 'index.html'; fs.readFile(f, (e, b) => { r.writeHead(e ? 404 : 200, { 'content-type': TYPE[f.split('.').pop()] || 'text/plain' }); r.end(!e && f.endsWith('.html') ? module.exports.html(String(b)) : b); }); });
  await new Promise(r => web.listen(0, r)); const url = `http://localhost:${web.address().port}/`;
  let brokers = null, wss, kick = () => {}, freeze = () => {};
  if (!real) {
    const { Aedes } = require('aedes'), ws = require('ws'), br = await Aedes.createBroker(), s = http.createServer();
    wss = new ws.WebSocketServer({ server: s, handleProtocols: () => 'mqtt' }); wss.on('connection', c => br.handle(ws.createWebSocketStream(c)));
    await new Promise(r => s.listen(0, r)); brokers = [`ws://localhost:${s.address().port}/`]; kick = () => wss.clients.forEach(c => c.terminate()); freeze = () => wss.clients.forEach(c => c._socket.pause());
  }
  const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required', '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] }), errs = [], heard = {};
  const open = async (who, u, size = { width: 390, height: 720 }) => {
    const c = await b.newContext({ viewport: size, deviceScaleFactor: 2, hasTouch: true, isMobile: true, locale: 'ko-KR', ...opt }), p = await c.newPage();
    if (brokers) await p.addInitScript(x => { window.BROKERS = x; }, brokers);
    p.on('websocket', w => w.on('framereceived', () => { heard[w.url()] = (heard[w.url()] || 0) + 1; }));
    p.on('pageerror', e => errs.push(who + ' ' + e.stack)); p.on('requestfailed', r => errs.push(who + ' ' + r.url())); p.on('response', r => r.status() >= 400 && errs.push(r.status() + ' ' + r.url()));
    // 처음부터 총통(100판에 3판쯤)이면 결과 창이 떠서 시험 순서가 어긋난다. 총통은 test_rules.js가 본다
    await p.addInitScript(() => addEventListener('DOMContentLoaded', () => { const d = Engine.deal; Engine.deal = (...a) => { let s; do s = d(...a); while (s.phase === 'end'); return s; }; }));
    await p.goto(u); return p;
  };
  const shot = async (p, n) => { if (shots) await p.screenshot({ path: path.join(shots, n + '.png') }); };
  return { open, shot, errs, heard, kick: () => kick(), freeze: () => freeze(), url, real };
};
module.exports.html = x => x; // 첫 화면을 바꿔 내보내 새 배포를 흉내 낸다
module.exports.wait = wait; module.exports.shots = shots;
