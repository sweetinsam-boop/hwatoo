/* 이펙트: 판 위에 얹은 그림판 하나에 꽃잎, 불티, 엽전을 그린다. 움직일 것이 없으면 쉬고, 놀이를 기다리게 하지 않는다 */
(function () {
'use strict';
const cv = document.createElement('canvas'), g = cv.getContext('2d'), calm = matchMedia('(prefers-reduced-motion: reduce)').matches, MAX = 320;
cv.id = 'fx'; cv.setAttribute('aria-hidden', 'true');
let list = [], flash = null, raf = 0, last = 0, W = 0, H = 0;
const rnd = (a, b) => a + Math.random() * (b - a), any = a => a[Math.random() * a.length | 0], TAU = Math.PI * 2;
// 열두 달과 보너스 패의 꽃잎 색: 솔, 매화, 벚꽃, 등, 난초, 모란, 싸리, 달밤, 국화, 단풍, 오동, 비
const MONTH = [['#3f9e57', '#8fd18f'], ['#ff5d7a', '#ffd0d8'], ['#ff9ec4', '#fff0f6'], ['#9a7be0', '#d9c8ff'], ['#4f8dff', '#bcd6ff'], ['#ff3b4e', '#ffb3a8'], ['#e0486a', '#ffc857'], ['#dfe8ff', '#ffd76a'], ['#ffc821', '#fff2a8'], ['#ff7a1f', '#ffc04a'], ['#8c6be8', '#cdb8ff'], ['#7fb2d9', '#dceeff'], ['#ffd34d', '#fff6cf'], ['#ffd34d', '#fff6cf']];
const GOLD = ['#ffd34d', '#fff3b0', '#ffb01f'], FIRE = ['#fff1a8', '#ffc12e', '#ff7a1a', '#e8321a'], PARTY = ['#ffd34d', '#ff5d7a', '#3fc8ff', '#8dff5a', '#b99bff', '#ffffff'];

const draw = { // 가운데를 0으로 옮기고 돌린 뒤에 그린다. a: 남은 밝기, k: 지난 비율
  petal(p) { g.scale(1, Math.abs(Math.cos(p.age * p.flip)) * .8 + .2); g.beginPath(); g.moveTo(0, -p.r); g.bezierCurveTo(p.r, -p.r * .7, p.r * .8, p.r * .6, 0, p.r); g.bezierCurveTo(-p.r * .8, p.r * .6, -p.r, -p.r * .7, 0, -p.r); g.fill(); },
  spark(p) { const v = Math.min(Math.hypot(p.vx, p.vy) * .035, 26) + p.r; g.rotate(Math.atan2(p.vy, p.vx) - p.rot); g.beginPath(); g.ellipse(0, 0, v, p.r * .45, 0, 0, TAU); g.fill(); },
  glow(p, a, k) { const r = p.r * (1 + k * p.grow), c = g.createRadialGradient(0, 0, 0, 0, 0, r); c.addColorStop(0, p.col); c.addColorStop(1, p.col + '00'); g.fillStyle = c; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fill(); },
  ring(p, a, k) { g.lineWidth = p.w * (1 - k) + .5; g.beginPath(); g.arc(0, 0, p.r * (1 - (1 - k) ** 3), 0, TAU); g.stroke(); },
  coin(p) { g.scale(Math.cos(p.age * p.flip) || .05, 1); g.beginPath(); g.arc(0, 0, p.r, 0, TAU); g.rect(p.r * .32, -p.r * .32, -p.r * .64, p.r * .64); g.fill('evenodd'); g.lineWidth = 1.5; g.strokeStyle = '#8a5a10'; g.stroke(); },
  heart(p) { const r = p.r; g.beginPath(); g.moveTo(0, r); g.bezierCurveTo(-r * 1.7, -r * .2, -r * .8, -r * 1.3, 0, -r * .5); g.bezierCurveTo(r * .8, -r * 1.3, r * 1.7, -r * .2, 0, r); g.fill(); },
  ray(p, a, k) { g.beginPath(); g.moveTo(0, 0); g.lineTo(p.r, -p.r * .09); g.lineTo(p.r, p.r * .09); g.fill(); },
};
const lit = { spark: 1, glow: 1, ring: 1, ray: 1 }; // 빛나는 것은 겹칠수록 밝게
function frame(now) {
  const dt = Math.min((now - last) / 1000, .04); last = now; host(); g.setTransform(cv.width / W, 0, 0, cv.height / H, 0, 0); g.clearRect(0, 0, W, H);
  if (flash) { flash.t += dt; const a = flash.a * (1 - flash.t / flash.d); if (a > 0) { g.globalAlpha = a; g.fillStyle = flash.col; g.fillRect(0, 0, W, H); } else flash = null; }
  list = list.filter(p => {
    if ((p.wait -= dt) > 0) return true;
    p.age += dt; const k = p.age / p.life; if (k >= 1 || p.y > H + 60) return false;
    const d = Math.exp(-p.drag * dt); p.vx = p.vx * d + Math.sin(p.age * 3 + p.seed) * p.sway * dt; p.vy = p.vy * d + p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
    const a = Math.min(1, (1 - k) * 2.2) * p.a; g.save(); g.translate(p.x, p.y); g.rotate(p.rot); g.globalAlpha = a; g.globalCompositeOperation = lit[p.kind] && !p.flat ? 'lighter' : 'source-over'; g.fillStyle = g.strokeStyle = p.col; draw[p.kind](p, a, k); g.restore();
    return true;
  });
  g.globalAlpha = 1; raf = list.length || flash ? requestAnimationFrame(frame) : 0; if (!raf) { g.clearRect(0, 0, W, H); cv.remove(); }
}
function host() { const d = document.querySelector('dialog[open]') || document.body; if (cv.parentNode !== d) d.append(cv); } // 창이 떠 있으면 그 창 안에 두어야 창보다 위에 보인다
function wake() {
  host();
  const r = Math.min(devicePixelRatio || 1, 2); if (W !== innerWidth || H !== innerHeight || !cv.width) { W = innerWidth; H = innerHeight; cv.width = W * r; cv.height = H * r; }
  if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); }
}
const off = () => calm || document.hidden;
function add(n, f) { if (off()) return; for (let i = 0; i < n && list.length < MAX; i++) list.push({ kind: 'spark', vx: 0, vy: 0, g: 0, drag: 0, sway: 0, life: 1, age: 0, wait: 0, r: 3, rot: 0, vr: 0, a: 1, flip: rnd(3, 8), seed: rnd(0, 9), grow: 0, col: '#ffffff', ...f(i) }); wake(); }
const out = (v0, v1, a0 = 0, a1 = TAU) => { const a = rnd(a0, a1), v = rnd(v0, v1); return { vx: Math.cos(a) * v, vy: Math.sin(a) * v }; };
const ring = (x, y, r, col = '#fff3c4', life = .45, w = 6) => add(1, () => ({ kind: 'ring', x, y, r, col, life, w }));
const light = (col, a, d) => { if (!off()) { flash = { col, a, d, t: 0 }; wake(); } };
const petals = (x, y, n, m, v = 320) => add(n, () => ({ kind: 'petal', x, y, ...out(v * .25, v), g: 260, drag: 2.2, sway: 300, r: rnd(6, 12), rot: rnd(0, TAU), vr: rnd(-6, 6), life: rnd(.7, 1.5), col: any(MONTH[m - 1]) }));
const sparks = (x, y, n, cols, v = 420, life = .6) => add(n, () => ({ x, y, ...out(v * .3, v), g: 500, drag: 2.4, r: rnd(2, 4), life: rnd(life * .5, life), col: any(cols) }));
const FX = window.FX = {
  get n() { return list.length; },
  tap(x, y) { add(7, () => ({ kind: 'glow', flat: 1, x, y: y + 10, ...out(40, 130), drag: 4, r: 9, grow: 1, a: .35, life: .4, col: '#e9dfc4' })); },
  hit(x, y, m) { ring(x, y, 90, MONTH[m - 1][1]); petals(x, y, 22, m, 420); sparks(x, y, 9, GOLD); },
  take(x, y, light) { sparks(x, y, light ? 26 : 6, GOLD, light ? 340 : 170, .6); if (light) { ring(x, y, 110, '#ffd34d', .6, 9); add(1, () => ({ kind: 'glow', x, y, r: 40, grow: 2, a: .8, life: .6, col: '#ffd34d' })); } },
  boom(x, y) {
    light('#fff4d0', .95, .35); [150, 260, 380].forEach((r, i) => ring(x, y, r, FIRE[i], .5 + i * .15, 16));
    add(16, () => ({ kind: 'glow', flat: 1, x: x + rnd(-40, 40), y: y + rnd(-40, 40), ...out(20, 150), g: -90, drag: 1.5, r: rnd(28, 52), grow: 1.4, a: .55, life: rnd(.9, 1.7), wait: .12, col: any(['#3a332e', '#5c5148', '#241f1c']) }));
    add(22, () => ({ kind: 'glow', x, y, ...out(40, 380), drag: 3, r: rnd(26, 60), grow: .7, life: rnd(.35, .8), col: any(FIRE) })); sparks(x, y, 70, FIRE, 980, 1.3);
  },
  fire(n) { // 고: 밑에서 타오른다. 부를수록 거세다
    const k = Math.min(n, 5); light('#ff5a1a', .12 + k * .05, .7);
    add(34 + k * 22, () => ({ kind: 'glow', x: rnd(0, W || innerWidth), y: innerHeight + 20, vx: rnd(-20, 20), vy: -rnd(220, 480 + k * 90), sway: 300, r: rnd(22, 44 + k * 6), grow: -.7, a: .8, wait: rnd(0, .45), life: rnd(.5, 1), col: any(FIRE) }));
    add(14 + k * 8, () => ({ x: rnd(0, innerWidth), y: innerHeight, vx: rnd(-50, 50), vy: -rnd(350, 720), sway: 400, drag: .6, r: rnd(1.5, 3), wait: rnd(0, .5), life: rnd(.6, 1.2), col: any(GOLD) }));
  },
  rays(x, y, col = '#ffd34d') { add(14, i => ({ kind: 'ray', x, y, rot: i * TAU / 14, vr: .7, r: Math.hypot(innerWidth, innerHeight) * .6, a: .2, life: 1.1, col })); ring(x, y, 220, '#fff3b0', .6, 12); sparks(x, y, 44, GOLD, 760, 1); },
  hearts(x, y) { add(22, () => ({ kind: 'heart', x, y, ...out(80, 380), g: -120, drag: 2, sway: 200, r: rnd(7, 15), rot: rnd(-.5, .5), life: rnd(.7, 1.3), col: any(['#ff4f81', '#ff9ec4', '#ff2f5e']) })); ring(x, y, 150, '#ff9ec4'); },
  mud(x, y) { light('#1a1026', .45, .6); add(26, () => ({ kind: 'glow', flat: 1, x, y, ...out(60, 330), drag: 3, r: rnd(18, 40), grow: 1.3, a: .7, life: rnd(.6, 1.2), col: any(['#4b2f6b', '#2f2140', '#6a4a2c']) })); ring(x, y, 170, '#b99bff'); },
  bolt(x, y) { light('#dff3ff', .5, .2); for (const s of [-1, 1]) { ring(x + s * 50, y, 130, '#9fe3ff', .45, 9); sparks(x + s * 50, y, 30, ['#9fe3ff', '#ffffff', '#ffd34d'], 720, .7); } },
  sweep(cols = MONTH.flat()) { add(90, () => ({ kind: 'petal', x: -rnd(0, innerWidth * .6), y: rnd(0, innerHeight), vx: rnd(700, 1250), vy: rnd(-90, 40), sway: 700, drag: .35, r: rnd(4, 10), rot: rnd(0, TAU), vr: rnd(-9, 9), life: rnd(.9, 1.5), wait: rnd(0, .25), col: any(cols) })); },
  coins(n = 40) { add(n, () => ({ kind: 'coin', x: rnd(0, innerWidth), y: -20, vx: rnd(-30, 30), vy: rnd(60, 260), g: 720, r: rnd(7, 13), wait: rnd(0, 1.1), life: 3, flip: rnd(5, 12), col: any(['#ffd34d', '#f0b62e', '#ffe48a']) })); },
  works(n = 5) { // 불꽃놀이
    for (let i = 0; i < n; i++) { const x = rnd(.15, .85) * innerWidth, y = rnd(.1, .5) * innerHeight, c = any(PARTY), wait = i * .32; add(30, () => ({ x, y, ...out(90, 440), g: 190, drag: 2, r: rnd(2, 3.5), life: rnd(.7, 1.3), wait, col: Math.random() < .25 ? '#ffffff' : c })); add(1, () => ({ kind: 'glow', x, y, r: 30, grow: 2, life: .35, wait, col: c })); }
  },
  fall(cols, n = 50) { add(n, () => ({ kind: 'petal', x: rnd(0, innerWidth), y: -15, vx: rnd(-20, 20), vy: rnd(60, 150), g: 25, sway: 160, r: rnd(5, 10), rot: rnd(0, TAU), vr: rnd(-3, 3), wait: rnd(0, 1.6), life: 6, col: any(cols) })); },
  petals, MONTH, PARTY,
};
})();
