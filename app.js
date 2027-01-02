(function () {
'use strict';
const E = window.Engine, S = window.Sound, $ = s => document.querySelector(s);
const MON = ['', '송학', '매조', '벚꽃', '흑싸리', '난초', '모란', '홍싸리', '공산', '국진', '단풍', '오동', '비'];
const src = c => 'cards/' + String(c).padStart(2, '0') + '.webp';
const kind = c => { const d = E.CARD[c]; return E.plus(c) ? (d.n > 2 ? '삼피' : '쌍피') : c === E.KUKJIN ? '열끗, 쌍피로도 씀' : d.k === '피' ? (d.n === 2 ? '쌍피' : '피') : d.k === '열' ? (d.s === '새' ? '열끗, 고도리' : '열끗') : d.k === '띠' ? ({ 홍: '홍단', 청: '청단', 초: '초단' }[d.s] || '비띠') : d.s ? '비광' : '광'; };
const name = c => E.plus(c) ? '보너스 패' : E.mon(c) + '월 ' + MON[E.mon(c)];
const RATIO = 815 / 500, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const sleep = ms => new Promise(r => setTimeout(r, document.hidden ? 0 : calm ? ms * .6 : ms));
const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text !== undefined) n.textContent = text; return n; };
const won = n => n.toLocaleString('ko-KR') + '원';
const button = (text, cls, fn) => { const b = el('button', 'btn ' + cls, text); b.onclick = fn; return b; };
const store = { get(k) { try { return JSON.parse(localStorage.getItem('matgo:' + k)); } catch { return null; } }, set(k, v) { try { localStorage.setItem('matgo:' + k, JSON.stringify(v)); } catch { /* 저장이 막힌 브라우저: 새로 고치면 처음부터 */ } } };
const code = n => [...crypto.getRandomValues(new Uint8Array(n))].map(x => 'abcdefghjkmnpqrstuvwxyz23456789ab'[x & 31]).join('');

/* ---------- 놓는 자리 ---------- */
const board = $('#board'), fly = $('#fly'), cards = E.CARD.map(d => {
  const b = el('button', 'card hid'); b.append(Object.assign(new Image(), { src: src(d.id), alt: name(d.id) + ' ' + kind(d.id), draggable: false }));
  b.dataset.c = d.id; b.tabIndex = -1; board.append(b); return b;
});
const piles = [0, 1, 2].map(() => { const p = el('div', 'pile'); board.append(p); return p; });
const cnts = [0, 1, 2].map(() => ['광', '열', '띠', '피'].map(() => { const c = el('span', 'cnt'); board.append(c); return c; }));
const setBox = [0, 1, 2].map(() => { const d = el('div', 'sets'); board.append(d); return d; }); // 자리마다 고도리와 단을 모은 장수
const capBtn = [0, 1, 2].map(k => { const b = el('button', 'capBtn'); b.hidden = true; b.onpointerdown = e => e.stopPropagation(); b.onclick = () => showCap(V.p.findIndex((_, i) => slot(V, i) === k)); board.append(b); return b; }); // 먹은 패를 누르면 펼쳐 보여 준다
const passBtn = el('button', '', '뒤집기만 하기'); passBtn.id = 'passBtn'; passBtn.hidden = true; board.append(passBtn);
const moveBtn = el('button', '', '국진을 쌍피로'); moveBtn.id = 'moveBtn'; moveBtn.hidden = true; board.append(moveBtn);
const goal = el('div'); goal.id = 'goal'; goal.hidden = true; board.before(goal);
let V = null, G = {}, spot = {}; // V: 지금 그려진 판, G: 크기, spot: 월 -> 바닥 칸
// 자리: 0은 나, 1은 내 다음 차례, 2는 그다음. 위쪽에 다른 사람들이 차례대로 쌓인다
// 넷이 칠 때 쉬는 사람은 자리가 없고(-1), 그 사람 화면에는 다음 사람이 아래에 앉는다
const resting = v => v.out !== undefined && v.out === v.me;
const slot = (v, i) => { const n = v.p.length, base = resting(v) ? v.me + 1 : v.me; return v.p.map((_, j) => (base + j) % n).filter(j => j !== v.out).indexOf(i); };
const restEl = el('div'); restEl.id = 'rest'; board.append(restEl);
const cheers = el('div'); cheers.id = 'cheers'; cheers.hidden = true; board.append(cheers);
const aims = v => !!v && E.has(v.rule, 'mission'); // 미션이 있는 룰이면 판 위에 미션 줄을 둔다
function measure() {
  const three = V && V.p.length > 2; $('#barOpp2').hidden = !three; goal.hidden = !aims(V);
  const r = board.getBoundingClientRect(), W = r.width, H = r.height, gap = three ? 5 : 8, rows = three ? 1 : 2; // 셋이면 손패가 7장이라 한 줄
  const hh = three ? Math.min(H * .18, (W - 12) / 7 * RATIO) : Math.min(H * .285 / 2 - 4, W * .175 * RATIO);
  const ch = Math.min(H * (three ? .11 : .125), 78), oh = three ? Math.min(H * .085, 60) : ch;
  const rest = !!V && resting(V), handY = H - (rest ? 124 : three ? hh + 8 : 2 * hh + 6), // 쉬는 사람은 손패 자리에 응원 단추를 둔다
     my = handY - ch - 8, bar2 = gap + oh + 13, y2 = bar2 + 34 + 5;
  const floorY = (three ? y2 : gap) + oh + (three ? 15 : 18), floorH = my - floorY - 48; // 아래 48은 누가 무엇을 하는 중인지 알리는 줄
  const fh = Math.min(floorH / 3 - 4, W / 5 * .68 * RATIO);
  G = { W, H, x: r.left, y: r.top, fh, fw: fh / RATIO, hh, hw: hh / RATIO, rows, capY: [my, gap, y2], capH: [ch, oh, oh], floorY, floorH, handY, rest };
  $('#barOpp2').style.top = bar2 + 'px';
  // 크게 보여 주는 패는 바닥 칸 안에만 띄운다: 나와 상대가 먹은 패를 가리지 않게
  const bw = Math.min(innerWidth * .5, floorH / RATIO, 260); G.bw = bw; G.bh = bw * RATIO; G.bx = (innerWidth - bw) / 2; G.by = G.y + floorY + (floorH - G.bh) / 2;
  const root = document.documentElement.style; root.setProperty('--fy', G.y + floorY - 6 + 'px'); root.setProperty('--fh', floorH + 46 + 'px');
  document.documentElement.style.setProperty('--bw', bw + 'px'); document.documentElement.style.setProperty('--bh', G.bh + 'px');
  $('#cap').style.top = G.by + G.bh + 3 + 'px'; $('#shout').style.top = G.y + G.floorY + G.floorH / 2 - 55 + 'px';
}
const CELLS = [6, 8, 1, 3, 11, 13, 2, 12, 5, 9, 0, 4, 10, 14]; // 5x3 칸, 7번은 더미
const cell = i => { const cw = G.W / 5, rh = G.floorH / 3; return [cw * (i % 5) + (cw - G.fw) / 2, G.floorY + rh * (i / 5 | 0) + (rh - G.fh) / 2]; };
const put = (c, x, y, w, z) => { const s = cards[c].style; s.width = w + 'px'; s.height = w * RATIO + 'px'; s.transform = `translate(${x}px,${y}px)`; s.zIndex = z; cards[c]._at = [x, y, w]; };
function spots(floor) {
  const ms = [...new Set(floor.map(E.mon))];
  for (const m in spot) if (!ms.includes(+m)) delete spot[m];
  for (const m of ms) if (spot[m] === undefined) spot[m] = CELLS.find(i => !Object.values(spot).includes(i));
}
const ORDER = { 광: 0, 열: 1, 띠: 2, 피: 3 };
function layout(v, still) {
  const shown = new Set(); let where = 'floor'; spots(v.floor);
  const use = (c, x, y, w, z) => { shown.add(c); cards[c].classList.toggle('still', !!still); put(c, x, y, w, z); cards[c].classList.remove('hid'); cards[c].dataset.where = where; cards[c].dataset.tag = where === 'hand' ? E.fresh(v, c) : ''; };
  const by = {};
  for (const c of v.floor) { const m = E.mon(c), k = by[m] = (by[m] ?? -1) + 1, [x, y] = cell(spot[m]); use(c, x + k * G.fw * .3 - G.fw * .12, y + k * 3, G.fw, 10 + k); }
  where = 'hand'; v.p[v.me].hand.forEach((c, i, a) => { // 두 줄
    const two = G.rows > 1 && a.length > 5, top = Math.ceil(a.length / 2), row = two && i >= top ? 1 : 0, n = two ? (row ? a.length - top : top) : a.length, j = row ? i - top : i;
    const step = Math.min(G.hw + 8, (G.W - G.hw - 12) / Math.max(n - 1, 1)), x0 = (G.W - step * (n - 1) - G.hw) / 2;
    use(c, x0 + j * step, G.handY + (two ? row : G.rows > 1 ? .5 : 0) * (G.hh + 4), G.hw, 30 + i);
  });
  let mv = false; where = 'cap';
  cnts.forEach((a, k) => a.forEach(n => { n.hidden = true; }));
  for (const b of [...setBox, ...capBtn]) b.hidden = true;
  for (let who = 0; who < v.p.length; who++) {
    const side = slot(v, who); if (side < 0 || side > 2) continue;
    const cap = v.p[who].cap, g = [[], [], [], []], y = G.capY[side], ch = G.capH[side], cw = ch / RATIO;
    for (const c of cap) g[c === E.KUKJIN && v.p[who].kuk ? 3 : ORDER[E.CARD[c].k]].push(c);
    const cb = capBtn[side]; cb.hidden = !cap.length; cb.style.cssText = `top:${y - 8}px;height:${ch + 16}px`; cb.setAttribute('aria-label', `${who === v.me ? '내가' : nm(who) + ' 님이'} 먹은 패 펼쳐 보기`);
    const has = E.sets(v, who), box = setBox[side]; box.hidden = false; box.style.cssText = side ? `top:${y}px` : `top:${y}px;height:${ch}px`;
    box.replaceChildren(...has.map(t => el('span', t.have > 2 ? 'done' : t.cut ? 'cut' : t.have > 1 ? 'near' : '', `${t.name} ${t.have > 2 ? (t.name === '고도리' ? 5 : 3) + '점' : t.cut ? '끊김' : t.have + '/3'}`)));
    const room = G.W - 16 - 18 - (has.length ? 76 : 0), full = g.map(a => a.length ? cw + (a.length - 1) * cw * .5 : 0), sum = full.reduce((a, b) => a + b, 0), fix = g.filter(a => a.length).length * cw;
    const k = sum > room ? (room - fix) / (sum - fix) : 1; let x = 8;
    g.forEach((a, i) => {
      a.sort((p, q) => p - q).forEach((c, j) => use(c, x + j * cw * .5 * k, y, cw, 10 + j));
      const n = cnts[side][i], pi = i === 3 ? a.reduce((s, c) => s + (c === E.KUKJIN ? 2 : E.CARD[c].n), 0) : a.length;
      n.hidden = !a.length; n.textContent = ['광', '열', '띠', '피'][i] + ' ' + pi; n.classList.toggle('hot', pi >= [3, 5, 5, 10][i]);
      n.style.transform = `translate(${x}px,${side ? y + ch - 6 : y - 11}px)`;
      if (i === 1 && who === v.me && E.canMove(v.p[who]) && v.phase !== 'end') { mv = true; moveBtn.style.transform = `translate(8px,${y - 54}px)`; }
      if (a.length) x += cw + (a.length - 1) * cw * .5 * k + 6;
    });
  }
  moveBtn.hidden = !mv;
  cards.forEach((b, c) => { if (!shown.has(c)) b.classList.add('hid'); b.tabIndex = -1; });
  const [dx, dy] = cell(7);
  piles.forEach((p, i) => { p.hidden = v.deck <= i * 7; p.style.cssText = `width:${G.fw}px;height:${G.fh}px;transform:translate(${dx - i * 2}px,${dy - i * 2}px);z-index:${50 + i}`; });
  const dn = $('#deckN'); dn.textContent = v.deck || ''; dn.style.cssText = `width:${G.fw}px;transform:translate(${dx - 4}px,${dy + G.fh / 2 - 12}px)`;
  $('#hint').style.top = G.capY[0] - 47 + 'px';
  restEl.className = resting(v) ? 'me' : ''; restEl.style.top = (resting(v) ? G.handY + 4 : G.floorY - 15) + 'px';
  restEl.textContent = v.out === undefined ? '' : resting(v) ? `이번 판은 쉬면서 구경해요. 내 돈 ${won(v.money[v.me])}` : '쉼 ' + nm(v.out);
  cheerBar(v);
  const m = v.mission;
  const own = m ? m.cards.map(c => v.p.findIndex(P => P.cap.includes(c))) : [], who = [...new Set(own.filter(i => i >= 0))], lost = who.length > 1;
  if (!goal.hidden) { // 판 위 줄에 늘 보이는 미션: 모을 패, 누가 몇 장 모았는지
    goal.className = !m ? '' : lost ? 'on lost' : own.every(i => i === v.me) ? 'on done' : 'on'; goal.style.cssText = '';
    if (!m) goal.textContent = '미션은 한 바퀴 돌면 나옵니다';
    else goal.replaceChildren(el('b', '', `미션 x${m.x}`), el('span', '', m.name), ...m.cards.map((c, i) => Object.assign(new Image(), { src: src(c), alt: '', className: own[i] < 0 ? '' : own[i] === v.me ? 'my' : 'his' })), el('small', '', lost ? '나뉘어서 실패' : who.length && who[0] !== v.me ? `${nm(who[0])} ${own.filter(i => i >= 0).length}/${own.length}` : `내 패 ${own.filter(i => i === v.me).length}/${own.length}`));
  }
  cards.forEach((b, c) => b.classList.toggle('aim', !!m && !lost && m.cards.includes(c) && b.dataset.where !== 'cap'));
  bars(v);
}
function bars(v) {
  if (!cheers.hidden) cheerBar(v);
  voiceBtn.hidden = !net || T.who.filter(x => x !== 'bot').length < 2;
  for (let i = 0; i < v.p.length; i++) {
    const k = slot(v, i); if (k < 0 || k > 2) continue;
    const b = $(['#barMe', '#barOpp', '#barOpp2'][k]), P = v.p[i], s = E.score(P).total, sc = b.querySelector('.sc'), tg = b.querySelector('.tags');
    b.querySelector('.nm').textContent = T.names[i] || (i === v.me ? '나' : '상대');
    b.classList.toggle('on', v.turn === i && v.phase !== 'end');
    sc.replaceChildren(s + '점 ', el('small', '', won(v.money[i])));
    tg.replaceChildren(...[P.go && P.go + '고', P.shake && '흔듦 ' + P.shake, v.carry > 1 && !k && '이번 판 x' + v.carry, i !== v.me && { on: '음성', mute: '음성 끔' }[Voice.state(T.who[i])]].filter(Boolean).map(t => el('span', '', t)));
    if (!k) b.classList.toggle('watch', i !== v.me);
    const n = i === v.me ? 0 : P.hand, bk = b.querySelector('.backs');
    while (bk.children.length > n) bk.lastChild.remove(); while (bk.children.length < n) bk.append(el('i'));
  }
}

/* ---------- 크게 보여 주기 ---------- */
const rect = c => { const [x, y, w] = cards[c]._at; return { x: G.x + x, y: G.y + y, k: w / G.bw }; };
const tf = (r, rot = 0) => `translate(${r.x}px,${r.y}px) scale(${r.k}) rotate(${rot}deg)`;
const BIG = () => ({ x: G.bx, y: G.by, k: 1 });
const anim = (n, fr, o) => { const a = n.animate(fr, { fill: 'forwards', ...o, duration: document.hidden ? 1 : calm ? o.duration * .5 : o.duration }); return Promise.race([a.finished.catch(() => {}), sleep(o.duration + 120)]); };
let bigCard = null;
// 한 그림의 주소를 바꿔 쓰면 새 그림이 풀릴 때까지 앞서 낸 패가 보인다(사파리). 패마다 그림을 따로 두고 미리 풀어 둔다
const faces = E.CARD.map(d => { const m = Object.assign(new Image(), { src: src(d.id), alt: '' }); m.decode().catch(() => {}); return m; });
function bigFace(c) { fly.querySelector('img').replaceWith(faces[c]); bigCard = c; }
function bigShow(c, from, turn) { // 작은 패가 눈앞으로 커지며 다가온다
  bigFace(c); fly.style.visibility = 'visible'; $('#veil').classList.add('on');
  if (turn) anim(fly.firstElementChild, [{ transform: 'rotateY(180deg)' }, { transform: 'rotateY(180deg)', offset: .25 }, { transform: 'rotateY(0)' }], { duration: 320, easing: 'ease-out' });
  else fly.firstElementChild.getAnimations().forEach(a => a.cancel());
  return anim(fly, [{ transform: tf(from) }, { transform: tf(BIG()) }], { duration: turn ? 300 : 170, easing: 'cubic-bezier(.2,1.1,.4,1)' });
}
function bigHide() { mates([]); fly.style.visibility = 'hidden'; $('#veil').classList.remove('on'); $('#cap').classList.remove('on'); bigCard = null; }
// 바닥의 짝을 큰 패 옆에 나란히 보여 준다
function mates(cs) { const m = $('#mates'); m.style.cssText = `left:${G.bx + G.bw + 8}px;top:${G.by + 10}px;width:${Math.min(G.bx - 14, (G.bh - 20) / Math.max(cs.length, 2) / RATIO - 4)}px`; m.replaceChildren(...cs.map(c => Object.assign(new Image(), { src: src(c), alt: '' }))); }
function caption(a, b) { const c = $('#cap'); c.replaceChildren(a, el('small', '', b)); c.classList.add('on'); }
async function slam(c, hit) { // 내리꽂기
  const to = rect(c), r0 = { ...BIG(), k: 1.12, x: G.bx - G.bw * .06, y: G.by - G.bh * .1 };
  $('#cap').classList.remove('on'); $('#veil').classList.remove('on'); mates([]);
  await anim(fly, [{ transform: tf(BIG()) }, { transform: tf(r0, -4), offset: .35, easing: 'cubic-bezier(.7,0,1,.6)' }, { transform: tf(to) }], { duration: 250 });
  cards[c].classList.remove('hid'); bigHide(); S.play(hit ? 'hit' : 'slap'); S.buzz(hit ? 25 : 12);
  const at = mid(c); if (hit) FX.hit(...at, E.mon(c)); else FX.tap(...at); jolt('jolt');
}
const mid = c => { const r = rect(c); return [r.x + r.k * G.bw / 2, r.y + r.k * G.bh / 2]; }; // 패의 한가운데
const jolt = k => { board.classList.remove('jolt', 'quake'); void board.offsetWidth; board.classList.add(k); };
const center = () => [innerWidth / 2, innerHeight * .45];
const GO = ['', '원', '투', '쓰리', '포', '파이브', '식스', '세븐', '에잇', '나인', '텐']; // 화면에는 1고, 말로는 원고
async function shout(t, speak = t, look = '') { // look: 글자 빛깔
  const s = $('#shout'); s.className = look; s.textContent = t; s.style.fontSize = Math.min(innerWidth / (t.length * .62 + .6), 150) + 'px'; S.say(speak);
  await anim(s, [{ opacity: 0, transform: 'scale(3.4) rotate(-14deg)' }, { opacity: 1, transform: 'scale(.86) rotate(-3deg)', offset: .16 }, { opacity: 1, transform: 'scale(1.12) rotate(-6deg)', offset: .28 }, { opacity: 1, transform: 'scale(1) rotate(-5deg)', offset: .38 }, { opacity: 1, transform: 'scale(1.03) rotate(-5deg)', offset: .78 }, { opacity: 0, transform: 'scale(1.5) rotate(-5deg)' }], { duration: 950, easing: 'ease-out' });
}

/* ---------- 쉬는 사람의 응원 ---------- */
// [단추, 응원 말, 소리, 이펙트, 소리 내어 읽을 말]. 말이 빈 것은 이펙트만 보인다
const CHEER = [
  ['화이팅', '화이팅!', 'join', (x, y) => FX.take(x, y, true), '화이팅!'],
  ['박수', '짝짝짝!', 'clap', (x, y) => FX.bolt(x, y)],
  ['꽃', '꽃을 던졌어요', 'good', (x, y) => FX.petals(x, y, 46, 3, 620)],
  ['하트', '하트를 보냈어요', 'set', (x, y) => FX.hearts(x, y)],
  ['엽전', '엽전을 뿌렸어요', 'coins', () => FX.coins(24)],
  ['고!', '못 먹어도 고!', 'go', () => FX.fire(1), '못 먹어도 고!'],
];
const sitting = (v, i) => Number.isInteger(i) && i >= 0 && i < v.p.length && i !== v.out;
let side = -1, cheerAt = 0, heardAt = 0; // side: 응원할 사람, -1이면 모두
function cheerBar(v) {
  cheers.hidden = !resting(v) || v.phase === 'end'; if (cheers.hidden) return;
  if (!sitting(v, side)) side = -1;
  cheers.style.top = G.handY + 26 + 'px';
  const key = JSON.stringify([side, v.out, T.names]); if (cheers.dataset.key === key) return; cheers.dataset.key = key; // 누르는 중에 단추가 바뀌지 않게
  const pick = el('div', 'who'), row = el('div', 'do'); pick.setAttribute('role', 'group'); pick.setAttribute('aria-label', '응원할 사람');
  for (const i of [-1, ...v.p.map((_, j) => (v.me + 1 + j) % v.p.length).filter(j => j !== v.out)]) { const b = el('button', '', i < 0 ? '모두' : nm(i)); b.setAttribute('aria-pressed', i === side); b.onclick = () => { side = i; S.play('tick'); cheerBar(V); }; pick.append(b); }
  CHEER.forEach(([t], k) => { const b = el('button', '', t); b.onclick = () => { if (Date.now() - cheerAt < 900) return; cheerAt = Date.now(); S.unlock(); if (net) net.send({ t: 'c', k, to: side }); cheer(V, k, side); }; row.append(b); });
  cheers.replaceChildren(pick, row);
}
// 응원은 놀이를 기다리게 하지 않는다: 말풍선과 이펙트만 잠깐 얹고 누르는 것을 막지 않는다
function cheer(v, k, to) {
  const [, t, sound, fx, speak] = CHEER[k], all = !sitting(v, to), bar = all ? null : $(['#barMe', '#barOpp', '#barOpp2'][slot(v, to)]).getBoundingClientRect();
  const y = dlg.open ? 70 : !bar ? G.y + G.floorY + G.floorH / 2 : bar.top > innerHeight / 2 ? G.y + G.capY[0] + G.capH[0] / 2 : bar.bottom + 30;
  document.querySelectorAll('.cheer').forEach(x => x.remove());
  const d = el('div', 'cheer'); d.setAttribute('role', 'status'); d.append(el('small', '', `${nm(v.out)} 님이 ${all ? '모두에게' : to === v.me ? '나에게' : nm(to) + ' 님에게'}`), el('b', '', t)); d.style.top = y + 'px';
  (dlg.open ? dlg : document.body).append(d); setTimeout(() => d.remove(), 2200); // 고, 스톱을 고르는 창 위에도 보인다
  S.play(sound, 1); fx(innerWidth / 2, y); if (to === v.me) S.buzz(20);
  if (speak && !(window.speechSynthesis && speechSynthesis.speaking)) S.say(speak); // "쌌다" 같은 놀이의 말을 끊지 않는다
}
function cheered(m) { // 쉬는 사람이 보낸 것만, 너무 잦지 않게 받는다
  if (!V || V.out === undefined || T.who[V.out] !== m.from || !CHEER[m.k] || Date.now() - heardAt < 600) return;
  heardAt = Date.now(); cheer(V, m.k, m.to);
}

/* ---------- 지나간 일을 차례대로 다시 보여 주기 ---------- */
const without = (a, cs) => a.filter(c => !cs.includes(c));
function undo(v, e) { // 이 일이 일어나기 전의 판
  const P = e.p !== undefined && v.p[e.p], mine = e.p === v.me;
  const Q = e.e === 'steal' && v.p[e.q ?? 1 - e.p];
  const back = cs => { P.hand = mine ? [...P.hand, ...cs].sort((a, b) => a - b) : P.hand + cs.length; v.floor = without(v.floor, cs); };
  if (e.e === 'play') back([e.card]);
  else if (e.e === 'bomb') { back(e.cards); P.bomb -= e.cards.length - 1; P.shake--; }
  else if (e.e === 'pass') P.bomb++;
  else if (e.e === 'flip') { v.floor = without(v.floor, [e.card]); v.deck++; }
  else if (e.e === 'cap') { P.cap = without(P.cap, e.cards); v.floor = [...v.floor, ...e.cards]; }
  else if (e.e === 'steal') { P.cap = without(P.cap, [e.card]); Q.cap = [...Q.cap, e.card]; if (e.card === E.KUKJIN) { P.kuk = false; Q.kuk = true; } }
  else if (e.e === 'kuk') P.kuk = false;
  else if (e.e === 'go') P.go--;
  else if (e.e === 'bonus') { back([e.card]); P.cap = without(P.cap, [e.card]); }
  else if (e.e === 'draw') { P.hand = mine ? without(P.hand, [e.card]) : P.hand - 1; v.deck++; }
  else if (e.e === 'mission') v.mission = null;
  else if (e.e === 'tip') v.money = v.money.map((m, i) => m - e.pay[i]);
}
function redo(v, e) {
  const P = e.p !== undefined && v.p[e.p], mine = e.p === v.me;
  const out = cs => { P.hand = mine ? without(P.hand, cs) : P.hand - cs.length; v.floor = [...v.floor, ...cs]; };
  if (e.e === 'play') out([e.card]);
  else if (e.e === 'bomb') { out(e.cards); P.bomb += e.cards.length - 1; P.shake++; }
  else if (e.e === 'pass') P.bomb--;
  else if (e.e === 'flip') { v.floor = [...v.floor, e.card]; v.deck--; }
  else if (e.e === 'cap') { v.floor = without(v.floor, e.cards); P.cap = [...P.cap, ...e.cards]; }
  else if (e.e === 'steal') { const Q = v.p[e.q ?? 1 - e.p]; Q.cap = without(Q.cap, [e.card]); P.cap = [...P.cap, e.card]; if (e.card === E.KUKJIN) { Q.kuk = false; P.kuk = true; } }
  else if (e.e === 'kuk') P.kuk = true;
  else if (e.e === 'go') P.go++;
  else if (e.e === 'bonus') { P.hand = mine ? without(P.hand, [e.card]) : P.hand - 1; P.cap = [...P.cap, e.card]; }
  else if (e.e === 'draw') { P.hand = mine ? [...P.hand, e.card].sort((a, b) => a - b) : P.hand + 1; v.deck--; }
  else if (e.e === 'mission') v.mission = e.m;
  else if (e.e === 'tip') v.money = v.money.map((m, i) => m + e.pay[i]);
}
async function showEvent(v, e) {
  const mine = e.p === v.me, hand = mine ? null : { x: innerWidth / 2 - 15, y: [innerHeight - 60, G.y - 30, G.y + G.capY[2] - 34][slot(v, e.p)] ?? G.y, k: .1 };
  const pair = c => v.floor.some(x => x !== c && E.mon(x) === E.mon(c));
  if (e.e === 'deal') { S.play('deal'); await sleep(420); return; }
  if (e.e === 'play' || e.e === 'bonus') {
    const from = mine ? rect(e.card) : hand, already = bigCard === e.card;
    redo(v, e); layout(v); cards[e.card].classList.add('hid', 'still');
    if (!already) { S.play('lift'); await bigShow(e.card, from); }
    caption(name(e.card), (mine ? '' : nm(e.p) + ' 님 · ') + kind(e.card)); await sleep(mine ? 130 : 520);
    return slam(e.card, e.e === 'bonus' || pair(e.card));
  }
  if (e.e === 'draw') { S.play('flip'); redo(v, e); layout(v); return sleep(360); }
  if (e.e === 'flip') {
    const [x, y] = cell(7); redo(v, e); layout(v); cards[e.card].classList.add('hid', 'still');
    S.play('flip'); caption(name(e.card), kind(e.card)); await bigShow(e.card, { x: G.x + x, y: G.y + y, k: G.fw / G.bw }, true); await sleep(330);
    await slam(e.card, pair(e.card)); return sleep(160);
  }
  if (e.e === 'bomb') {
    S.play('boom'); S.buzz([30, 30, 30, 30, 80]); const at = pair(e.cards[0]) ? mid(v.floor.find(x => E.mon(x) === E.mon(e.cards[0]))) : center(); redo(v, e); layout(v);
    FX.boom(...at); jolt('quake'); return shout('폭탄!', '폭탄!', 'fire');
  }
  if (e.e === 'cap') {
    const made = () => E.score(v.p[e.p]).parts.map(x => x[0]).filter(n => /광$|단$|고도리/.test(n)).concat(v.mission && v.mission.cards.every(c => v.p[e.p].cap.includes(c)) ? '미션 완성' : []), had = made();
    await sleep(140); redo(v, e); layout(v); S.play('take', e.cards.length); await sleep(330); e.cards.forEach(c => FX.take(...mid(c), E.CARD[c].k === '광'));
    for (const n of made().filter(n => !had.includes(n))) { S.play('set'); S.buzz([20, 40, 60]); FX.rays(...center()); FX.petals(...center(), 40, E.mon(e.cards[0]), 620); await shout(n + '!', n, 'gold'); } // 족보를 채운 순간
    return;
  }
  if (e.e === 'steal') { // 누구 피를 걷어 가는지 크게 보여 준다
    const from = rect(e.card), q = e.q ?? 1 - e.p; cards[e.card].classList.add('hid'); S.play('steal');
    await bigShow(e.card, from); caption(`${q === v.me ? '내' : nm(q) + ' 님'} 피를 ${mine ? '내가' : nm(e.p) + ' 님이'} 가져감`, e.why); await sleep(750);
    redo(v, e); layout(v, true); cards[e.card].classList.add('hid'); await anim(fly, [{ transform: tf(BIG()) }, { transform: tf(rect(e.card)) }], { duration: 240, easing: 'ease-in' });
    cards[e.card].classList.remove('hid'); bigHide(); S.play('take', 1); FX.take(...mid(e.card)); return sleep(120);
  }
  if (e.e === 'dry') { const h = $('#hint'); say(e.why + ': ' + (e.end ? '마지막 패라 피를 걷지 않아요' : '걷어 올 피가 없어요')); await sleep(1300); h.textContent = ''; return; }
  if (e.e === 'kuk') { redo(v, e); layout(v); S.play('take', 2); FX.petals(...center(), 50, 9, 560); return shout('국진은 쌍피!', '국진은 쌍피!', 'gold'); }
  if (e.e === 'say') {
    S.play(e.t === '뻑' ? 'bad' : 'good'); const [fx, look] = { 뻑: ['mud', 'dark'], 쪽: ['hearts', 'pink'], 따닥: ['bolt', 'ice'], 자뻑: ['rays', 'gold'], 싹쓸이: ['sweep', 'gold'] }[e.t] || ['rays', 'gold'];
    fx === 'sweep' ? FX.sweep() : FX[fx](...center()); if (e.t !== '쪽') jolt(e.t === '싹쓸이' ? 'quake' : 'jolt'); return shout(e.t + '!', e.t + '!', look);
  }
  if (e.e === 'tip') { redo(v, e); layout(v); S.play('coins'); FX.coins(); return shout(`${e.t} ${won(e.pay[e.p])}`, e.t, 'gold'); }
  if (e.e === 'reveal') {
    S.play('shake'); const d = el('div', 'show'); d.append(...e.cards.map(c => Object.assign(new Image(), { src: src(c), alt: name(c) })));
    S.say(e.t); open([el('h2', 'red', e.t + '!'), d, el('p', '', (T.names[e.p] || '상대') + ', ' + name(e.cards[0]) + ' ' + e.cards.length + '장')]); d.classList.add('wag'); FX.petals(...center(), 46, E.mon(e.cards[0]), 620); if (e.t === '총통') FX.works(); await sleep(1700); return close();
  }
  if (e.e === 'stay') { S.play('tick'); return; }
  if (e.e === 'rest') {
    const d = el('div', 'show'), who = mine ? '나는' : nm(e.p) + ' 님은'; d.append(...e.cards.map(c => Object.assign(new Image(), { src: src(c), alt: name(c) + ' ' + kind(c) }))); S.play(e.pay ? 'steal' : 'flip'); if (e.pay) S.say('광 팔기');
    open([el('p', 'ttl', e.sell ? '광 팔기' : '죽기'), d, el('p', '', !e.sell ? `${who} 이번 판을 쉽니다.` : e.cards.length ? `${who} ${e.cards.length}장을 팔고 쉽니다. ${e.from.map(f => `${f.p === v.me ? '나' : nm(f.p)} ${won(f.pay)}`).join(', ')}씩 냅니다.` : `${who} 팔 패가 없어 그냥 쉽니다.`)]); await sleep(e.cards.length ? 2400 : 1400); return close();
  }
  if (e.e === 'mission') {
    redo(v, e); layout(v); S.play('good'); const d = el('div', 'show'); d.append(...e.m.cards.map(c => Object.assign(new Image(), { src: src(c), alt: name(c) })));
    S.say('미션'); open([el('h2', 'red', '미션'), d, el('p', 'ttl', `${e.m.name} 모으고 이기면 ${e.m.x}배`)]); FX.rays(...center()); await sleep(1900); return close();
  }
  if (e.e === 'go') { redo(v, e); layout(v); S.play('go', e.n); FX.fire(e.n); jolt(e.n > 2 ? 'quake' : 'jolt'); return shout(e.n + '고!', (GO[e.n] || e.n) + '고!', 'fire'); }
  if (e.e === 'stop') { S.play('ask'); FX.bolt(...center()); return shout('스톱!', '스톱!', 'ice'); }
  redo(v, e);
}
let seen = null, queued = null, running = false; // seen: 어디까지 보여 줬는지
async function render(v) {
  queued = v; if (running || (dlg.open && !locked)) return; // 메뉴를 보거나 글자를 적는 중이면 닫은 뒤에 보여 준다
  running = true; noGlow(); if (held !== null) hold(null);
  try {
    while (queued) {
      const t = queued; queued = null; close();
      const end = t.evBase + t.ev.length, fresh = seen === null ? (t.ev.length === 1 ? 0 : t.ev.length) : Math.max(0, Math.min(seen - t.evBase, t.ev.length));
      const evs = document.hidden ? [] : t.ev.slice(fresh);
      const d = structuredClone(t); for (const e of evs.slice().reverse()) undo(d, e);
      const more = evs.length > 0; d.phase = more ? 'play' : t.phase; seen = end; const grew = !V || V.p.length !== d.p.length || aims(d) === goal.hidden || resting(d) !== G.rest; V = d; if (grew) measure();
      if (evs[0] && evs[0].e === 'deal') spot = {};
      layout(d, !more); busy = true; $('#hint').textContent = '';
      try { for (const e of evs) await showEvent(d, e); } catch (e) { console.error(e); } // 보여 주다 잘못돼도 아래에서 맞는 판을 그리고 이어 간다
      bigHide(); V = t; layout(t); sent = null;
    }
  } finally { running = false; busy = false; }
  ask();
}

/* ---------- 내 차례에 묻기 ---------- */
let busy = false, sent = null;
const dlg = $('#dlg'); let locked = false;
function open(kids, low, lock = true) { dlg.className = low === 'mid' ? 'mid' : low ? 'low' : ''; // mid: 바닥 칸에 맞춰 띄워 먹은 패가 보이게 한다
  dlg.replaceChildren(...kids); locked = lock; if (!dlg.open) dlg.showModal(); dlg.scrollTop = 0; }
function close() { if (dlg.open) dlg.close(); }
dlg.addEventListener('cancel', e => { if (locked) e.preventDefault(); });
dlg.addEventListener('close', () => { if (!locked) { locked = true; if (running) return; if (queued) render(queued); else ask(); } });
const stick = r => { r.classList.add('stick'); return r; }; // 내용이 길어 넘쳐도 늘 보이는 단추 줄
const row = (...b) => { const r = el('div', 'row'); r.append(...b); return r; };
const noGlow = () => { passBtn.hidden = true; cards.forEach(b => b.classList.remove('can', 'mate')); }; // 테두리는 ask()가 내 차례에만 다시 두른다
// 짝이 맞는 손패와 바닥 패를 달마다 다른 색으로 묶는다. 짝이 이어지는 동안은 차례가 바뀌어도 같은 색
const RING = ['#ffd34d', '#3fc8ff', '#ff6fdc', '#8dff5a', '#ff9a2e', '#b99bff', '#ffffff', '#19e0b5'], rings = Array(8).fill(null);
function ringUp(hand, floor) {
  const on = [...new Set(hand.map(E.mon))].filter(m => floor.some(x => E.mon(x) === m));
  rings.forEach((m, i) => { if (!on.includes(m)) rings[i] = null; });
  for (const m of on) if (!rings.includes(m) && rings.includes(null)) rings[rings.indexOf(null)] = m; // shortcut: 짝이 아홉 달 넘게 맞으면 나머지는 금색, 그런 판이 잦으면 색을 늘린다
  cards.forEach((b, c) => { const i = rings.indexOf(E.mon(c)); b.style.setProperty('--ring', RING[E.plus(c) || i < 0 ? 0 : i]); b.classList.toggle('mate', i >= 0 && floor.includes(c)); });
}
function send(a) { if (sent) return; sent = a; noGlow(); close(); T.act(a); setTimeout(() => { if (sent === a && !running) waitHint(); }, 1200); }
const waitHint = () => say('방 만든 폰의 답을 기다리는 중');
// 지금 누가 무엇을 하는 중인지. 내 차례는 금색, 남의 차례는 그 사람 이름줄과 같은 빨간색
function say(t, me) { const h = $('#hint'); h.textContent = t; h.className = (me ? 'me' : '') + (moveBtn.hidden ? '' : ' side'); h.style.marginTop = moveBtn.hidden || passBtn.hidden ? '' : '-50px'; /* 단추가 둘이면 그 위로 */ h.style.fontSize = Math.min(19, (G.W - 50 - (moveBtn.hidden ? 0 : 130)) / Math.max(t.length, 1) * 1.15) + 'px'; h.getAnimations().forEach(a => { a.cancel(); a.play(); }); }
const refused = () => { sent = null; if (!running) { close(); bigHide(); layout(V); ask(); } }; // 판정하는 쪽이 받지 않으면 다시 묻는다
// 판돈까지 새로 시작: 상대가 동의해야 한다
let asking = 0; // 내가 다시 시작을 물은 판 번호
const ruleName = r => { const ch = E.OPTS.filter(o => E.has(r, o[0]) !== o[r.say ? 3 : 2]); return (r.say ? '세이클럽 룰' : '기본 룰') + (ch.length ? ` (${ch.map(o => o[1] + (E.has(r, o[0]) ? ' 넣음' : ' 뺌')).join(', ')})` : ''); };
const fresh = r => `${ruleName(r)}, 각자 ${won(r.stake)}씩, 1점에 ${won(r.per)}, 돈이 떨어지면 ${r.debt ? '마이너스로 계속' : '끝'}. 이렇게 새로 시작`;
const nm = i => T.names[i] || '상대', foes = v => v.p.map((_, i) => i).filter(i => i !== v.me);
function resetAsk() { const k = stakes(V.rule); open([el('p', 'ttl', '새로 시작할까요?'), el('p', '', '지금 판과 딴 돈은 없던 일이 되고, 모두 아래 판돈으로 시작합니다.' + (net ? V.p.length > 2 ? ' 모두 동의해야 합니다.' : ' 상대도 동의해야 합니다.' : '')), k, row(button('새로 시작', 'red', () => { const rule = k.val(); if (rule) send({ t: 'reset', rule }); }), button('취소', '', close))], true, false); }
const terms = r => `${ruleName(r)}, 1점에 ${won(r.per)}, 돈이 떨어지면 ${r.debt ? '마이너스로 계속' : '끝'}`;
function ruleAsk() { const k = stakes(V.next || V.rule, true); open([el('p', 'ttl', '룰을 바꿀까요?'), el('p', '', '딴 돈은 그대로 두고 다음 판부터 바뀝니다.' + (net ? V.p.length > 2 ? ' 모두 동의해야 합니다.' : ' 상대도 동의해야 합니다.' : '')), k, stick(row(button('바꾸기', 'red', () => { const rule = k.val(); if (rule) send({ t: 'reset', soft: true, rule }); }), button('취소', '', close)))], true, false); }
// 룰이 바뀌기로 정해졌을 때와 바뀐 룰로 새 판이 시작될 때 알린다
let nextAt = 0, ruleNow = '';
function ruleNews(v) {
  if (v.next && v.nextAt !== nextAt) { nextAt = v.nextAt; asking = 0; toast('다음 판부터 이렇게 칩니다. ' + terms(v.next)); }
  const t = ruleName(v.rule) + v.rule.per; if (ruleNow && t !== ruleNow) toast('이번 판부터 이렇게 칩니다. ' + terms(v.rule)); ruleNow = t;
}
function resetWait(v) {
  const left = foes(v).filter(i => !v.yes.includes(i)).map(nm).join(', ');
  if (v.yes.includes(v.me)) { asking = v.game; open([el('p', '', left + ' 님에게 ' + (v.soft ? '룰을 바꿀지' : v.owe ? '마이너스로 계속할지' : '새로 시작할지') + ' 물어봤어요.'), row(button('그만두기', '', () => { asking = 0; send({ t: 'noreset' }); }))], true); }
  else { S.play('ask'); open([el('p', 'ttl', v.soft ? '룰을 바꿀까요?' : v.owe ? '마이너스로 계속할까요?' : '새로 시작할까요?'), el('p', '', v.soft ? `${nm(v.reset)} 님이 다음 판부터 이렇게 치자고 해요. ${terms(v.newRule)}. 딴 돈은 그대로입니다.` : v.owe ? `${nm(v.reset)} 님이 끝내지 말고 이어서 치자고 해요. 못 낸 돈은 마이너스로 남습니다.` : `${nm(v.reset)} 님이 ${fresh(v.newRule || v.rule)}하자고 해요. 지금 판과 딴 돈은 없던 일이 됩니다.`), row(button('좋아요', 'red', () => send({ t: 'reset' })), button(v.soft ? '그대로 치기' : v.owe ? '아니요' : '이어서 치기', '', () => send({ t: 'noreset' })))], true); }
}
function ask() {
  const v = V; if (!v || running) return;
  const my = v.turn === v.me, me = v.p[v.me], opp = nm(my ? foes(v)[0] : v.turn), h = $('#hint');
  const play = my && v.phase === 'play' && !sent;
  cards.forEach((b, c) => { const on = play && me.hand.includes(c); b.tabIndex = on ? 0 : -1; b.classList.toggle('can', on && (E.plus(c) || v.floor.some(x => E.mon(x) === E.mon(c)))); });
  ringUp(play ? me.hand : [], v.floor);
  backBtn.hidden = !(v.phase === 'end' && peek === v.game); passBtn.hidden = !(play && me.bomb); passBtn.style.cssText = `right:8px;top:${G.capY[0] - 52}px`;
  passBtn.textContent = '뒤집기만 하기 ' + me.bomb;
  const doing = { play: '패를 고르는 중', gostop: '고/스톱 고민 중', pick: '먹을 패를 고르는 중', kuk: '국진 둘 곳을 고르는 중', sell: '칠지 고르는 중', chong: '고르는 중' }[v.phase];
  say(my ? play ? passBtn.hidden && moveBtn.hidden ? '내 차례! 패를 고르세요' : '내 차례!' : '' : doing ? `${opp} 님이 ${doing}` : '', my);
  if (play && !askedTurn) { askedTurn = true; S.play('turn'); S.buzz(20); clearTimeout(nudge); nudge = setTimeout(() => { if (V === v && !sent && !document.hidden) { S.play('turn'); S.buzz([20, 80, 20]); say(h.textContent, true); } }, 20000); } if (!my) askedTurn = false;
  if (menuSoon) { menuSoon = false; $('#menuBtn').classList.remove('wait'); if (v.phase !== 'end' && v.reset == null) return $('#menuBtn').onclick(); } // 패가 움직이는 동안 누른 메뉴
  ruleNews(v);
  if (sent) return waitHint(); // 답을 기다리는 동안 듣지 않는 버튼을 보이지 않는다
  if (moveNow(v)) return;
  if (v.reset != null) return resetWait(v);
  if (swap()) return;
  if (asking && v.over) asking = 0; // 파산 화면에서 거절되면 그 화면으로 돌아간다
  if (asking) { const same = asking === v.game; asking = 0; if (same) return open([el('p', '', (v.p.length > 2 ? (v.soft ? '지금 룰 그대로' : '이어서') + ' 치자는 사람이 있어요.' : opp + ` 님이 ${v.soft ? '지금 룰 그대로' : '이어서'} 치자고 했어요.`)), row(button('닫기', 'red', close))], true, false); }
  if (v.phase === 'pick' && my) {
    const two = el('div', 'two'), tips = E.advise(v, nm); S.play('ask');
    two.append(...tips.map(({ c, list, pick }) => { const b = el('button', pick ? 'pick' : ''); b.append(Object.assign(new Image(), { src: src(c), alt: name(c) }), el('span', '', kind(c)), ...(pick ? [el('b', '', '추천')] : []), ...list.map(t => el('small', '', t))); b.onclick = () => { S.play('lift'); send({ t: 'pick', card: c }); }; return b; }));
    open([el('p', '', '어느 패를 먹을까요?' + (tips.some(t => t.pick) ? '' : ' 어느 쪽이든 비슷해요.')), two], 'mid');
  } else if (v.phase === 'sell' && my) {
    const late = (v.me + 2) % v.p.length === v.lead, end = (v.lead + v.p.length - 1) % v.p.length; S.play('ask');
    open([el('p', 'ttl', '이번 판 칠까요?'), el('p', '', `선은 ${nm(v.lead)} 님. ` + (late ? `내가 치면 ${nm(end)} 님이 광을 팔고 쉽니다.` : `나와 다음 사람이 다 치면 ${nm(end)} 님이 광을 팔고 쉽니다.`) + ' 죽으면 돈을 내지도 받지도 않습니다.'),
      row(button('치기', 'red', () => send({ t: 'stay' })), button('죽기', '', () => send({ t: 'die' })))], true);
  } else if (v.phase === 'chong' && my) {
    const four = me.hand.filter(c => me.hand.filter(x => E.mon(x) === E.mon(c)).length === 4).slice(0, 4), d = el('div', 'show'), win = E.SEATS[v.p.length].win; d.append(...four.map(c => Object.assign(new Image(), { src: src(c), alt: name(c) }))); S.play('ask');
    open([el('h2', 'red', '총통'), d, el('p', '', '같은 월 네 장이 들어왔어요. 바로 이기거나, 이어서 치며 흔들고 폭탄까지 노릴 수 있어요.'),
      row(button(`${win}점으로 이기기`, 'red', () => send({ t: 'chong', stop: true })), button('이어서 치기', '', () => send({ t: 'chong' })))], true);
  } else if (v.phase === 'kuk' && my) {
    const d = el('div', 'show'), a = E.score(me).total, b = E.tally(me.cap, true).total; d.append(Object.assign(new Image(), { src: src(E.KUKJIN), alt: name(E.KUKJIN) })); S.play('ask');
    open([el('p', 'ttl', '국진을 쌍피로 넘길까요?'), d, el('p', '', '넘기면 못 되돌려요. 나중에 넘겨도 됩니다.'),
      row(button(`쌍피로 (${b}점)`, 'red', () => send({ t: 'kuk', pi: true })), button(`열끗으로 (${a}점)`, '', () => send({ t: 'kuk' })))], 'mid');
  } else if (v.phase === 'gostop' && my) {
    const pi = E.canMove(me) && E.tally(me.cap, true).total; S.play('ask');
    open([...foes(v).filter(i => i !== v.out).sort((a, b) => slot(v, a) - slot(v, b)).map(i => foeBox(v, i)), myBox(v), el('p', 'ttl', `지금 스톱하면 ${won(E.settle(v, v.me).each.reduce((a, e) => a + (v.rule.debt ? e.points * v.rule.per : Math.min(e.points * v.rule.per, v.money[e.p])), 0))}`), el('p', '', me.go + 1 >= 3 ? `고를 부르면 ${me.go + 1}고, 이기면 점수가 ${2 ** (me.go - 1)}배` : '고를 부르면 이겼을 때 1점 더. 대신 지면 고박으로 ' + (v.p.length > 2 ? '다른 사람 몫까지 냅니다' : '2배')),
      stick(row(button('고', 'red big', () => send({ t: 'go' })), button('스톱', 'big', () => send({ t: 'stop' })))), ...(pi >= E.SEATS[v.p.length].win && pi > me.goAt ? [row(button(`국진을 쌍피로 넘기기 (${pi}점)`, 'line', () => send({ t: 'kuk', pi: true })))] : [])], true);
  } else if (v.phase === 'end' && peek !== v.game) result(v);
}
function strip(P, hand) { // 먹은 패를 종류별로 작게 늘어놓는다. 내 것과 상대 것을 위아래로 견주어 보게
  const g = hand ? [hand] : [[], [], [], []], d = el('div', hand ? 'strip one' : 'strip'); if (!hand) for (const c of P.cap) g[c === E.KUKJIN && P.kuk ? 3 : ORDER[E.CARD[c].k]].push(c);
  g.forEach((a, i) => { if (!a.length && hand) return; const s = el('span', 'grp'), t = el('span', 'pics'); t.append(...a.sort((x, y) => x - y).map(c => Object.assign(new Image(), { src: src(c), alt: name(c) })));
    s.append(t, el('small', '', (hand ? '손패' : ['광', '열', '띠', '피'][i]) + ' ' + (i === 3 ? a.reduce((n, c) => n + (c === E.KUKJIN ? 2 : E.CARD[c].n), 0) : a.length))); d.append(s); });
  return d;
}
function showCap(i) { // 먹은 패를 겹치지 않게 펼친다. 아무 데나 누르면 닫힌다
  const P = V.p[i], s = E.score(P), d = el('div', 'spread'), g = [[], [], [], []]; if (dlg.open || !P.cap.length) return; S.unlock(); S.play('lift');
  for (const c of P.cap) g[c === E.KUKJIN && P.kuk ? 3 : ORDER[E.CARD[c].k]].push(c);
  d.append(el('p', 'ttl', `${i === V.me ? '내가' : nm(i) + ' 님이'} 먹은 패 · ${s.total}점`)); if (s.parts.length) d.append(el('p', '', s.parts.map(p => p[0] + ' ' + p[1]).join(' · ')));
  g.forEach((a, k) => { if (!a.length) return; const w = el('div', 'fan4'); w.append(...a.sort((x, y) => x - y).map(c => Object.assign(new Image(), { src: src(c), alt: name(c) })));
    d.append(el('h3', '', ['광', '열끗', '띠', '피'][k] + ' ' + (k === 3 ? s.pi : a.length) + '장'), w); });
  d.onclick = close; open([d, stick(row(button('닫기', 'red', close)))], false, false);
}
function foeBox(v, i) { // 고/스톱을 고를 때 상대의 점수와 위협. 판처럼 어두운 바탕
  const t = E.threat(v, i), d = el('div', 'foe'), h = el('b'); h.append(el('i', '', '상대'), nm(i) + ' ', el('em', '', t.score + '점'), el('small', '', ` 손패 ${v.p[i].hand}장`));
  d.append(h, el('p', t.one ? 'hot' : '', t.score >= t.need ? '다음 차례에 바로 날 수 있어요' : t.one ? '한 장만 더 먹어도 날 수 있어요' : `날 때까지 ${t.need - t.score}점 남음`), strip(v.p[i]));
  if (t.list.length) { const w = el('p', 'risk'); w.append(...t.list.map(x => el('span', '', x))); d.append(w); } return d;
}
function myBox(v) { // 내 것은 밝은 바탕에 금테. 판처럼 상대 아래에 둔다
  const me = v.p[v.me], s = E.score(me), d = el('div', 'foe mine'), h = el('b'); h.append(el('i', '', '나'), el('em', '', s.total + '점'));
  d.append(h, el('p', '', s.parts.map(p => p[0] + ' ' + p[1]).join(' · ')), strip(me)); if (me.hand.length) d.append(strip(me, me.hand.slice())); return d;
}
// 결과를 한 줄씩 빠르게 세어 준다. 누르면 바로 다 보여 준다. rows: [줄, 세는 법]
function countUp(rows, out) {
  let n = 0, i = 0, end = false; const all = () => { end = true; rows.forEach(([r]) => r.classList.remove('wait')); out.textContent = rows.reduce((a, [, f]) => f ? f(a) : a, 0) + '점'; };
  if (calm || document.hidden) return all();
  rows.forEach(([r]) => r.classList.add('wait')); out.textContent = '0점'; dlg.addEventListener('pointerdown', all, { once: true });
  (async () => {
    await sleep(250);
    for (const [r, f] of rows) {
      if (end || !dlg.contains(r)) break;
      r.classList.remove('wait'); const from = n; if (f) n = f(n);
      if (n !== from) { S.play('take', 1); for (let k = 1; k <= 4 && !end; k++) { out.textContent = Math.round(from + (n - from) * k / 4) + '점'; await sleep(35); } out.animate([{ transform: 'scale(1.25)' }, { transform: 'none' }], 120); }
      await sleep(f ? 110 : 60);
    }
    dlg.removeEventListener('pointerdown', all); all();
  })();
}
let nudge = 0, askedTurn = false, sounded = 0, peek = 0; // peek: 결과를 접고 판을 보는 중인 판 번호
const backBtn = el('button', '', '결과 보기'); backBtn.id = 'backBtn'; backBtn.hidden = true; board.append(backBtn); backBtn.onclick = () => { peek = 0; backBtn.hidden = true; ask(); };
function result(v) {
  const r = v.res, win = r.w === v.me, three = v.p.length > 2, opp = nm(foes(v)[0]), kids = [], broke = v.over ? v.p.map((_, i) => i).filter(i => !v.money[i]) : [];
  const title = r.w < 0 ? '나가리' : resting(v) && !broke.includes(v.me) ? '쉰 판' : broke.includes(v.me) ? '판돈 소진' : win ? (v.over && !three ? '다 땄다!' : '이겼다!') : '졌다';
  const first = sounded !== v.game, steps = [], out = el('p', 'count'); if (first) { sounded = v.game; S.play(r.w < 0 ? 'bad' : resting(v) ? 'good' : win ? 'win' : 'lose'); if (win) S.buzz([40, 60, 120]); if (v.over) S.say(title.replace('!', '')); }
  kids.push(title === '쉰 판' ? el('p', 'ttl', title) : el('h2', win ? 'red' : '', title)); // 붓글씨 글꼴에 없는 글자
  if (r.w < 0) kids.push(el('p', '', '승부가 나지 않았어요.' + (v.over ? '' : ` 다음 판 점수는 ${v.carry}배입니다.`)));
  else {
    const t = el('table'), tr = (a, b, c, f) => { const x = el('tr', c); x.append(el('td', '', a), el('td', '', b)); t.append(x); steps.push([x, f]); }, mul = m => tr(m[0], 'x ' + m[1], 'x', n => n * m[1]);
    kids.push(out); r.lines.forEach(l => tr(l[0], l[1] + '점', '', n => n + l[1])); r.mult.forEach(mul);
    if (!three) {
      const e = (r.each || [r])[0]; if (r.each) e.mult.forEach(mul); // each가 없으면 옛 판에서 저장한 결과
      tr(win ? '내가 얻은 점수' : nm(r.w) + ' 님이 얻은 점수', r.points + '점', 't'); tr(`1점에 ${won(v.rule.per)}`, won(r.owed)); if (r.pay < r.owed) tr('남은 돈만큼만', won(r.pay), 'x');
    } else {
      tr(win ? '내가 딴 돈' : nm(r.w) + ' 님이 딴 돈', won(r.pay), 't');
      const safe = r.each.some(e => e.gobak);
      for (const e of r.each) tr(`${e.p === v.me ? '나' : nm(e.p)}: ` + (safe && !e.gobak ? '고박 덕에 안 냄' : [e.points + '점', ...e.mult.map(m => m[0]), e.gobak && '고박(대신 냄)', e.pay < e.owed && '남은 돈만큼만'].filter(Boolean).join(', ')), (e.pay ? '-' : '') + won(e.pay), e.gobak || e.pay < e.owed ? 'x' : '');
    }
    kids.push(t);
    const o = el('table', 'others'); o.append(...v.p.map((P, i) => i).filter(i => i !== r.w && i !== v.out).map(i => { // 진 사람들은 몇 점까지 모았는지
      const s = E.score(v.p[i]), x = el('tr'), c = el('td', '', (i === v.me ? '나' : nm(i)) + ' '); c.append(el('small', '', s.parts.map(p => p[0] + ' ' + p[1]).join(', ') || `광 ${s.gwang}, 열끗 ${s.yeol}, 피 ${s.pi}장`)); x.append(c, el('td', '', s.total + '점')); steps.push([x]); return x; }));
    kids.push(el('p', 'sub', '진 쪽 점수'), o);
  }
  if (v.sale && v.sale.pay) kids.push(el('p', '', `광값: ${v.sale.p === v.me ? '내가' : nm(v.sale.p) + ' 님이'} ${won(v.sale.pay)} 받음`));
  const them = broke.filter(i => i !== v.me).map(i => nm(i) + ' 님'), all = (broke.includes(v.me) ? ['내'] : []).concat(them);
  kids.push(el('p', '', v.over ? `${all.join(', ')} 판돈이 다 떨어져 여기서 끝났어요.` : '남은 돈  ' + [v.me, ...foes(v)].map(i => `${i === v.me ? '나' : nm(i)} ${won(v.money[i])}`).join(', ')));
  const next = v.over ? `${won(v.rule.stake)}씩 들고 다시 시작` : '다음 판', ok = foes(v).filter(i => v.ready[i]).length, wait = (three ? foes(v).filter(i => !v.ready[i]).map(nm).join(', ') : opp) + ' 님을 기다리는 중';
  const b = button(v.ready[v.me] ? wait : next + (ok ? three ? ` (${ok}명 준비됨)` : ' (상대 준비됨)' : ''), 'red', () => { b.disabled = true; b.textContent = wait; send({ t: 'next' }); });
  b.disabled = v.ready[v.me]; kids.push(stick(row(b, button('판 보기', 'line peek', () => { peek = v.game; close(); ask(); })))); if (v.over) kids.push(row(button('마이너스로 이어서 치기', '', () => send({ t: 'reset', debt: true })))); else kids.push(row(button('룰 바꾸기', 'line', ruleAsk))); kids.push(row(button('판돈까지 새로 시작', 'line', resetAsk), button('게임 나가기', 'line', leave))); open(kids, true);
  if (first) { // 이기면 불꽃놀이와 엽전, 지면 낙엽, 나가리면 바람
    if (win) { FX.works(v.over ? 9 : 5); FX.coins(36); S.play('coins'); } else if (r.w < 0) FX.sweep(['#b9a98a', '#8a7a5c', '#d8cdb0']); else FX.fall(['#a5632a', '#7d4a22', '#c98a3c', '#6b6459']);
  }
  if (r.w >= 0) { if (first) countUp(steps, out); else out.textContent = steps.reduce((a, [, f]) => f ? f(a) : a, 0) + '점'; }
}

/* ---------- 패 고르기: 누르면 크게, 옆으로 쓸면 다른 패, 떼면 냄 ---------- */
let held = null, px = 0, py = 0, finger = null;
const can = c => V && !busy && !sent && !dlg.open && V.phase === 'play' && V.turn === V.me && V.p[V.me].hand.includes(c);
function handAt(x, y) {
  let best = null; x -= G.x; y -= G.y;
  for (const c of V.p[V.me].hand) { const [a, b, w] = cards[c]._at; if (x >= a - 4 && x <= a + w + 4 && y >= b - 4 && y <= b + w * RATIO + 4) best = c; }
  return best;
}
function hold(c) {
  if (c === held) return;
  if (held !== null) cards[held].classList.remove('hid');
  board.querySelectorAll('.pair,.dim').forEach(n => n.classList.remove('pair', 'dim'));
  held = c; if (c === null) return bigHide();
  const f = V.floor.filter(x => E.mon(x) === E.mon(c)), sp = E.special(V.p[V.me].hand, V.floor, c, E.has(V.rule, 'two'));
  for (const x of V.floor) cards[x].classList.add(f.includes(x) ? 'pair' : 'dim');
  S.play(bigCard === null ? 'lift' : 'tick'); S.buzz(6);
  const from = rect(c); cards[c].classList.add('hid'); bigShow(c, from); mates(f);
  caption(name(c) + ' ' + kind(c), E.plus(c) ? E.has(V.rule, 'plus') ? '내면 피 한 장을 걷고 패를 한 장 더 받아요' : '내면 내 피가 되고 패를 한 장 더 받아요' : sp === 'bomb' ? '폭탄을 던질 수 있어요' : sp === 'shake' ? '흔들 수 있어요' : f.length ? '바닥에 짝 ' + f.length + '장' : '바닥에 짝이 없어요');
}
function choose(c) {
  board.querySelectorAll('.pair,.dim').forEach(n => n.classList.remove('pair', 'dim')); held = null;
  const sp = E.special(V.p[V.me].hand, V.floor, c, E.has(V.rule, 'two'));
  const go = how => send({ t: 'play', card: c, ...(how && { how }) });
  if (!sp) return go();
  const back = () => { close(); cards[c].classList.remove('hid'); bigHide(); ask(); }, show = el('div', 'show');
  const same = V.p[V.me].hand.filter(x => E.mon(x) === E.mon(c)), many = ['', '', '두', '세', '네'][same.length];
  bigHide(); show.append(...same.map(x => Object.assign(new Image(), { src: src(x), alt: name(x) })));
  open([el('p', '', sp === 'bomb' ? `${many} 장으로 폭탄! 피 한 장 뺏고, 이기면 2배` : `같은 월 ${many} 장, 흔들고 이기면 2배`), show,
    row(button(sp === 'bomb' ? '폭탄' : '흔들기', 'red', () => go(sp)), button('그냥 내기', '', () => go()), button('다른 패', 'line', back))], 'mid');
}
// 패가 움직이는 동안 눌러도 잊지 않고, 움직임이 끝나는 대로 넘긴다
let moveSoon = false;
moveBtn.onclick = () => { S.unlock(); S.play('lift'); if (!V) return; moveSoon = true; moveBtn.textContent = '쌍피로 넘기는 중'; if (!running) ask(); };
function moveNow(v) { // 눌러 둔 것이 있으면 보낸다
  if (!moveSoon || sent) return false;
  const ok = E.canMove(v.p[v.me]) && v.phase !== 'end' && v.reset == null; moveSoon = false; moveBtn.textContent = '국진을 쌍피로';
  if (ok) send({ t: 'kuk', pi: true }); return ok;
}
board.addEventListener('pointerdown', e => {
  S.unlock(); if (e.button || !V || busy || held !== null) return;
  const c = handAt(e.clientX, e.clientY); if (c === null || !can(c)) return;
  e.preventDefault(); px = e.clientX; py = e.clientY; finger = e.pointerId; board.setPointerCapture(e.pointerId); hold(c);
});
board.addEventListener('pointermove', e => {
  if (held === null || e.pointerId !== finger) return;
  const c = handAt(e.clientX, e.clientY);
  if (c !== null) hold(c); else if (e.clientY < G.y + G.handY - 40 && Math.abs(e.clientY - py) < 60) hold(null);
});
board.addEventListener('pointerup', e => { if (held === null || e.pointerId !== finger) return; const c = held, at = handAt(e.clientX, e.clientY); if ((at === c || e.clientY < G.y + G.handY) && can(c)) choose(c); else hold(null); });
board.addEventListener('pointercancel', e => { if (e.pointerId === finger) hold(null); });
board.addEventListener('keydown', e => { const c = e.target.dataset.c; if (c === undefined || (e.key !== 'Enter' && e.key !== ' ') || !can(+c)) return; e.preventDefault(); S.unlock(); hold(+c); choose(+c); });
addEventListener('keydown', e => { if (e.key === 'Tab') document.documentElement.classList.add('keys'); }, true);
addEventListener('pointerdown', () => document.documentElement.classList.remove('keys'), true);
board.addEventListener('contextmenu', e => e.preventDefault());
passBtn.onclick = () => { passBtn.hidden = true; send({ t: 'pass' }); };
addEventListener('resize', () => { measure(); if (V && !running) layout(V, true); });

/* ---------- 자리: 방 만든 쪽이 패를 돌리고 판정한다 ---------- */
// T.act(a): 내 행동, T.names: [방 만든 사람, 손님, 손님], T.named(i): 치는 중에 i번 이름을 바꾼 뒤 할 일
const T = { names: ['', ''], who: [], act() {}, named() {} }; // who: 자리마다의 기기 번호(음성 연결용)
let net = null, peerAt = 0, tick = null; // peerAt: 손님이 방장 소식을 마지막으로 들은 때
const away = t => { const a = $('#away'); a.hidden = !t; a.textContent = t || ''; };
const enter = () => { $('#start').hidden = true; measure(); awake(); if (net) sessionStorage.seat = location.hash.slice(1); };
// 치는 동안 화면이 저절로 꺼지지 않게 한다: 방 만든 폰이 잠들면 모두 멈춘다. 다른 앱에 다녀오면 풀리므로 다시 건다
let lock = null, locking = false;
async function awake() { if (!navigator.wakeLock || lock || locking || document.hidden || !$('#start').hidden) return; locking = true; try { lock = await navigator.wakeLock.request('screen'); lock.addEventListener('release', () => { lock = null; }); } catch { /* 절전 모드 등에서는 거절된다 */ } locking = false; }
document.addEventListener('visibilitychange', awake); addEventListener('pointerup', awake);

function solo(rule) {
  const key = ['name', 'foe', 'foe2', 'foe3'], bots = [1, 2, 3].slice(0, (rule.n || 2) - 1); let st = null;
  T.names = [myName() || '나', store.get('foe') || '연습 상대', store.get('foe2') || '연습 상대2', store.get('foe3') || '연습 상대3'].slice(0, rule.n); T.named = i => store.set(key[i], T.names[i]);
  const step = () => { render(E.view(st, 0)); let wait = 500;
    const go = () => { const end = st.phase === 'end', i = bots.find(i => end ? st.ready[0] && !st.ready[i] : st.turn === i);
      if (i) { if (running) return void setTimeout(go, 150); E.act(st, i, E.bot(E.view(st, i))); next(); } };
    setTimeout(go, wait); };
  const next = () => { if (st.ready.every(Boolean)) st = E.deal(st); step(); };
  T.act = a => { if (E.act(st, 0, a)) { if (a.t === 'reset') for (const i of bots) E.act(st, i, a); next(); } else refused(); };
  seen = null; st = E.deal(null, rule); enter(); step();
}

// room: {id, pid, name, rule, st, guests: [{pid, name, bot, auto}]}. 손님 i의 자리는 i + 1
// bot: 처음부터 프로그램이 치는 자리, auto: 나간 손님 대신 프로그램이 치는 중(돌아오면 풀린다)
// 같은 자리를 두 창에서 열면 판정이 엇갈린다. 나중에 연 창이 이어받고 먼저 연 창은 멈춘다
const tabs = window.BroadcastChannel && new BroadcastChannel('matgo'), tab = code(8);
const mySeat = id => { if (tabs) { tabs.postMessage({ id, tab }); tabs.onmessage = e => { if (e.data.id !== id || e.data.tab === tab || !net) return; quit(); delete sessionStorage.seat; away(''); V = null; close(); $('#start').hidden = false; waitTap('다른 창에서 이 게임을 열어서 여기는 멈췄어요.', '여기서 이어서 치기', () => { sessionStorage.seat = location.hash.slice(1); location.reload(); }); }; } };
async function host(room, onJoin) {
  mySeat('room:' + room.id);
  const n = room.rule.n || 2, k = 'room:' + room.id, save = () => store.set(k, room), at = []; // at[i]: 손님 i의 소식을 마지막으로 들은 때
  const names = () => { T.who = [room.pid, ...room.guests.map(g => g.pid)]; T.names = [room.name, ...Array.from({ length: n - 1 }, (_, i) => room.guests[i] ? room.guests[i].name + (room.guests[i].auto ? ' (자동)' : '') : '')]; };
  const byBot = i => i > 0 && (room.guests[i - 1].bot || room.guests[i - 1].auto), gone = i => !byBot(i + 1) && away12(i), away12 = i => !at[i] || Date.now() - at[i] > 12000, off = () => room.guests.map((_, i) => i).filter(gone).map(i => i + 1);
  let started = false, botTimer = 0; store.set('last', room.id); names();
  const push = () => { if (room.st) room.guests.forEach((g, i) => g.bot || net.send({ t: 's', to: g.pid, names: T.names, who: T.who, off: off(), s: E.view(room.st, i + 1) })); };
  T.named = () => { store.set('name', room.name = T.names[0]); save(); push(); };
  const changed = () => { if (room.st.ready.every(Boolean)) room.st = E.deal(room.st); save(); push(); render(E.view(room.st, 0)); bots(); };
  // 프로그램이 칠 차례면 잠깐 뒤에 친다. 판이 끝났을 때는 방 만든 사람이 누른 다음에 따라 누른다
  const bots = () => {
    clearTimeout(botTimer); const st = room.st, seats = st.p.map((_, i) => i).filter(byBot);
    const i = seats.find(i => st.reset != null ? !st.yes.includes(i) : st.phase === 'end' ? st.ready[0] && !st.ready[i] : st.turn === i);
    if (i) botTimer = setTimeout(() => { if (running) return bots(); if (E.act(room.st, i, st.reset != null ? { t: 'reset' } : E.bot(E.view(room.st, i)))) changed(); }, 500);
  };
  const begin = () => {
    started = true; S.play('join'); enter(); if (!room.st) { room.st = E.deal(null, room.rule); return changed(); }
    push(); render(E.view(room.st, 0)); bots();
  };
  const ready = () => room.st || room.guests.length === n - 1 && !off().length; // 처음에는 다 모여야 돌리고, 치던 판은 한 사람만 돌아와도 보여 준다
  const fill = () => { while (room.guests.length < n - 1) room.guests.push({ pid: 'bot', name: '컴퓨터', bot: true }); names(); save(); if (!started && ready()) begin(); };
  const subs = el('button', '', '프로그램이 대신 치기'); // 나간 사람이 있을 때만 보인다
  subs.onclick = () => { room.guests.forEach((g, i) => { if (gone(i)) g.auto = true; }); subs.remove(); away(''); names(); bars(V); save(); push(); bots(); };
  T.act = a => { if (E.act(room.st, 0, a)) changed(); else refused(); };
  net = await Net(room.id, room.pid, m => {
    if (m.t === 'r') return Voice.got(m);
    if (m.t === 'c') return cheered(m);
    if (m.t !== 'p' && m.t !== 'a') return;
    const nick = String(m.name || '').slice(0, 10) || '상대';
    let i = room.guests.findIndex(g => g.pid === m.from);
    if (i < 0) { // 처음 온 손님, 또는 손님이 다른 브라우저로 다시 들어온 경우(같은 이름의 빈자리 먼저)
      const empty = room.guests.map((_, j) => j).filter(gone);
      i = room.guests.length < n - 1 ? room.guests.length : empty.find(j => room.guests[j].name === nick) ?? empty[0] ?? room.guests.findIndex(g => g.bot || g.auto); // 늦게 온 사람은 프로그램 자리에 앉는다
      if (i < 0) return net.send({ t: 'full', to: m.from });
      room.guests[i] = { pid: m.from, name: '' }; at[i] = 0;
    }
    at[i] = Date.now(); const g = room.guests[i];
    if (nick !== g.name || g.auto) { g.name = nick; g.auto = false; names(); save(); if (V && started) { if (!running) bars(V); push(); } }
    if (!started) {
      onJoin(room.guests.filter((_, j) => !gone(j)).map(g => g.name), fill);
      if (!ready()) return room.guests.forEach((g, j) => gone(j) || net.send({ t: 'w', to: g.pid, names: T.names.filter(Boolean), n }));
      return begin();
    }
    if (m.t === 'a' && m.v === room.st.v && E.act(room.st, i + 1, m.a)) return changed();
    if (m.t === 'a' || m.v !== room.st.v) push(); else net.send({ t: 'p', to: m.from, off: off() });
  }, () => {});
  talk(room.pid, () => room.name);
  presence(off, null, subs);
}
async function guest(id, g) {
  mySeat('guest:' + id); const k = 'guest:' + id; store.set(k, g); let v = 0, want = null, got = false, off = [], old = 0;
  T.names = ['상대', g.name];
  const ping = () => net.send(want ? { t: 'a', v: want.v, a: want.a, name: g.name } : { t: 'p', v, name: g.name });
  T.act = a => { const w = want = { a, v }; ping(); for (const ms of [700, 1600]) setTimeout(() => { if (want === w) ping(); }, ms); }; // 쪽지가 빠져도 금방 다시 보낸다. 방장은 판 번호가 지난 것을 버린다
  T.named = i => { store.set('name', g.name = T.names[i]); store.set(k, g); ping(); };
  net = await Net(id, g.pid, m => {
    if (m.t === 'r') return Voice.got(m);
    if (m.t === 'c') return cheered(m);
    if (m.to !== g.pid) return;
    if (m.t === 'full') return startMsg('이미 다 모여서 치고 있는 방이에요. 다른 창에서 열어 뒀다면 그 창을 닫고 잠시 기다려 주세요.');
    peerAt = Date.now(); off = m.off || [];
    if (m.t === 'w') return startMsg(`${m.names.map(x => String(x).slice(0, 10)).join(', ')} 님이 모였어요. ${m.n - m.names.length}명 더 오면 시작합니다.`);
    if (m.t !== 's' || !m.s) return;
    if (!m.s.money) return away('방을 만든 분이 게임 화면을 새로 고쳐야 해요');
    if (m.s.v < v && ++old < 3) return; old = 0; // 느린 중계 서버로 늦게 온 옛 판. 거듭 오면 방장이 옛 판에서 이어 가는 것이다
    if (!got) { got = true; store.set('in', { id, name: String(m.names[0]).slice(0, 10) }); S.play('join'); enter(); }
    T.who = m.who || []; T.names = m.names.map((n, i) => i === m.s.me ? g.name : String(n).slice(0, 16)); if (V && !running) bars(V); if (m.s.v === v) { if (want && V && !running) { want = null; refused(); } return; } // 같은 판이 되돌아오면 내 행동을 받지 않은 것
    v = m.s.v; if (want && want.v !== v) want = null;
    render(m.s);
  }, up => { if (up) ping(); });
  talk(g.pid, () => g.name);
  presence(() => Date.now() - peerAt > 12000 ? [0] : off.filter(i => V && i !== V.me), ping);
}
/* ---------- 음성채팅 ---------- */
const voiceBtn = $('#voiceBtn'), kakao = /KAKAOTALK/i.test(navigator.userAgent);
function talk(me, name) { Voice.bind({ send: m => net && net.send(m), me, name, allowed: id => T.who.includes(id) }); Voice.onchange(); }
const others = () => T.who.map((id, i) => [id, i]).filter(([, i]) => V && i !== V.me && T.who[i] !== 'bot');
let called = false;
Voice.onchange = () => {
  const call = !Voice.on && others().some(([id]) => Voice.state(id) === 'call');
  voiceBtn.className = Voice.on && !Voice.muted ? 'on' : call ? 'call' : ''; voiceBtn.setAttribute('aria-label', !Voice.on ? '음성채팅 켜기' : Voice.muted ? '마이크 켜기' : '마이크 끄기');
  if (call && !called) { S.play('join'); toast(nm(others().find(([id]) => Voice.state(id) === 'call')[1]) + ' 님이 음성채팅을 켰어요. 마이크 단추를 누르면 같이 말할 수 있어요.'); } called = call;
  if (V && !running) bars(V); const s = $('#voiceState'); if (s) s.replaceWith(voiceState());
};
function toast(t) { document.querySelectorAll('.toast').forEach(x => x.remove()); const d = el('div', 'toast', t); d.setAttribute('role', 'status'); document.body.append(d); setTimeout(() => d.remove(), 5000); }
Voice.onhowl = () => toast('하울링이 나서 마이크를 잠깐 막았어요. 같은 자리에 있으면 한 사람만 음성채팅을 켜세요.');
async function voiceOn() {
  S.unlock(); if (!Voice.can) return voiceNo('NotSupportedError');
  try { await Voice.start(); toast(others().some(([id]) => Voice.state(id)) ? '마이크를 켰어요. 연결하는 중이에요.' : '마이크를 켰어요. 상대도 마이크 단추를 누르면 이어집니다.'); } catch (e) { voiceNo(e.name); }
}
function voiceNo(why) {
  if (running) return void setTimeout(voiceNo, 300, why);
  const t = why === 'NotFoundError' ? '마이크를 찾지 못했어요.' : why === 'NotReadableError' ? '다른 앱이 마이크를 쓰고 있어요. 통화를 끊고 다시 눌러 주세요.' : kakao ? '카카오톡 안에서는 마이크를 못 쓸 수 있어요. 이 화면의 메뉴에서 "다른 브라우저로 열기"를 눌러 사파리나 크롬으로 들어와 주세요. 같은 이름을 적으면 치던 자리로 돌아갑니다.' : '마이크가 막혀 있어요. 브라우저의 사이트 설정에서 이 주소의 마이크를 허용하고 다시 눌러 주세요.';
  open([el('p', 'ttl', '마이크를 켤 수 없어요'), el('p', '', t), row(button('닫기', 'red', close))], true, false);
}
voiceBtn.onclick = async () => {
  if (!Voice.on) return voiceOn();
  if (!Voice.muted) { Voice.mute(true); return toast(Voice.deaf ? '내 마이크를 껐어요.' : '내 마이크를 껐어요. 상대 소리는 계속 들려요. 그것도 끄려면 메뉴에서 "상대 소리 끄기"를 누르세요.'); }
  try { await Voice.mute(false); if (!Voice.muted) toast('내 마이크를 켰어요.'); } catch (e) { voiceNo(e.name); }
};
function voiceState() {
  const d = el('div'); d.id = 'voiceState';
  if (Voice.on) d.append(el('p', '', others().map(([id, i]) => nm(i) + ': ' + { '': '아직 안 켬', call: '', try: '연결하는 중', fail: '잘 안 이어져요. 한쪽이 와이파이로 바꾸면 될 수 있어요', mute: '마이크 끔', on: '연결됨' }[Voice.state(id)]).join(', ')));
  if (Voice.on) d.append(button(Voice.deaf ? '상대 소리 켜기' : '상대 소리 끄기', '', () => Voice.hush(!Voice.deaf)));
  d.append(button(Voice.on ? '음성채팅 끄기' : '음성채팅 켜기', '', () => { if (Voice.on) Voice.stop(); else { close(); voiceOn(); } })); return d;
}
// who(): 지금 자리를 비운 사람들의 자리 번호
function presence(who, ping, subs) {
  clearInterval(tick); let down = 0;
  tick = setInterval(() => {
    if (ping && !document.hidden) ping();
    const u = net.up().length; down = u ? 0 : down + 1;
    if (!$('#start').hidden) { let n = $('#netNo'); if (!u && down > 2 && !n) { n = el('p', 'err', '중계 서버에 연결하지 못하고 있어요. 와이파이와 이동통신을 바꿔 보거나 잠시 기다려 주세요.'); n.id = 'netNo'; body.append(n); } else if (u && n) n.remove(); return; }
    const w = who(); away(down > 1 ? '연결이 끊겨 다시 잇는 중이에요' : w.length ? w.map(nm).join(', ') + ' 님이 자리를 비웠어요. 돌아오면 이어집니다' : '');
    if (subs) { if (!w.length || !V) subs.remove(); else { const inDlg = dlg.open && (V.phase === 'end' || V.reset != null); subs.className = inDlg ? 'btn' : ''; (inDlg ? dlg : $('#away')).append(subs); } }
  }, 3000);
}

const quit = () => { Voice.unbind(); if (net) net.close(); net = null; clearInterval(tick); };
// 나가도 방은 폰에 남아 다시 들어올 수 있다
function leave() {
  const mine = net && store.get('room:' + location.hash.slice(1));
  open([el('p', 'ttl', '게임에서 나갈까요?'), el('p', '', !net ? '연습하던 판은 사라집니다.' : mine ? '방을 만든 분이 나가면 모두 멈춥니다. 첫 화면의 "이어서 치기"로 돌아오면 이어집니다.' : '내 차례에서 멈춥니다. 초대 링크를 다시 열면 치던 자리로 돌아옵니다.'),
    row(button('계속 치기', 'line', close), button('나가기', 'red', () => { quit(); delete sessionStorage.seat; location.replace(location.pathname); }))], true, false);
}
/* ---------- 새 버전으로 저절로 바꾸기 ---------- */
// 1분마다 배포된 첫 화면의 ?v=를 보고, 더 새것이면 판과 판 사이에 다시 연다. 방과 판은 폰에 저장돼 있어 그대로 이어진다
const verOf = t => +(/app\.js\?v=(\d+)/.exec(t) || [])[1] || 0, VER = verOf([...document.scripts].map(s => s.src).join()); let newer = 0;
async function look() {
  if (document.hidden) return;
  try { const r = await fetch(location.pathname + '?t=' + Date.now(), { cache: 'no-store' }); if (r.ok) newer = Math.max(newer, verOf(await r.text())); } catch { /* 연결이 없으면 다음에 */ }
  if (!running) swap();
}
function swap() {
  if (newer <= VER || sessionStorage.tried === String(newer)) return false; // 같은 버전으로는 한 번만 바꿔 본다
  const v = V, between = v && net && !sent && v.reset == null && (v.phase === 'end' ? v.ready[v.me] : !dlg.open && v.p.every(P => (P.hand.length ?? P.hand) === E.SEATS[v.p.length].hand));
  if (v ? !between : net || document.activeElement.matches('input')) return false;
  sessionStorage.tried = newer; if (v) sessionStorage.resume = JSON.stringify({ id: location.hash.slice(1), voice: Voice.on, muted: Voice.muted, deaf: Voice.deaf });
  location.replace(location.pathname + '?v=' + newer + location.hash); return true; // 주소를 다르게 해야 남아 있던 옛 첫 화면이 안 나온다
}
setInterval(look, 60000); document.addEventListener('visibilitychange', look);
// 바뀐 뒤 치던 자리로 바로 돌아간다. 마이크는 브라우저가 허락하면 다시 켜고, 아니면 눌러 달라고 한다
function resume(id) {
  let r; try { r = JSON.parse(sessionStorage.resume); } catch { /* 저절로 바뀐 것이 아님 */ } delete sessionStorage.resume; const swapped = r && r.id === id; if (!swapped && sessionStorage.seat !== id) return false; // 치던 창을 새로 고쳤을 때도 바로 돌아간다
  const room = store.get('room:' + id), g = store.get('guest:' + id); if (!room && !g) return false;
  if (room) waiting(room); else { startMsg('치던 자리로 돌아가는 중이에요.'); guest(id, g); }
  if (swapped) { const t = setInterval(async () => { if (!V || running) return; clearInterval(t); toast('새 버전으로 바뀌었어요.'); if (!r.voice) return;
    try { await Voice.start(); if (r.muted) Voice.mute(true); if (r.deaf) Voice.hush(true); } catch { toast('새 버전으로 바뀌었어요. 마이크 단추를 다시 눌러 주세요.'); } }, 300); }
  return true;
}

/* ---------- 첫 화면 ---------- */
const body = $('#startBody'), myName = () => (store.get('name') || '');
$('.fan').append(...[0, 8, 28, 40, 44].map((c, i) => { const m = Object.assign(new Image(), { src: src(c), alt: '' }); m.style.setProperty('--i', i); return m; }));
const nameBox = (text, value) => { const l = el('label', '', text), i = Object.assign(el('input'), { type: 'text', maxLength: 10, value, placeholder: '10자까지', autocomplete: 'nickname' }); l.append(i); l.box = i; return l; };
const field = (text = '내 이름') => { const l = nameBox(text, myName()); l.val = () => { const n = l.box.value.trim(); store.set('name', n); return n; }; return l; };
// 판돈 정하기: 실제 돈이 아니라 게임 안에서만 쓰는 돈. 잘못 적으면 val()이 null이고 까닭을 보여 준다
const MAX = E.MAX;
// now: 치는 중에 판돈을 새로 정할 때의 지금 규칙(사람 수는 못 바꾼다)
function stakes(now, soft) { // soft: 룰만 바꿀 때라 판돈은 묻지 않는다
  const last = { ...(now || store.get('rule') || E.RULE) }, d = el('div'), two = el('div', 'stakes'), no = el('p', 'err', '');
  const money = (text, n) => {
    const l = el('label', '', text), i = Object.assign(el('input'), { type: 'text', inputMode: 'numeric', autocomplete: 'off', maxLength: 11, value: n.toLocaleString('ko-KR') });
    i.num = () => +i.value.replace(/\D/g, ''); i.onfocus = () => i.select();
    i.oninput = () => { no.textContent = ''; const n = i.num(); i.value = n ? n.toLocaleString('ko-KR') : ''; };
    l.append(i); two.append(l); return i;
  };
  const a = money('각자 판돈(원)', last.stake), b = money('1점에(원)', last.per); d.append(two, no); if (soft) a.parentNode.hidden = true;
  d.val = () => {
    const r = { stake: a.num(), per: b.num(), debt: !!last.debt, say: !!last.say, on: { ...last.on } }, bad = !r.stake || r.stake > MAX ? [a, '판돈은 1원부터 1억 원까지 적어 주세요.'] : !r.per || r.per > r.stake ? [b, '1점당 금액은 1원부터 판돈까지 적어 주세요.'] : null;
    if (bad) { no.textContent = bad[1]; bad[0].focus(); return null; }
    r.n = last.n || 2; store.set('rule', r); return r;
  };
  const seg = (names, now, pick) => { const s = el('div', 'seg'), show = k => [...s.children].forEach((b, i) => b.setAttribute('aria-pressed', i === k)); s.append(...names.map((t, i) => { const b = el('button', '', t); b.type = 'button'; b.onclick = () => { show(i); pick(i); }; return b; })); show(now); return s; };
  d.draw = () => d.onpick && d.onpick(last.n || 2);
  const end = el('div', 'endrule'); end.append(el('span', '', '돈이 떨어지면'), seg(['끝내기', '마이너스로 계속'], last.debt ? 1 : 0, i => { last.debt = !!i; }));
  const kind = el('div', 'endrule'), about = el('p', 'about'), list = el('details', 'opts'), tell = () => { const t = ruleName(last); about.textContent = t.includes('(') ? t : last.say ? '보너스 피와 미션, 두 장 폭탄, 첫뻑 돈이 들어갑니다' : ''; };
  list.append(el('summary', '', '룰 하나씩 넣고 빼기'), ...E.OPTS.map(([k, t, ...o]) => { // 고른 룰과 같아지면 지워서 바꾼 것만 남긴다
    const l = el('label', 'sw'), s = el('span', '', t), i = Object.assign(el('input'), { type: 'checkbox', name: k }); s.append(el('small', '', o[2])); l.append(s, i);
    l.sync = () => { i.checked = E.has(last, k); }; i.onchange = () => { last.on = { ...last.on, [k]: i.checked }; if (i.checked === o[last.say ? 1 : 0]) delete last.on[k]; tell(); }; l.sync(); return l;
  })); kind.append(el('span', '', '규칙'), seg(['기본', '세이클럽 룰'], last.say ? 1 : 0, i => { last.say = !!i; last.on = {}; [...list.children].forEach(l => l.sync && l.sync()); tell(); })); tell(); two.after(kind, about, list, end);
  if (!now) d.prepend(seg(['둘이 맞고', '셋이 고스톱', '넷이 고스톱'], (last.n || 2) - 2, i => { last.n = i + 2; d.draw(); })); return d;
}
const startMsg = t => { body.replaceChildren(el('p', '', t)); };
const linkOf = id => location.href.split('#')[0] + '#' + id;
function waiting(room) {
  history.replaceState(null, '', '#' + room.id); // 새로 고쳐도 이 방으로 돌아온다
  const url = linkOf(room.id), msg = el('p', 'err', ''), copy = async () => { try { await navigator.clipboard.writeText(url); msg.textContent = '링크를 복사했어요. 카톡에 붙여 넣으세요.'; } catch { msg.textContent = '아래 링크를 길게 눌러 복사하세요.'; } };
  room.guests ||= room.guest ? [{ pid: room.guest, name: room.gname || '상대' }] : []; // 둘만 치던 때 만든 방
  if (room.st && !room.st.money) Object.assign(room.st, { rule: E.RULE, money: [E.RULE.stake, E.RULE.stake], over: false }); // 판돈이 없던 때 만든 방
  const n = room.rule ? room.rule.n || 2 : 2, who = el('p', '', room.st ? room.guests.map(g => g.name).join(', ') + ' 님이 링크를 다시 열면 이어집니다.' : n > 2 ? `이 링크를 ${n > 3 ? '세' : '두'} 사람에게 보내세요. ${n > 3 ? '넷이' : '셋이'} 모이면 패를 돌립니다. 한 사람만 들어와도 남은 자리는 프로그램이 칠 수 있습니다.` : '이 링크를 보내세요. 상대가 열면 바로 패를 돌립니다.');
  room.rule ||= E.RULE;
  body.replaceChildren(who,
    button('초대 링크 보내기', 'red', async () => { S.unlock(); if (navigator.share) { try { return await navigator.share({ title: '맞고 한 판 치자', url }); } catch (e) { if (e.name === 'AbortError') return; } } copy(); }),
    button('링크 복사', '', copy), msg, el('div', 'link', url), el('p', 'err', '링크를 보낸 뒤 이 화면으로 돌아와 주세요.'), button('처음으로', 'line', () => { quit(); voiceBtn.hidden = true; peerAt = 0; home(); }));
  const sub = button('빈자리는 프로그램이 치기', 'red');
  host(room, (here, fill) => { if (room.st || !here.length) return; who.textContent = `${here.join(', ')} 님이 들어왔어요. ${n - 1 - here.length}명 더 오면 시작합니다.`; sub.onclick = () => { S.unlock(); fill(); }; if (!sub.isConnected) who.after(sub); });
}
function home() {
  history.replaceState(null, '', location.pathname + location.search);
  const f = field(), k = stakes(), last = store.get('last'), old = last && store.get('room:' + last);
  const mk = button('둘이 칠 방 만들기', 'red', () => { S.unlock(); const rule = k.val(); if (!rule) return; const room = { id: code(16), pid: code(12), name: f.val() || '방장', guests: [], st: null, rule }; store.set('room:' + room.id, room); waiting(room); });
  k.onpick = n => { mk.textContent = ['둘이', '셋이', '넷이'][n - 2] + ' 칠 방 만들기'; $('h1').textContent = n > 2 ? '고스톱' : '맞고 한 판'; }; k.draw();
  body.replaceChildren(f, k, mk);
  if (old && old.st) body.append(button(`${old.guests ? old.guests.map(g => g.name).join(', ') : old.gname || '상대'} 님과 이어서 치기`, '', () => { S.unlock(); f.val(); waiting(store.get('room:' + last)); }));
  const sat = store.get('in'); if (sat && store.get('guest:' + sat.id)) body.append(button(`${sat.name} 님 방으로 돌아가기`, '', () => { S.unlock(); f.val(); sessionStorage.seat = sat.id; location.hash = sat.id; }));
  body.append(row(button('혼자 연습하기', 'line', () => { S.unlock(); f.val(); const rule = k.val(); if (rule) solo(rule); }), button('규칙 보기', 'line', () => rules())));
}
function join(id) {
  if (store.get('room:' + id)) return waitTap('내가 만든 방이에요.', '방 다시 열기', () => waiting(store.get('room:' + id))); // 누를 때 다시 읽는다: 그사이 다른 창에서 더 쳤을 수 있다
  const g = store.get('guest:' + id) || { pid: code(12) }, f = field('내 이름을 정해 주세요'), no = el('p', 'err', '');
  body.replaceChildren(el('p', '', '화투 한 판에 초대받았어요.'), f, no, button('들어가서 치기', 'red', () => { S.unlock(); g.name = f.val(); if (!g.name) { no.textContent = '이름을 적어야 들어갈 수 있어요.'; return f.box.focus(); } startMsg('방 만든 사람을 기다리고 있어요. 그 사람도 게임 화면을 켜 두어야 시작합니다.'); guest(id, g); }), button('규칙 보기', 'line', () => rules()));
}
const waitTap = (t, b, fn) => body.replaceChildren(el('p', '', t), button(b, 'red', () => { S.unlock(); fn(); }), button('처음으로', 'line', home));

/* ---------- 메뉴와 규칙 ---------- */
const opt = Object.assign({ on: true, voice: true, vol: 1, talk: 1 }, store.get('sound')); S.on = opt.on; S.voice = opt.voice; S.vol = opt.vol; Voice.vol = opt.talk;
const keepSound = () => store.set('sound', { on: S.on, voice: S.voice, vol: S.vol, talk: Voice.vol });
function volume(text, o) { // 음량 막대
  const l = el('label', 'sw', text), i = Object.assign(el('input'), { type: 'range', min: 0, max: 100, step: 5, value: o.vol * 100 });
  i.oninput = () => { S.unlock(); o.vol = i.value / 100; }; i.onchange = () => { keepSound(); if (o === S) S.play('slap'); }; l.append(i); return l;
}
function sw(text, k) { const l = el('label', 'sw', text), i = Object.assign(el('input'), { type: 'checkbox', checked: S[k] }); i.onchange = () => { S[k] = i.checked; keepSound(); S.unlock(); S.play('slap'); }; l.append(i); return l; }
// 입력하는 대로 바로 바뀐다. 비우면 쓰던 이름을 그대로 둔다
function rename(text, i) { const l = nameBox(text, T.names[i]); l.box.oninput = () => { const n = l.box.value.trim(); if (!n) return; T.names[i] = n; bars(V); T.named(i); }; return l; }
let menuSoon = false;
$('#menuBtn').onclick = () => { if (!V || dlg.open && !running) return; if (running) { menuSoon = true; $('#menuBtn').classList.add('wait'); return; } open([rename('내 이름', V.me), ...(net ? [] : foes(V).map(i => rename(`연습 상대${i > 1 ? i : ''} 이름`, i))), sw('효과음과 진동', 'on'), sw('"고!", "뻑!" 말소리', 'voice'), volume('효과음 크기', S), ...(net ? [volume('상대 목소리 크기', Voice), voiceState()] : []), button('규칙 보기', '', () => rules()), ...(V.over ? [] : [button('룰 바꾸기', '', ruleAsk)]), button('판돈까지 새로 시작', '', resetAsk), row(button('게임 나가기', 'line', leave), button('닫기', 'red', close))], true, false); };
const RULES = [
  ['점수가 나는 법', ['광 3장 3점(비광이 끼면 2점), 4장 4점, 5장 15점', '고도리(2월 · 4월 · 8월의 새) 5점', '홍단, 청단, 초단 각 3점. 누가 몇 장 모았는지 먹은 패 오른쪽에 나옵니다(빨강은 한 장 남음, 금색은 완성, 줄 그은 것은 다른 사람이 한 장을 먹어 끊김)', '먹은 패를 누르면 종류별로 펼쳐 보여 줍니다. 상대 것도 됩니다', '열끗 5장, 띠 5장, 피 10장부터 1점이고 한 장 늘 때마다 1점씩', '9월 국진은 열끗인데 쌍피로 넘길 수 있음. 먹을 때 묻고, 나중에 "국진을 쌍피로"를 눌러도 됨. 넘기면 되돌릴 수 없고 상대가 피로 뺏어 갈 수 있음']],
  ['고와 스톱', ['7점이 되면 고나 스톱을 고릅니다', '고 한 번에 1점씩 더하고, 3고부터 2배, 4배, 8배', '고를 부른 뒤 점수가 더 나야 다시 고르거나 멈출 수 있습니다', '고를 때 지금 스톱하면 받을 돈, 내 패와 상대가 먹은 패, 상대 점수와 위협을 함께 보여 줍니다. 상대 손패는 보이지 않으니 먹은 패와 내 손패로만 따진 것입니다']],
  ['판돈', ['방을 만들 때 각자 판돈과 1점당 금액을 직접 적습니다', '이긴 점수만큼 돈이 오가고, 한쪽 돈이 다 떨어지면 거기서 끝납니다', '메뉴의 "판돈까지 새로 시작"으로 언제든 판돈을 새로 정하고 처음부터 칠 수 있습니다(모두 동의해야 합니다)', '모자라면 남은 돈까지만 냅니다', '"마이너스로 계속"을 고르면 돈이 떨어져도 끝나지 않고 빚으로 남습니다. 파산한 뒤에도 모두 동의하면 마이너스로 이어 칠 수 있습니다', '게임 안에서만 쓰는 돈입니다']],
  ['피를 한 장 뺏는 경우', ['쪽: 낸 패를 뒤집은 패로 바로 먹음', '따닥: 같은 월 네 장을 한 번에 먹음', '싹쓸이: 바닥을 모두 비움', '폭탄: 손의 세 장과 바닥 한 장을 한꺼번에', '상대가 싼 뻑을 먹음(자기가 싼 것은 자뻑, 두 장)', '손에 든 마지막 패로는 쪽, 따닥을 해도 뺏지 않고, 그때부터는 뒤집기만 남았어도 바닥이 빈 것을 싹쓸이로 치지 않습니다']],
  ['2배가 되는 경우', ['흔들기, 폭탄: 한 번마다 2배', '피박: 이긴 쪽이 피로 점수를 냈고 진 쪽 피가 7장 이하', '광박: 이긴 쪽이 광으로 점수를 냈고 진 쪽에 광이 없음', '멍따: 열끗 7장 이상', '고박: 고를 부른 사람이 짐', '나가리 다음 판']],
  ['셋이 칠 때', ['7장씩 들고 바닥에 6장을 깝니다. 3점부터 날 수 있습니다', '진 두 사람이 각자 냅니다. 피박(피 5장 이하)과 광박은 걸린 사람만 2배', '고박: 고를 부르고 지면 2배가 아니라 다른 사람 몫까지 혼자 냅니다', '쪽, 따닥, 싹쓸이, 폭탄, 뻑 먹기는 두 사람에게서 한 장씩(자뻑은 두 장씩) 뺏습니다', '한 사람이라도 돈이 떨어지면 끝납니다', '독박은 없습니다']],
  ['넷이 칠 때', ['한 판은 셋이 치고 한 사람은 쉽니다. 그 밖의 규칙은 셋이 칠 때와 같습니다', '선은 꼭 칩니다. 선 다음 사람부터 차례로 칠지 죽을지 고르고, 한 사람이 죽으면 나머지 셋이 칩니다', '앞의 두 사람이 다 치면 마지막 사람은 광을 팔고 쉽니다', '광값은 손에 든 광과 쌍피 한 장에 1점씩이고, 선이 아닌 두 사람이 각자 냅니다. 먼저 죽은 사람은 광값을 받지 않습니다', '정할 때까지 바닥 패는 보이지 않고, 쉬는 사람의 패는 더미에 섞습니다']],
  ['음성채팅', ['아래 마이크 단추를 누르면 켜지고, 다시 누르면 내 마이크만 꺼집니다. 상대 말소리는 메뉴의 "상대 소리 끄기"로 끄고, 완전히 끄려면 메뉴의 "음성채팅 끄기"', '상대도 켜야 서로 들립니다. 말소리는 서버에 저장하지 않고 폰끼리 바로 주고받습니다', '둘 다 이동통신이면 안 이어질 수 있습니다. 한쪽이 와이파이를 쓰면 나아질 수 있습니다', '마이크 감도는 저절로 맞춰집니다. 내 목소리보다 작은 옆사람 소리는 거르고, 하울링이 나면 잠깐 막습니다', '같은 자리에서 치면 한 사람만 켜는 것이 가장 깨끗합니다', '이어폰을 쓰면 게임 소리가 상대에게 덜 섞입니다']],
  ['프로그램이 대신 치기', ['셋이나 넷이 칠 방에 한 사람만 들어왔으면 빈자리를 프로그램이 칠 수 있습니다. 늦게 온 사람은 그 자리에 앉습니다', '치다가 나간 사람이 있으면 방 만든 사람이 프로그램에게 맡길 수 있고, 돌아오면 다시 직접 칩니다']],
  ['그 밖에', ['먹을 패를 고를 때 나오는 "추천"은 먹은 패만 보고 점수, 모으는 족보, 상대 막기를 어림으로 따진 것입니다. 손패와 더미는 보지 않습니다', '내 차례에는 짝이 맞는 손패와 바닥 패에 같은 색 테두리가 둘립니다. 달이 다르면 색이 다릅니다', '내 손패의 빨간 "초출"은 같은 월이 바닥에도 먹은 패에도 아직 한 장도 안 나온 패, 회색 "죽은"은 같은 월 나머지가 모두 먹혔거나 내 손에 있어 버려도 상대가 못 먹는 패입니다', '폭탄을 던진 뒤 두 번은 패를 내지 않고 뒤집기만 할 수 있습니다', '첫 판은 선을 무작위로 정하고, 다음부터 이긴 사람이 선']],
  ['방마다 고르는 룰', ['방을 만들 때나 메뉴의 "룰 바꾸기"에서 기본이나 세이클럽 룰을 고르고, "룰 하나씩 넣고 빼기"에서 아래 룰을 따로 바꿉니다', '치는 중에 바꾸면 모두 동의한 뒤 다음 판부터 바뀌고, 딴 돈은 그대로입니다', ...E.OPTS.map(o => `${o[1]} (${o[2] ? o[3] ? '기본과 세이클럽 모두 넣음' : '기본에만 넣음' : o[3] ? '세이클럽에만 넣음' : '둘 다 뺌'}): ${o[4]}`)]],
];
function rules() {
  const d = el('div', 'rules'); d.append(el('p', '', '집마다 다른 규칙은 아래처럼 정했어요.'));
  if (V) d.append(el('h3', '', '지금 치는 룰'), el('p', '', ruleName(V.rule)));
  for (const [h, l] of RULES) { const u = el('ul'); u.append(...l.map(x => el('li', '', x))); d.append(el('h3', '', h), u); }
  const s = el('p'); s.append(el('small', '', '화투 그림: Spenĉjo, 위키미디어 공용, CC BY-SA 4.0. 붓글씨: 이스트씨독도체(OFL).')); d.append(s);
  open([d, row(button('닫기', 'red', close))], false, false);
}
measure();
if (/^\?v=\d+$/.test(location.search)) history.replaceState(null, '', location.pathname + location.hash); // 초대 링크에 남지 않게
const id = location.hash.slice(1); if (!/^[a-z2-9]{16}$/.test(id)) home(); else if (!resume(id)) join(id);
addEventListener('hashchange', () => location.reload());
})();
