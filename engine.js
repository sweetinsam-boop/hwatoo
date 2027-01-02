/* 맞고와 고스톱(2~4인) 규칙. 화면과 통신을 모르는 순수 계산만 둔다. */
(function (root) {
'use strict';
// 패 번호 0~47: 월 = (번호 / 4) + 1. k: 광 열 띠 피, n: 피 장수, s: 족보 묶음
const ROW = [
  ['광', '띠홍', '피', '피'], ['열새', '띠홍', '피', '피'], ['광', '띠홍', '피', '피'],
  ['열새', '띠초', '피', '피'], ['열', '띠초', '피', '피'], ['열', '띠청', '피', '피'],
  ['열', '띠초', '피', '피'], ['광', '열새', '피', '피'], ['열국', '띠청', '피', '피'],
  ['열', '띠청', '피', '피'], ['광', '쌍', '피', '피'], ['광비', '열', '띠', '쌍'],
];
const CARD = ROW.flatMap((r, m) => r.map((t, i) => ({
  id: m * 4 + i, m: m + 1, k: t === '쌍' ? '피' : t[0], n: t === '쌍' ? 2 : 1, s: t === '쌍' ? '' : t.slice(1),
})));
CARD.push({ id: 48, m: 13, k: '피', n: 2, s: '' }, { id: 49, m: 14, k: '피', n: 3, s: '' }); // 세이클럽 룰의 보너스 쌍피와 삼피. 어느 월과도 짝이 아니다
const plus = c => c > 47;
// 골라 넣는 룰: [열쇠, 이름, 기본 룰에서, 세이클럽 룰에서, 설명]. rule.on에는 고른 룰(rule.say)과 다르게 바꾼 것만 담는다
const OPTS = [
  ['first', '첫뻑 돈', false, true, '첫 차례에 싸면 그 자리에서 7점 값(셋이면 3점 값씩)을 받습니다. 둘째, 셋째 차례까지 이어서 싸면 2배, 3배를 더 받습니다'],
  ['ttadak', '첫따닥 돈', false, false, '첫 차례에 따닥을 하면 그 자리에서 7점 값(셋이면 3점 값씩)을 받습니다'],
  ['three', '세 번 뻑', true, true, '한 판에 세 번 싸면 바로 이깁니다'],
  ['self', '자뻑 두 장', true, true, '자기가 싼 것을 먹으면 피를 두 장 걷습니다. 빼면 한 장'],
  ['jjok', '쪽, 따닥, 싹쓸이 피', true, true, '쪽, 따닥, 싹쓸이에 피를 한 장씩 걷습니다'],
  ['chong', '총통', true, true, '처음에 같은 월 네 장을 들면 바로 이깁니다'],
  ['keep', '총통 이어 치기', false, true, '총통일 때 바로 이길지 그대로 칠지 고릅니다'],
  ['seven', '총통, 세 번 뻑 7점', false, true, '총통과 세 번 뻑의 점수가 7점입니다. 빼면 10점(셋이면 늘 3점)'],
  ['pibak', '피박', true, true, '이긴 쪽이 피로 점수를 냈고 진 쪽 피가 7장(셋이면 5장) 이하면 2배'],
  ['nopi', '피 없으면 피박 아님', false, true, '진 쪽에 피가 한 장도 없으면 피박이 아닙니다'],
  ['gwangbak', '광박', true, true, '이긴 쪽이 광으로 점수를 냈고 진 쪽에 광이 없으면 2배'],
  ['gobak', '고박', true, true, '고를 부르고 지면 2배, 셋이 칠 때는 다른 사람 몫까지 냅니다'],
  ['mung', '멍따', true, true, '열끗 7장 이상으로 이기면 2배'],
  ['zero', '한 장도 못 먹으면 안 냄', false, true, '아무 패도 못 먹고 지면 돈을 내지 않습니다'],
  ['carry', '나가리 2배', true, true, '승부가 나지 않으면 다음 판 점수가 2배, 이어지면 계속 2배씩'],
  ['cap8', '나가리 8배까지', false, true, '나가리가 이어져도 8배에서 멈춥니다'],
  ['bonus', '보너스 피', false, true, '쌍피와 삼피를 한 장씩 더 넣어 50장으로 칩니다. 내면 내 피가 되고 패를 한 장 받아 이어서 칩니다. 뒤집어서 나오면 갖고 한 장 더 뒤집고, 처음 바닥에 깔리면 선이 갖습니다'],
  ['plus', '보너스 피로 피 걷기', false, false, '보너스 피를 내거나 뒤집어서 얻을 때 상대 피도 한 장씩 걷습니다. 보너스 피를 넣었을 때만 쓰입니다'],
  ['mission', '미션', false, true, '한 바퀴 돈 뒤 판 위에 나오는 패를 모두 가진 채 이기면 2~4배'],
  ['two', '두 장 폭탄', false, true, '손에 두 장, 바닥에 같은 월 두 장이면 한꺼번에 먹습니다. 이기면 2배이고, 뒤집기만 하는 차례는 한 번. 네 장을 들고 흔들 수도 있습니다'],
  ['nuke', '핵폭탄', false, true, '앞사람이 방금 버린 패를 폭탄으로 먹으면 피 두 장'],
  ['big', '쌍피면 한 장만', false, true, '피를 두 장 걷을 때 첫 장이 쌍피나 삼피면 한 장만 걷습니다'],
];
const has = (rule, k) => { const o = OPTS.find(o => o[0] === k); return rule.on && k in rule.on ? rule.on[k] : o[rule.say ? 3 : 2]; };
const picked = on => Object.fromEntries(OPTS.map(o => o[0]).filter(k => on && typeof on[k] === 'boolean').map(k => [k, on[k]])); // 다른 폰에서 온 것은 아는 룰만 받는다
const KUKJIN = 32; // 9월 열끗: 처음에는 열끗이고, 주인이 쌍피로 넘기면(P.kuk) 그 뒤로 쌍피다
const mon = c => CARD[c].m;
// 사람 수에 따라: 손패, 바닥, 날 수 있는 점수, 피박 기준, 총통과 세 번 뻑 점수
const SEATS = { 2: { hand: 10, floor: 8, win: 7, pibak: 7, sudden: 10 }, 3: { hand: 7, floor: 6, win: 3, pibak: 5, sudden: 3 } };
SEATS[4] = SEATS[3]; // 넷이면 한 사람(st.out)이 쉬고 셋이 친다
const seat = st => SEATS[st.p.length];
const others = (st, p) => st.p.map((_, i) => (p + i) % st.p.length).slice(1).filter(i => i !== st.out); // 차례가 돌아가는 순서

function tally(cap, kukjinAsPi) {
  const g = { 광: [], 열: [], 띠: [] }; let pi = 0;
  for (const c of cap) {
    const d = CARD[c];
    if (d.k === '피') pi += d.n;
    else if (c === KUKJIN && kukjinAsPi) pi += 2;
    else g[d.k].push(d.s);
  }
  const has = (k, s) => g[k].filter(x => x === s).length >= 3, parts = [];
  const add = (name, v) => { if (v > 0) parts.push([name, v]); };
  const n = g.광.length;
  add(n === 5 ? '오광' : n === 4 ? '사광' : g.광.includes('비') ? '비삼광' : '삼광', n === 5 ? 15 : n === 4 ? 4 : n === 3 ? (g.광.includes('비') ? 2 : 3) : 0);
  add('고도리', has('열', '새') ? 5 : 0);
  add('열끗 ' + g.열.length + '장', g.열.length - 4);
  add('홍단', has('띠', '홍') ? 3 : 0); add('청단', has('띠', '청') ? 3 : 0); add('초단', has('띠', '초') ? 3 : 0);
  add('띠 ' + g.띠.length + '장', g.띠.length - 4);
  add('피 ' + pi + '장', pi - 9);
  return { total: parts.reduce((a, p) => a + p[1], 0), parts, pi, gwang: n, yeol: g.열.length };
}
const score = P => tally(P.cap, P.kuk);
const canMove = P => P.cap.includes(KUKJIN) && !P.kuk;
// 세이클럽 룰의 미션: 적힌 패를 모두 가진 채 이기면 점수에 배수를 곱한다
const MISSIONS = [['홍단', [1, 5, 9]], ['청단', [21, 33, 37]], ['초단', [13, 17, 25]], ['고도리', [4, 12, 29]], ...ROW.map((_, m) => [m + 1 + '월 네 장', [0, 1, 2, 3].map(i => m * 4 + i)])];
function mission(st) { // 한 바퀴 돈 뒤에 고른다. 이미 나뉘었거나 다 모인 것은 뺀다
  const own = cs => cs.map(c => st.p.findIndex(P => P.cap.includes(c))), ok = MISSIONS.filter(([, cs]) => { const o = own(cs); return new Set(o.filter(x => x >= 0)).size < 2 && o.includes(-1); });
  if (!ok.length) return;
  const [name, cards] = ok[rnd(ok.length)]; st.mission = { name, cards, x: 2 + rnd(3) }; say(st, { e: 'mission', m: st.mission });
}
// 이긴 사람의 최종 점수
// mult는 모두에게 곱하는 것, each는 진 사람마다 따로 곱하는 것(박). points는 받을 점수의 합
function settle(st, w) {
  const W = st.p[w], three = st.p.length > 2;
  const t = score(W);
  const mult = [], lines = t.parts.slice();
  if (W.go) lines.push([W.go + '고', W.go]);
  if (W.go >= 3) mult.push([W.go + '고', 2 ** (W.go - 2)]);
  if (W.shake) mult.push(['흔들기·폭탄 ' + W.shake + '번', 2 ** W.shake]);
  if (t.yeol >= 7 && has(st.rule, 'mung')) mult.push(['멍따', 2]);
  if (st.mission && st.mission.cards.every(c => W.cap.includes(c))) mult.push(['미션 ' + st.mission.name, st.mission.x]);
  if (st.carry > 1) mult.push(['지난 판 나가리', st.carry]);
  const base = t.total + W.go, all = mult.reduce((a, m) => a * m[1], base);
  const each = others(st, w).map(p => {
    const L = st.p[p], lp = score(L), own = [];
    if (has(st.rule, 'pibak') && t.pi >= 10 && lp.pi <= seat(st).pibak && (lp.pi || !has(st.rule, 'nopi'))) own.push(['피박', 2]);
    if (has(st.rule, 'gwangbak') && t.gwang >= 3 && !lp.gwang) own.push(['광박', 2]);
    if (!three && L.go && has(st.rule, 'gobak')) own.push(['고박', 2]);
    if (has(st.rule, 'zero') && !L.cap.length) own.push(['한 장도 못 먹음', 0]);
    return { p, mult: own, points: own.reduce((a, m) => a * m[1], all) };
  });
  const points = each.reduce((a, e) => a + e.points, 0);
  // 셋이 칠 때의 고박: 고를 부르고 진 사람(여럿이면 마지막에 부른 사람)이 다른 사람 몫까지 낸다
  const payer = three && has(st.rule, 'gobak') ? (st.goer || []).filter(p => p !== w).pop() : undefined;
  if (payer !== undefined) for (const e of each) { e.points = e.p === payer ? points : 0; if (e.p === payer) e.gobak = true; }
  return { base, lines, mult, each, points };
}

function rnd(n) { // 치우침 없는 0..n-1
  const a = new Uint32Array(1), lim = 2 ** 32 - 2 ** 32 % n;
  do root.crypto.getRandomValues(a); while (a[0] >= lim);
  return a[0] % n;
}
function shuffle(d, rand) { for (let i = d.length - 1; i > 0; i--) { const j = rand(i + 1); [d[i], d[j]] = [d[j], d[i]]; } return d; }
const count = (cs, m) => cs.filter(c => mon(c) === m).length;
// rule: {stake: 각자 시작 판돈, per: 1점에 얼마, n: 사람 수(없으면 2), debt: 돈이 떨어져도 마이너스로 계속, say: 세이클럽 룰, on: 따로 넣거나 뺀 룰}. 판돈이 바닥난 뒤에는 모두 처음 판돈으로 돌아간다
const MAX = 1e8; // 판돈 한도
const RULE = { stake: 10000, per: 100 };
function deal(prev, rule = prev ? prev.next || prev.rule : RULE, rand = rnd) {
  if (prev && !prev.over && !rule.debt && prev.money.some(m => m <= 0)) rule = { ...rule, debt: true }; // 이미 빚이 있으면 끝내기로 바꿀 수 없다
  const keep = prev && !prev.over, n = rule.n || 2, { hand: H, floor: F } = SEATS[n], all = [...Array(n).keys()];
  let d, floor, deck, gift;
  do {
    d = shuffle(CARD.map(c => c.id).filter(c => has(rule, 'bonus') || !plus(c)), rand);
    floor = d.slice(n * H, n * H + F); deck = d.slice(n * H + F); gift = [];
    for (let i = 0; i < F; i++) while (plus(floor[i])) { gift.push(floor[i]); floor[i] = deck.pop(); } // 바닥에 깔린 보너스 패는 선이 갖고 새로 깐다
  } while (floor.some(c => count(floor, mon(c)) === 4)); // 바닥에 같은 월 4장이면 다시 돌린다
  const hand = a => a.sort((x, y) => x - y);
  const P = h => ({ hand: hand(h), cap: [], bomb: 0, go: 0, goAt: 0, shake: 0, ppeok: 0, t: 0 }); // t: 마친 차례 수
  const st = {
    game: (prev ? prev.game : 0) + 1, turn: prev ? prev.first : rand(n), phase: 'play',
    p: all.map(i => P(d.slice(i * H, i * H + H))), floor, deck, ppeokBy: {}, goer: [],
    carry: keep ? prev.carry : 1, rule, money: keep ? prev.money : all.map(() => rule.stake), over: false, pend: null, res: null, ready: all.map(() => false), reset: null, yes: [],
    ev: [], evBase: prev ? prev.evBase + prev.ev.length : 0, v: (prev ? prev.v : 0) + 1,
  };
  st.lead = st.turn; st.p[st.turn].cap = gift; say(st, { e: 'deal' });
  if (n < 4) chongtong(st);
  else { st.phase = 'sell'; st.turn = (st.lead + 1) % n; } // 선은 꼭 치고, 다음 사람부터 칠지 정한다
  return st;
}
// 패를 들고 칠 사람이 정해진 뒤 총통을 본다
function chongtong(st) {
  const all = st.p.map((_, i) => i), four = all.map(i => st.p[i].hand.find(c => count(st.p[i].hand, mon(c)) === 4)), lucky = all.filter(i => four[i] !== undefined && has(st.rule, 'chong'));
  if (lucky.length > 1) draw(st);
  else for (const i of lucky) {
    if (has(st.rule, 'keep')) { st.phase = 'chong'; st.turn = i; break; } // 바로 이길지 그대로 칠지 고른다
    say(st, { e: 'reveal', p: i, cards: st.p[i].hand.filter(c => mon(c) === mon(four[i])), t: '총통' }); sudden(st, i, '총통');
  }
}
// 넷이 칠 때 한 사람이 쉰다. 앞의 두 사람이 다 친다고 하면 마지막 사람은 광을 팔고, 먼저 죽은 사람은 광값이 없다.
// 광값은 선이 아닌 두 사람이 광과 쌍피 한 장에 1점씩 낸다
function rest(st, p, sell) {
  const P = st.p[p], cards = sell ? P.hand.filter(c => CARD[c].k === '광' || CARD[c].n > 1) : [], from = [];
  st.out = p;
  for (const q of others(st, p)) if (q !== st.lead) {
    const owed = cards.length * st.rule.per, pay = st.rule.debt ? owed : Math.min(owed, st.money[q]);
    st.money[q] -= pay; st.money[p] += pay; from.push({ p: q, pay });
  }
  st.sale = { p, sell, cards, from, pay: from.reduce((a, f) => a + f.pay, 0) };
  st.deck = shuffle(st.deck.concat(P.hand), rnd); P.hand = [];
  st.turn = st.lead; st.phase = 'play'; say(st, { e: 'rest', ...st.sale }); chongtong(st);
}
const say = (st, e) => st.ev.push(e);
function tip(st, p, n, t) { // 판이 끝나기 전에 바로 받는 돈: 나는 점수의 n배
  const pay = st.p.map(() => 0);
  for (const q of others(st, p)) { const x = seat(st).win * n * st.rule.per, y = st.rule.debt ? x : Math.min(x, st.money[q]); pay[q] -= y; pay[p] += y; }
  st.money = st.money.map((m, i) => m + pay[i]); say(st, { e: 'tip', p, t, pay });
}
const drop = (a, c) => a.splice(a.indexOf(c), 1);
function sudden(st, w, why) { // 패와 상관없이 정해진 점수로 바로 이김
  const base = has(st.rule, 'seven') ? seat(st).win : seat(st).sudden, each = others(st, w).map(p => ({ p, mult: [], points: base * st.carry }));
  finish(st, w, { base, lines: [[why, base]], mult: st.carry > 1 ? [['지난 판 나가리', st.carry]] : [], each, points: each.length * base * st.carry });
}
function finish(st, w, r) {
  for (const e of r.each) { // 마이너스로 치지 않으면 가진 돈까지만 잃는다
    e.owed = e.points * st.rule.per; e.pay = st.rule.debt ? e.owed : Math.min(e.owed, st.money[e.p]);
  }
  const sum = k => r.each.reduce((a, e) => a + e[k], 0);
  st.phase = 'end'; st.res = { w, ...r, owed: sum('owed'), pay: sum('pay') };
  st.money = st.money.map((x, i) => i === w ? x + st.res.pay : x - (r.each.find(e => e.p === i) || { pay: 0 }).pay); st.over = !st.rule.debt && st.money.includes(0);
  st.first = w; st.carry = 1;
  say(st, { e: 'end' });
}
function draw(st) {
  st.phase = 'end'; st.res = { w: -1 }; st.first = st.turn; st.carry = !has(st.rule, 'carry') ? 1 : has(st.rule, 'cap8') ? Math.min(8, st.carry * 2) : st.carry * 2;
  st.over = !st.rule.debt && st.money.includes(0); say(st, { e: 'end' });
}
function steal(st, p, n, why) { // 다른 사람마다 n장씩
  for (const q of others(st, p)) for (let k = 0; k < n; k++) {
    const from = st.p[q].cap, pis = from.filter(c => CARD[c].k === '피' || (c === KUKJIN && st.p[q].kuk)).sort((a, b) => (a === KUKJIN ? 2 : CARD[a].n) - (b === KUKJIN ? 2 : CARD[b].n));
    if (!pis.length) break;
    const big = has(st.rule, 'big') && (pis[0] === KUKJIN || CARD[pis[0]].n > 1);
    drop(from, pis[0]); st.p[p].cap.push(pis[0]); if (pis[0] === KUKJIN) { st.p[q].kuk = false; st.p[p].kuk = true; } say(st, { e: 'steal', p, q, card: pis[0], why });
    if (big) break; // 세이클럽 룰: 두 장을 걷을 때도 쌍피나 삼피면 한 장만
  }
}
function capture(st, p, cards) {
  for (const c of cards) { drop(st.floor, c); st.p[p].cap.push(c); }
  say(st, { e: 'cap', p, cards });
}
// 쪽, 따닥, 싹쓸이로 피 걷기. 못 걷으면 까닭을 화면에 알린다
function bonus(st, p, why) {
  if (!has(st.rule, 'jjok')) return;
  const end = !st.p[p].hand.length, n = st.ev.length;
  if (!end) steal(st, p, 1, why);
  if (st.ev.length === n) say(st, { e: 'dry', p, why, end });
}
const last = P => !P.hand.length && !P.bomb;
const same = (st, c) => st.floor.filter(x => x !== c && mon(x) === mon(c));
// 두 장이 같은 값이면 고를 필요가 없다
const alike = (a, b) => CARD[a].k === CARD[b].k && CARD[a].n === CARD[b].n && CARD[a].s === CARD[b].s;
// 더미에 쌓인 3장을 먹을 때
function takeStack(st, p, cards) {
  const m = mon(cards[0]), by = st.ppeokBy[m];
  capture(st, p, cards);
  if (by === undefined) return;
  delete st.ppeokBy[m];
  if (by === p) say(st, { e: 'say', p, t: '자뻑' });
  steal(st, p, by === p && has(st.rule, 'self') ? 2 : 1, '뻑');
}

// 한 차례: 손패 내기 -> (고르기) -> 더미 뒤집기 -> (고르기) -> 정산
function afterPlay(st) { // pend: {c: 낸 패, take: 먹기로 한 바닥패, bomb}
  const p = st.turn, q = st.pend, P = st.p[p]; let d;
  for (;;) {
    d = st.deck.pop(); st.floor.push(d); say(st, { e: 'flip', p, card: d });
    if (!plus(d)) break;
    capture(st, p, [d]); if (has(st.rule, 'plus')) steal(st, p, 1, '보너스'); // 보너스 패가 나오면 갖고 한 장 더 뒤집는다
  }
  const c = q.c, hit = c !== null && mon(d) === mon(c) && !q.done;
  if (hit) {
    const all = [c, d, ...same(st, c).filter(x => x !== d)];
    if (all.length === 2) { say(st, { e: 'say', p, t: '쪽' }); capture(st, p, all); bonus(st, p, '쪽'); }
    else if (all.length === 3) {
      st.ppeokBy[mon(c)] = p; P.ppeok++; say(st, { e: 'say', p, t: '뻑' });
      if (P.ppeok === P.t + 1 && P.ppeok < 4 && has(st.rule, 'first')) tip(st, p, P.ppeok, ['첫뻑', '연뻑', '삼연뻑'][P.t]); // 첫 차례부터 이어서 싼 것
      if (P.ppeok === 3 && has(st.rule, 'three')) return sudden(st, p, '세 번 뻑');
    } else { say(st, { e: 'say', p, t: '따닥' }); capture(st, p, all); bonus(st, p, '따닥'); if (P.t === 0 && has(st.rule, 'ttadak')) tip(st, p, 1, '첫따닥'); }
    return endTurn(st);
  }
  if (q.take !== undefined) capture(st, p, [c, q.take]); // 1월 광은 번호가 0이라 참거짓으로 보면 안 된다
  const f = same(st, d);
  if (f.length === 2 && !alike(f[0], f[1])) { st.phase = 'pick'; st.pend = { flip: d, from: f }; return; }
  if (f.length === 3) takeStack(st, p, [d, ...f]);
  else if (f.length) capture(st, p, [d, f[0]]);
  endTurn(st);
}
function endTurn(st) {
  const p = st.turn, P = st.p[p];
  if (P.t !== undefined) P.t++; // 옛 판에는 없다
  st.pend = null; st.left = st.floor.includes(st.played) ? st.played : null; st.played = null; // left: 방금 짝 없이 버린 패
  if (!st.floor.length && P.hand.length) { say(st, { e: 'say', p, t: '싹쓸이' }); bonus(st, p, '싹쓸이'); } // 손패를 다 낸 뒤 바닥이 비는 것은 당연한 일이라 싹쓸이가 아니다. 폭탄 뒤 뒤집기만 남았을 때도 같다
  // 국진을 막 먹었거나, 넘기면 날 수 있을 때는 쌍피로 넘길지 먼저 묻는다
  const now = score(P).total, up = s => s >= seat(st).win && s > P.goAt;
  if (canMove(P) && (!P.kukAsked || (!up(now) && up(tally(P.cap, true).total)))) { P.kukAsked = true; st.phase = 'kuk'; return; }
  judge(st);
}
function judge(st) {
  const p = st.turn, P = st.p[p], s = score(P).total;
  if (s >= seat(st).win && s > P.goAt) {
    if (last(P)) return finish(st, p, settle(st, p));
    st.phase = 'gostop'; return;
  }
  pass(st);
}
function pass(st) {
  st.phase = 'play';
  if (st.p.every(last)) return draw(st);
  st.turn = others(st, st.turn)[0];
  if (has(st.rule, 'mission') && (st.turns = (st.turns || 0) + 1) === others(st, st.turn).length + 1) mission(st);
}
// 손패로 할 수 있는 특별한 수: 'bomb' | 'shake' | null
function special(hand, floor, c, two) {
  const h = count(hand, mon(c)), f = count(floor, mon(c));
  if (two && ((h === 2 && f === 2) || (h === 4 && !f))) return f ? 'bomb' : 'shake'; // 세이클럽 룰: 두 장 폭탄, 네 장 흔들기
  if (h !== 3) return null;
  return f === 1 ? 'bomb' : f === 0 ? 'shake' : null;
}
// 두 사람의 행동. 규칙에 어긋나면 상태를 건드리지 않고 false.
function act(st, p, a) {
  if (!a || typeof a !== 'object') return false;
  // soft: 돈은 그대로 두고 룰만 다음 판부터(next) 바꾸자고 묻는 것
  // 처음부터 다시: 한 사람이 묻고(reset에 그 사람), 모두 reset을 보내면(yes) 다 준비된 것으로 보고 새로 돌린다
  if (a.t === 'reset') {
    if (st.reset != null && st.yes.includes(p)) return false;
    if (st.reset == null) { // 묻는 사람이 새 판돈을 함께 정할 수 있다
      if (a.soft && (st.over || !a.rule)) return false;
      if (a.debt && !st.over) return false; // 파산한 자리에서 마이너스로 이어 치자고 묻기
      const r = a.rule, ok = x => Number.isInteger(x) && x > 0 && x <= MAX;
      if (r && !(ok(r.stake) && ok(r.per) && r.per <= r.stake)) return false;
      st.reset = p; st.yes = []; st.newRule = r ? { ...st.rule, stake: a.soft ? st.rule.stake : r.stake, per: r.per, debt: !!r.debt || !!a.soft && st.money.some(m => m <= 0), ...('say' in r && { say: !!r.say, on: picked(r.on) }) } : st.rule; st.owe = !!a.debt; st.soft = !!a.soft;
    }
    st.yes.push(p);
    if (st.yes.length === st.p.length && st.soft) { st.next = st.newRule; st.nextAt = st.v + 1; st.reset = null; }
    else if (st.yes.length === st.p.length && st.owe) { // 못 낸 돈까지 마저 내고 다음 판으로
      st.rule = { ...st.rule, debt: true }; if (st.next) st.next.debt = true; st.over = false; st.ready = st.p.map(() => true);
      for (const e of st.res.each || []) { st.money[e.p] -= e.owed - e.pay; st.money[st.res.w] += e.owed - e.pay; }
    } else if (st.yes.length === st.p.length) { st.over = true; st.next = null; st.rule = st.newRule || st.rule; st.ready = st.p.map(() => true); st.first = rnd(st.p.length); }
    st.v++; return true;
  }
  if (a.t === 'noreset') { if (st.reset == null) return false; st.reset = null; st.v++; return true; }
  if (st.reset != null) return false;
  if (a.t === 'next') {
    if (st.phase !== 'end' || st.ready[p]) return false;
    st.ready[p] = true; st.v++; return true;
  }
  const P = st.p[p];
  if (a.t === 'kuk') { // 국진을 쌍피로 넘기기(되돌릴 수 없음). 내 차례가 아니어도 된다
    const asked = st.phase === 'kuk' && p === st.turn;
    if (st.phase === 'end' || (a.pi ? !canMove(P) : !asked)) return false;
    if (a.pi && st.phase === 'gostop' && p === st.turn) { const s = tally(P.cap, true).total; if (s < seat(st).win || s <= P.goAt) return false; } // 넘겨서 난 것이 없어지면 안 된다
    if (a.pi) { P.kuk = true; say(st, { e: 'kuk', p }); }
    if (asked) judge(st);
    st.v++; return true;
  }
  if (p !== st.turn) return false;
  if (st.phase === 'sell') {
    if (a.t === 'die') rest(st, p, false);
    else if (a.t !== 'stay') return false;
    else { say(st, { e: 'stay', p }); const next = (p + 1) % st.p.length; if ((next + 1) % st.p.length === st.lead) rest(st, next, true); else st.turn = next; }
  } else if (st.phase === 'chong') {
    if (a.t !== 'chong') return false;
    if (a.stop) { const four = P.hand.find(c => count(P.hand, mon(c)) === 4); say(st, { e: 'reveal', p, cards: P.hand.filter(c => mon(c) === mon(four)), t: '총통' }); sudden(st, p, '총통'); }
    else { st.phase = 'play'; st.turn = st.lead; }
  } else if (a.t === 'play' && st.phase === 'play') {
    const c = a.card;
    if (!P.hand.includes(c)) return false;
    if (plus(c)) { // 보너스 패: 내 앞에 놓고 피를 걷고 한 장 받아 이어서 친다
      if (a.how) return false;
      drop(P.hand, c); P.cap.push(c); say(st, { e: 'bonus', p, card: c }); if (has(st.rule, 'plus')) steal(st, p, 1, '보너스');
      const d = st.deck.pop(); P.hand.push(d); P.hand.sort((x, y) => x - y); say(st, { e: 'draw', p, card: d });
      st.v++; return true;
    }
    const sp = special(P.hand, st.floor, c, has(st.rule, 'two'));
    if (a.how && a.how !== sp) return false;
    const f = same(st, c);
    if (a.how === 'bomb') {
      const three = P.hand.filter(x => mon(x) === mon(c));
      for (const x of three) { drop(P.hand, x); st.floor.push(x); }
      P.bomb += three.length - 1; P.shake++;
      say(st, { e: 'bomb', p, cards: three }); capture(st, p, [...three, ...f]); steal(st, p, has(st.rule, 'nuke') && f.length === 1 && f[0] === st.left ? 2 : 1, '폭탄'); // 세이클럽 룰의 핵폭탄: 방금 버린 패를 폭탄으로 먹으면 두 장
      st.pend = { c, done: true };
      afterPlay(st);
    } else {
      if (a.how === 'shake') { P.shake++; say(st, { e: 'reveal', p, cards: P.hand.filter(x => mon(x) === mon(c)), t: '흔들기' }); }
      drop(P.hand, c); st.floor.push(c); say(st, { e: 'play', p, card: c });
      st.pend = { c }; st.played = c;
      if (f.length === 3) { takeStack(st, p, [c, ...f]); st.pend.done = true; afterPlay(st); }
      else if (f.length === 2 && !alike(f[0], f[1])) { st.phase = 'pick'; st.pend.from = f; }
      else { if (f.length) st.pend.take = f[0]; afterPlay(st); }
    }
  } else if (a.t === 'pass' && st.phase === 'play' && P.bomb) { // 폭탄 뒤에는 손패 없이 뒤집기만
    P.bomb--; say(st, { e: 'pass', p }); st.pend = { c: null }; afterPlay(st);
  } else if (a.t === 'pick' && st.phase === 'pick' && st.pend.from.includes(a.card)) {
    st.phase = 'play';
    if (st.pend.flip !== undefined) { capture(st, p, [st.pend.flip, a.card]); endTurn(st); }
    else { st.pend.take = a.card; afterPlay(st); }
  } else if (a.t === 'go' && st.phase === 'gostop') {
    P.go++; (st.goer ||= []).push(p); P.goAt = score(P).total; say(st, { e: 'go', p, n: P.go }); pass(st);
  } else if (a.t === 'stop' && st.phase === 'gostop') {
    say(st, { e: 'stop', p }); finish(st, p, settle(st, p));
  } else return false;
  st.v++; return true;
}
// p가 봐도 되는 것만 담는다: 상대 손패와 더미는 장수만
function view(st, p) {
  const P = (i) => ({ ...st.p[i], hand: i === p ? st.p[i].hand : st.p[i].hand.length });
  return { ...st, me: p, p: st.p.map((_, i) => P(i)), deck: st.deck.length, floor: st.phase === 'sell' ? [] : st.floor, // 칠지 정하는 동안 바닥은 덮어 둔다
    ev: st.ev.map(e => e.e === 'draw' && e.p !== p ? { e: e.e, p: e.p } : e) }; // 상대가 받은 패는 보이지 않는다
}
// 내 손패 c: '초출'은 같은 월이 바닥에도 먹은 패에도 아직 한 장도 없는 것, '죽은'은 나머지가 모두 먹혔거나 내 손에 있어 버려도 상대가 못 먹는 것
function fresh(vw, c) {
  const near = cs => count(cs, mon(c)), cap = near(vw.p.flatMap(P => P.cap)); if (plus(c) || near(vw.floor)) return '';
  return !cap ? '초출' : cap + near(vw.p[vw.me].hand) === 4 ? '죽은' : '';
}
// 고도리, 홍단, 청단, 초단을 몇 장 모았는지. cut: 남은 패를 다른 사람이 먹어 더는 모을 수 없음
const sets = (st, p) => MISSIONS.slice(0, 4).map(([name, cs]) => ({ name, have: cs.filter(c => st.p[p].cap.includes(c)).length, cut: st.p.some((P, i) => i !== p && cs.some(c => P.cap.includes(c))) })).filter(s => s.have > (s.cut ? 1 : 0));
const top = (P, cs) => Math.max(tally(cs, P.kuk).total, cs.includes(KUKJIN) ? tally(cs, true).total : 0); // P가 cs를 모았을 때의 점수, 국진은 유리한 쪽으로
// 고/스톱을 고를 때 알려 줄 상대 p의 점수와 위협. 보이는 것(먹은 패, 내 손패)만으로 따진다
function threat(vw, p) {
  const P = vw.p[p], me = vw.p[vw.me], cap = P.cap, list = [], best = cs => top(P, cs);
  const gone = [...vw.p.flatMap(x => x.cap), ...me.hand], free = CARD.map(c => c.id).filter(c => !gone.includes(c) && (!plus(c) || has(vw.rule, 'bonus')));
  const now = best(cap), need = Math.max(seat(vw).win, P.goAt + 1), t = score(P), mine = score(me), pi = cap.includes(KUKJIN) ? tally(cap, true).pi : t.pi, left = cs => cs.filter(c => !cap.includes(c));
  const near = cs => left(cs).length === 1 && free.includes(left(cs)[0]);
  if (P.go) list.push(P.go + '고를 부른 상태');
  MISSIONS.slice(0, 4).forEach(([name, cs], i) => { if (near(cs)) list.push(`${name} 한 장 남음 (+${i === 3 ? 5 : 3}점)`); });
  const light = Math.max(0, ...free.filter(c => CARD[c].k === '광').map(c => best([...cap, c]) - now));
  if (light) list.push(`광 ${t.gwang}장, 한 장 더 먹으면 +${light}점`);
  if (pi > 7) list.push(`피 ${pi}장` + (pi < 10 ? ' (10장부터 점수)' : ''));
  for (const [k, n] of [['열끗', t.yeol], ['띠', cap.filter(c => CARD[c].k === '띠').length]]) if (n > 3) list.push(`${k} ${n}장` + (n < 5 ? ' (5장부터 점수)' : ''));
  const m = vw.mission; if (m && (near(m.cards) || !left(m.cards).length)) list.push(`미션 ${near(m.cards) ? '한 장 남음' : '다 모음'} (${m.x}배)`);
  if (P.shake) list.push(`흔들기·폭탄 ${P.shake}번 (${2 ** P.shake}배)`);
  if (has(vw.rule, 'pibak') && pi > 7 && mine.pi <= seat(vw).pibak && (mine.pi || !has(vw.rule, 'nopi'))) list.push(`내 피가 ${mine.pi}장이라 피박 위험`);
  if (has(vw.rule, 'gwangbak') && !mine.gwang && (t.gwang > 2 || (t.gwang === 2 && light))) list.push('내 광이 없어 광박 위험');
  return { score: now, need, one: now >= need || free.some(c => best([...cap, c]) >= need), list };
}
// 두 장 가운데 먹을 것을 고를 때: 패마다 유리한 점(list)과 추천(pick). 보이는 것(먹은 패)만으로 따지고, 값의 크기는 어림으로 정했다
function advise(vw, nm = () => '상대') {
  const me = vw.p[vw.me], { win } = seat(vw), foes = others(vw, vw.me).map(i => [i, vw.p[i]]), base = [...me.cap, vw.pend.flip ?? vw.pend.c], lost = c => foes.some(([, P]) => P.cap.includes(c));
  const out = vw.pend.from.map(c => {
    const d = CARD[c], list = [], now = top(me, base), then = top(me, [...base, c]), gain = then - now, made = [], t = tally([...base, c], me.kuk);
    let v = { 광: 4, 열: c === KUKJIN ? 3 : 1.5, 띠: 1.5, 피: d.n > 1 ? 3 : 1 }[d.k] + gain * 4;
    MISSIONS.slice(0, 4).forEach(([name, cs], i) => {
      if (!cs.includes(c)) return;
      const n = cs.filter(x => x === c || base.includes(x)).length, big = i === 3 ? 5 : 3;
      if (n === 3) made.push(name); else if (!cs.some(lost)) { v += n === 2 ? big - 1 : 1; list.push(n === 2 ? `${name} 한 장 남음` : `${name} 1/3`); }
    });
    if (gain > 0) list.unshift(`${made.join(', ') || (d.k === '광' ? `광 ${t.gwang}장` : d.k === '열' ? '열끗' : d.k)}${made.length ? ' 완성' : ''} (+${gain}점)`);
    if (then >= Math.max(win, me.goAt + 1) && gain > 0) { v += 10; list.unshift('먹으면 바로 날 수 있음'); }
    if (d.k === '광' && !gain) list.push(`광 ${t.gwang}장째`);
    if (d.k === '피' && d.n > 1) list.push('피 두 장'); if (c === KUKJIN) list.push('쌍피로도 씀');
    const m = vw.mission; if (m && m.cards.includes(c) && !m.cards.some(lost)) { v += 3; list.push(`미션 패 (${m.x}배)`); }
    for (const [i, P] of foes) {
      const a = top(P, P.cap), b = top(P, [...P.cap, c]), set = MISSIONS.slice(0, 4).find(([, cs]) => cs.includes(c) && cs.every(x => x === c || P.cap.includes(x)));
      if (b > a) { v += (b - a) * 3 + (b >= Math.max(win, P.goAt + 1) ? 8 : 0); list.push(`${nm(i)} ${set ? set[0] : d.k === '광' ? '광' : `+${b - a}점`} 막음`); }
    }
    return { c, v, list };
  }), [a, b] = out.map(x => x.v);
  return out.map((x, i) => ({ ...x, pick: Math.abs(a - b) >= 1 && x.v === Math.max(a, b) }));
}
// 연습 상대: 지금 보이는 것만으로 가장 값나가는 짝을 고른다
function bot(vw) {
  const me = vw.p[vw.me], val = c => ({ 광: 5, 열: 3, 띠: 3, 피: CARD[c].n * 1.5 })[CARD[c].k];
  if (vw.phase === 'end') return { t: 'next' };
  if (vw.phase === 'gostop') return { t: others(vw, vw.me).every(i => vw.p[i].hand > seat(vw).hand * .4 && score(vw.p[i]).total < seat(vw).win / 2) ? 'go' : 'stop' };
  if (vw.phase === 'sell') return { t: me.hand.filter(c => CARD[c].k !== '피').length > 2 ? 'stay' : 'die' };
  if (vw.phase === 'chong') return { t: 'chong', stop: true };
  if (vw.phase === 'kuk') { const y = tally(me.cap, false), pi = tally(me.cap, true); return { t: 'kuk', pi: pi.total > y.total || (pi.total === y.total && y.yeol < 4) }; }
  if (vw.phase === 'pick') return { t: 'pick', card: vw.pend.from.slice().sort((a, b) => val(b) - val(a))[0] };
  let best = null;
  for (const c of me.hand) {
    const f = vw.floor.filter(x => mon(x) === mon(c)), how = special(me.hand, vw.floor, c, has(vw.rule, 'two'));
    const v = plus(c) ? 25 : how ? 20 : f.length === 3 ? 15 : f.length ? val(c) + Math.max(...f.map(val)) : -val(c);
    if (!best || v > best.v) best = { v, a: { t: 'play', card: c, ...(how && { how }) } };
  }
  return best ? best.a : { t: 'pass' };
}
const api = { OPTS, has, RULE, MAX, SEATS, CARD, KUKJIN, plus, mon, tally, score, canMove, settle, deal, act, view, special, fresh, sets, threat, advise, bot };
if (typeof module !== 'undefined') module.exports = api; else root.Engine = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
