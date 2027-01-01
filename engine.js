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
  if (t.yeol >= 7) mult.push(['멍따', 2]);
  if (st.mission && st.mission.cards.every(c => W.cap.includes(c))) mult.push(['미션 ' + st.mission.name, st.mission.x]);
  if (st.carry > 1) mult.push(['지난 판 나가리', st.carry]);
  const base = t.total + W.go, all = mult.reduce((a, m) => a * m[1], base);
  const each = others(st, w).map(p => {
    const L = st.p[p], lp = score(L), own = [];
    if (t.pi >= 10 && lp.pi <= seat(st).pibak && (lp.pi || !st.rule.say)) own.push(['피박', 2]);
    if (t.gwang >= 3 && !lp.gwang) own.push(['광박', 2]);
    if (!three && L.go) own.push(['고박', 2]);
    if (st.rule.say && !L.cap.length) own.push(['한 장도 못 먹음', 0]);
    return { p, mult: own, points: own.reduce((a, m) => a * m[1], all) };
  });
  const points = each.reduce((a, e) => a + e.points, 0);
  // 셋이 칠 때의 고박: 고를 부르고 진 사람(여럿이면 마지막에 부른 사람)이 다른 사람 몫까지 낸다
  const payer = three ? (st.goer || []).filter(p => p !== w).pop() : undefined;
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
// rule: {stake: 각자 시작 판돈, per: 1점에 얼마, n: 사람 수(없으면 2), debt: 돈이 떨어져도 마이너스로 계속, say: 세이클럽 룰}. 판돈이 바닥난 뒤에는 모두 처음 판돈으로 돌아간다
const MAX = 1e8; // 판돈 한도
const RULE = { stake: 10000, per: 100 };
function deal(prev, rule = prev ? prev.rule : RULE, rand = rnd) {
  const keep = prev && !prev.over, n = rule.n || 2, { hand: H, floor: F } = SEATS[n], all = [...Array(n).keys()];
  let d, floor, deck, gift;
  do {
    d = shuffle(CARD.map(c => c.id).filter(c => rule.say || !plus(c)), rand);
    floor = d.slice(n * H, n * H + F); deck = d.slice(n * H + F); gift = [];
    for (let i = 0; i < F; i++) while (plus(floor[i])) { gift.push(floor[i]); floor[i] = deck.pop(); } // 바닥에 깔린 보너스 패는 선이 갖고 새로 깐다
  } while (floor.some(c => count(floor, mon(c)) === 4)); // 바닥에 같은 월 4장이면 다시 돌린다
  const hand = a => a.sort((x, y) => x - y);
  const P = h => ({ hand: hand(h), cap: [], bomb: 0, go: 0, goAt: 0, shake: 0, ppeok: 0 });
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
  const all = st.p.map((_, i) => i), four = all.map(i => st.p[i].hand.find(c => count(st.p[i].hand, mon(c)) === 4)), lucky = all.filter(i => four[i] !== undefined);
  if (lucky.length > 1) draw(st);
  else for (const i of lucky) {
    if (st.rule.say) { st.phase = 'chong'; st.turn = i; break; } // 바로 이길지 그대로 칠지 고른다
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
const drop = (a, c) => a.splice(a.indexOf(c), 1);
function sudden(st, w, why) { // 패와 상관없이 정해진 점수로 바로 이김
  const base = st.rule.say ? seat(st).win : seat(st).sudden, each = others(st, w).map(p => ({ p, mult: [], points: base * st.carry }));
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
  st.phase = 'end'; st.res = { w: -1 }; st.first = st.turn; st.carry = st.rule.say ? Math.min(8, st.carry * 2) : st.carry * 2; st.over = !st.rule.debt && st.money.includes(0); say(st, { e: 'end' });
}
function steal(st, p, n, why) { // 다른 사람마다 n장씩
  for (const q of others(st, p)) for (let k = 0; k < n; k++) {
    const from = st.p[q].cap, pis = from.filter(c => CARD[c].k === '피' || (c === KUKJIN && st.p[q].kuk)).sort((a, b) => (a === KUKJIN ? 2 : CARD[a].n) - (b === KUKJIN ? 2 : CARD[b].n));
    if (!pis.length) break;
    const big = st.rule.say && (pis[0] === KUKJIN || CARD[pis[0]].n > 1);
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
  const end = last(st.p[p]), n = st.ev.length;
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
  steal(st, p, by === p ? 2 : 1, '뻑');
}

// 한 차례: 손패 내기 -> (고르기) -> 더미 뒤집기 -> (고르기) -> 정산
function afterPlay(st) { // pend: {c: 낸 패, take: 먹기로 한 바닥패, bomb}
  const p = st.turn, q = st.pend, P = st.p[p]; let d;
  for (;;) {
    d = st.deck.pop(); st.floor.push(d); say(st, { e: 'flip', p, card: d });
    if (!plus(d)) break;
    capture(st, p, [d]); steal(st, p, 1, '보너스'); // 보너스 패가 나오면 갖고 한 장 더 뒤집는다
  }
  const c = q.c, hit = c !== null && mon(d) === mon(c) && !q.done;
  if (hit) {
    const all = [c, d, ...same(st, c).filter(x => x !== d)];
    if (all.length === 2) { say(st, { e: 'say', p, t: '쪽' }); capture(st, p, all); bonus(st, p, '쪽'); }
    else if (all.length === 3) {
      st.ppeokBy[mon(c)] = p; P.ppeok++; say(st, { e: 'say', p, t: '뻑' });
      if (P.ppeok === 3) return sudden(st, p, '세 번 뻑');
    } else { say(st, { e: 'say', p, t: '따닥' }); capture(st, p, all); bonus(st, p, '따닥'); }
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
  st.pend = null; st.left = st.floor.includes(st.played) ? st.played : null; st.played = null; // left: 방금 짝 없이 버린 패
  if (!st.floor.length && !last(P)) { say(st, { e: 'say', p, t: '싹쓸이' }); bonus(st, p, '싹쓸이'); } // 마지막 패로 바닥이 비는 것은 당연한 일이라 싹쓸이가 아니다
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
  if (st.rule.say && (st.turns = (st.turns || 0) + 1) === others(st, st.turn).length + 1) mission(st);
}
// 손패로 할 수 있는 특별한 수: 'bomb' | 'shake' | null
function special(hand, floor, c, say) {
  const h = count(hand, mon(c)), f = count(floor, mon(c));
  if (say && ((h === 2 && f === 2) || (h === 4 && !f))) return f ? 'bomb' : 'shake'; // 세이클럽 룰: 두 장 폭탄, 네 장 흔들기
  if (h !== 3) return null;
  return f === 1 ? 'bomb' : f === 0 ? 'shake' : null;
}
// 두 사람의 행동. 규칙에 어긋나면 상태를 건드리지 않고 false.
function act(st, p, a) {
  if (!a || typeof a !== 'object') return false;
  // 처음부터 다시: 한 사람이 묻고(reset에 그 사람), 모두 reset을 보내면(yes) 다 준비된 것으로 보고 새로 돌린다
  if (a.t === 'reset') {
    if (st.reset != null && st.yes.includes(p)) return false;
    if (st.reset == null) { // 묻는 사람이 새 판돈을 함께 정할 수 있다
      if (a.debt && !st.over) return false; // 파산한 자리에서 마이너스로 이어 치자고 묻기
      const r = a.rule, ok = x => Number.isInteger(x) && x > 0 && x <= MAX;
      if (r && !(ok(r.stake) && ok(r.per) && r.per <= r.stake)) return false;
      st.reset = p; st.yes = []; st.newRule = r ? { ...st.rule, stake: r.stake, per: r.per, debt: !!r.debt, say: 'say' in r ? !!r.say : !!st.rule.say } : st.rule; st.owe = !!a.debt;
    }
    st.yes.push(p);
    if (st.yes.length === st.p.length && st.owe) { // 못 낸 돈까지 마저 내고 다음 판으로
      st.rule = { ...st.rule, debt: true }; st.over = false; st.ready = st.p.map(() => true);
      for (const e of st.res.each || []) { st.money[e.p] -= e.owed - e.pay; st.money[st.res.w] += e.owed - e.pay; }
    } else if (st.yes.length === st.p.length) { st.over = true; st.rule = st.newRule || st.rule; st.ready = st.p.map(() => true); st.first = rnd(st.p.length); }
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
      drop(P.hand, c); P.cap.push(c); say(st, { e: 'bonus', p, card: c }); steal(st, p, 1, '보너스');
      const d = st.deck.pop(); P.hand.push(d); P.hand.sort((x, y) => x - y); say(st, { e: 'draw', p, card: d });
      st.v++; return true;
    }
    const sp = special(P.hand, st.floor, c, st.rule.say);
    if (a.how && a.how !== sp) return false;
    const f = same(st, c);
    if (a.how === 'bomb') {
      const three = P.hand.filter(x => mon(x) === mon(c));
      for (const x of three) { drop(P.hand, x); st.floor.push(x); }
      P.bomb += three.length - 1; P.shake++;
      say(st, { e: 'bomb', p, cards: three }); capture(st, p, [...three, ...f]); steal(st, p, st.rule.say && f.length === 1 && f[0] === st.left ? 2 : 1, '폭탄'); // 세이클럽 룰의 핵폭탄: 방금 버린 패를 폭탄으로 먹으면 두 장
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
    const f = vw.floor.filter(x => mon(x) === mon(c)), how = special(me.hand, vw.floor, c, vw.rule.say);
    const v = plus(c) ? 25 : how ? 20 : f.length === 3 ? 15 : f.length ? val(c) + Math.max(...f.map(val)) : -val(c);
    if (!best || v > best.v) best = { v, a: { t: 'play', card: c, ...(how && { how }) } };
  }
  return best ? best.a : { t: 'pass' };
}
const api = { RULE, MAX, SEATS, CARD, KUKJIN, plus, mon, tally, score, canMove, settle, deal, act, view, special, bot };
if (typeof module !== 'undefined') module.exports = api; else root.Engine = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
