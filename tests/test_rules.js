// 맞고 규칙 검사: node tests/test_rules.js
const A = require('assert'), E = require('../engine.js');
const blank = o => ({ game: 1, turn: 0, phase: 'play', floor: [], deck: [], ppeokBy: {}, carry: 1, rule: E.RULE, money: [10000, 10000], over: false, pend: null, res: null,
  ready: [false, false], ev: [], evBase: 0, v: 1, ...o, p: (o.p && o.p[2] ? [0, 1, 2] : [0, 1]).map(i => ({ hand: [], cap: [], bomb: 0, go: 0, goAt: 0, shake: 0, ppeok: 0, ...(o.p || [])[i] })) });
const said = st => st.ev.filter(e => e.e === 'say').map(e => e.t);
const id = (m, i) => (m - 1) * 4 + i;

// 점수
const sc = (cap, kuk) => E.score({ cap, kuk }).total;
A.equal(sc([0, 8, 28]), 3); A.equal(sc([0, 8, 44]), 2); A.equal(sc([0, 8, 28, 40]), 4); A.equal(sc([0, 8, 28, 40, 44]), 15);
A.equal(sc([4, 12, 29]), 5); A.equal(sc([1, 5, 9]), 3); A.equal(sc([21, 33, 37]), 3); A.equal(sc([13, 17, 25]), 3);
A.equal(sc([1, 5, 13, 17, 46]), 1, '비띠는 족보 없이 장수만');
A.equal(sc([2, 3, 6, 7, 10, 11, 41, 47]), 1, '쌍피 두 장 포함 피 10');
A.deepEqual([false, true].map(k => sc([2, 3, 6, 7, 10, 11, 41, 32], k)), [0, 1], '국진은 넘겨야 쌍피');
{ // 국진을 먹으면 묻고, 두었다가 나중에(남의 차례에도) 넘길 수 있고, 되돌릴 수 없으며, 쌍피로서 뺏긴다
  const mk = (cap = []) => blank({ p: [{ hand: [34, 20], cap }, { hand: [9, 10] }], floor: [32, 30], deck: [45, 15] });
  let s = mk(); E.act(s, 0, { t: 'play', card: 34 }); A.equal(s.phase, 'kuk'); A(!E.act(s, 1, { t: 'kuk', pi: true }) && !E.act(s, 0, { t: 'play', card: 20 }));
  A(E.act(s, 0, { t: 'kuk' }) && s.turn === 1 && s.phase === 'play' && !s.p[0].kuk); A(E.act(s, 0, { t: 'kuk', pi: true }) && s.p[0].kuk && s.turn === 1 && !E.act(s, 0, { t: 'kuk', pi: true }) && !E.act(s, 0, { t: 'kuk' }));
  s.p[0].cap = [32]; s.p[1].hand = [0, 1, 2, 9]; s.floor = [3, 30]; A(E.act(s, 1, { t: 'play', card: 0, how: 'bomb' })); A(s.p[1].cap.includes(32) && s.p[1].kuk && !s.p[0].kuk, '쌍피로 뺏김');
  const pi = [2, 3, 6, 7, 10, 11, 14, 15, 18, 19, 22, 23, 26]; // 피 13에 34와 국진이 쌍피면 7점
  s = mk(pi); E.act(s, 0, { t: 'play', card: 34 }); A(E.act(s, 0, { t: 'kuk', pi: true })); A.equal(s.phase, 'gostop');
  s = mk(pi); E.act(s, 0, { t: 'play', card: 34 }); A(E.act(s, 0, { t: 'kuk' })); A.equal(s.turn, 1);
}

// 쪽
let s = blank({ p: [{ hand: [2, 20] }, { hand: [9, 10], cap: [6, 47] }], floor: [30], deck: [14, 3] });
A(E.act(s, 0, { t: 'play', card: 2 })); A.deepEqual(said(s), ['쪽']); A.deepEqual(s.p[0].cap.sort(), [2, 3, 6]); A.equal(s.turn, 1);
// 뻑, 자뻑, 남의 뻑
s = blank({ p: [{ hand: [2, 1] }, { hand: [9, 10], cap: [6, 7] }], floor: [0, 30], deck: [14, 15, 3] });
A(E.act(s, 0, { t: 'play', card: 2 })); A.deepEqual(said(s), ['뻑']); A.equal(s.p[0].cap.length, 0);
s.turn = 0; s.p[0].hand.push(20); A(E.act(s, 0, { t: 'play', card: 1 })); A(said(s).includes('자뻑')); A.equal(s.p[0].cap.length, 6);
s = blank({ p: [{ hand: [1, 20] }, { hand: [9], cap: [6, 7] }], floor: [0, 2, 3, 30], ppeokBy: { 1: 1 }, deck: [14] });
A(E.act(s, 0, { t: 'play', card: 1 })); A.equal(s.p[0].cap.length, 5);
// 따닥: 두 장 중 고른 뒤 같은 월이 뒤집힘
s = blank({ p: [{ hand: [2, 20] }, { hand: [9], cap: [6] }], floor: [0, 1, 30], deck: [3] });
A(E.act(s, 0, { t: 'play', card: 2 })); A.equal(s.phase, 'pick'); A(!E.act(s, 0, { t: 'pick', card: 30 })); A(E.act(s, 0, { t: 'pick', card: 0 }));
A.deepEqual(said(s), ['따닥']); A.equal(s.p[0].cap.length, 5);
// 폭탄 뒤 손패를 다 내고 뒤집기만 남았으면, 마지막 패로도 뒤집기로도 싹쓸이가 아님
for (const pass of [false, true]) { s = blank({ p: [{ hand: pass ? [] : [0], bomb: 2, cap: [] }, { hand: [9, 12], cap: [6, 7] }], floor: pass ? [5] : [1, 5], deck: [30, 4] }); A(E.act(s, 0, pass ? { t: 'pass' } : { t: 'play', card: 0 })); A.equal(s.floor.length, 0); A.deepEqual(said(s), []); A.equal(s.p[1].cap.length, 2); }
// 싹쓸이. 마지막 장으로 바닥이 비는 것은 싹쓸이가 아님
for (const [extra, n] of [[[20], 5], [[], 4]]) {
  s = blank({ p: [{ hand: [2, ...extra] }, { hand: [9], cap: [6] }], floor: [3, 15], deck: [14] });
  A(E.act(s, 0, { t: 'play', card: 2 })); A.deepEqual(said(s), n === 5 ? ['싹쓸이'] : []); A.equal(s.p[0].cap.length, n); A(!s.ev.some(e => e.e === 'dry'));
}
// 폭탄: 네 장 먹고 피 한 장, 두 번 뒤집기만 가능
s = blank({ p: [{ hand: [0, 1, 2, 20] }, { hand: [9, 10], cap: [6] }], floor: [3, 30], deck: [45, 15, 16] });
A(!E.act(s, 0, { t: 'play', card: 0, how: 'shake' })); A(E.act(s, 0, { t: 'play', card: 0, how: 'bomb' }));
A.equal(s.p[0].cap.length, 5); A.equal(s.p[0].bomb, 2); A.equal(s.p[0].shake, 1);
s.turn = 0; A(E.act(s, 0, { t: 'pass' })); A.equal(s.p[0].bomb, 1); A.equal(s.p[0].hand.length, 1);
// 흔들기
s = blank({ p: [{ hand: [0, 1, 2, 20] }, { hand: [9] }], floor: [30], deck: [15] });
A(E.act(s, 0, { t: 'play', card: 0, how: 'shake' })); A.equal(s.p[0].shake, 1);
// 차례가 아니거나 없는 패는 거부
A(!E.act(s, 0, { t: 'play', card: 1 })); A(!E.act(s, 1, { t: 'play', card: 1 })); A(!E.act(s, 1, null));
// 정산: 삼광 3 + 고도리 5 = 8, 3고 +3 x2, 흔들기 x2, 광박 x2, 고박 x2, 나가리 x2
s = blank({ carry: 2, p: [{ cap: [0, 8, 28, 4, 12, 29], go: 3, shake: 1 }, { go: 1, cap: [2] }] });
A.equal(E.settle(s, 0).points, 11 * 32);
// 피박: 7장 이하
const pi10 = [2, 3, 6, 7, 10, 11, 14, 15, 18, 19];
s = blank({ p: [{ cap: pi10 }, { cap: [22, 23, 26, 27, 41, 42] }] }); A.equal(E.settle(s, 0).points, 2, '7장은 피박');
s.p[1].cap.push(43); A.equal(E.settle(s, 0).points, 1, '8장은 면함');

// 먹어야 할 패를 꼭 먹는지: 모든 패를 내거나 뒤집어 본다. 번호가 0인 1월 광을 없는 것으로 읽어 바닥에 남긴 적이 있다
for (let c = 0; c < 48; c++) for (let x = 0; x < 48; x++) if (c !== x && E.mon(c) === E.mon(x)) {
  const o = [0, 1].map(k => (E.mon(c) + k) % 12 * 4 + 3), q = [0, 1].map(k => (E.mon(c) + 3 + k) % 12 * 4 + 3); // 다른 월의 패
  s = blank({ p: [{ hand: [c, o[0]] }, { hand: [o[1]] }], floor: [x, q[0]], deck: [q[1]] });
  A(E.act(s, 0, { t: 'play', card: c })); A.deepEqual(s.p[0].cap.slice().sort(), [c, x].sort(), `${c}를 내서 ${x}를 먹음`);
  s = blank({ p: [{ hand: [q[1], o[0]] }, { hand: [o[1]] }], floor: [x, q[0]], deck: [c] });
  A(E.act(s, 0, { t: 'play', card: q[1] })); A.deepEqual(s.p[0].cap.slice().sort(), [c, x].sort(), `${c}를 뒤집어 ${x}를 먹음`);
  for (let y = 0; y < 48; y++) if (y !== c && y !== x && E.mon(y) === E.mon(c)) { // 두 장 중 고른 것을 먹고 다른 하나는 남는다
    s = blank({ p: [{ hand: [c, o[0]] }, { hand: [o[1]] }], floor: [x, y, q[0]], deck: [q[1]] });
    A(E.act(s, 0, { t: 'play', card: c })); if (s.phase === 'pick') A(E.act(s, 0, { t: 'pick', card: x }));
    A.equal(s.p[0].cap.length, 2); A(s.p[0].cap.includes(c)); A.equal(s.floor.filter(k => E.mon(k) === E.mon(c)).length, 1); if (s.p[0].cap.includes(y)) A.equal(E.CARD[x].k, E.CARD[y].k);
  }
}

// 셋이 칠 때: 고박은 다른 사람 몫까지, 피박과 광박은 사람마다, 쪽은 모두에게서 한 장씩
s = blank({ rule: { stake: 9000, per: 100, n: 3 }, money: [9000, 9000, 9000], p: [{ cap: [0, 8, 28] }, { cap: [2] }, { cap: [40] }] });
let z = E.settle(s, 0); A.deepEqual(z.each.map(e => [e.p, e.points]), [[1, 6], [2, 3]]); A.equal(z.points, 9);
s.p[1].go = s.p[2].go = 1; s.goer = [2, 1, 0]; z = E.settle(s, 0); A.deepEqual(z.each.map(e => [e.p, e.points, !!e.gobak]), [[1, 9, true], [2, 0, false]]);
s = blank({ p: [{ cap: pi10 }, { cap: [22, 23, 26, 27, 41] }, { cap: [30, 31, 34, 35, 42, 43] }] }); A.deepEqual(E.settle(s, 0).each.map(e => e.points), [1, 1], '피 6장부터 면함');
s.p[1].cap = [22, 23, 26, 27]; A.deepEqual(E.settle(s, 0).each.map(e => e.points), [2, 1], '5장까지 피박');
s = blank({ turn: 2, p: [{ hand: [9, 10], cap: [6, 47] }, { hand: [13], cap: [7] }, { hand: [2, 20] }], floor: [30], deck: [14, 3] });
A(E.act(s, 2, { t: 'play', card: 2 })); A.deepEqual(s.p[2].cap.sort(), [2, 3, 6, 7]); A.equal(s.turn, 0);

// 봇끼리 많은 판: 48장이 항상 보존되고, 누구도 못 볼 것을 보지 않으며, 판이 끝난다
const sum = a => a.reduce((x, y) => x + y, 0);
// 두 사람이 함께 총통이면 한 장도 치지 않고 나가리다(넷이 칠 때는 쉴 사람을 정한 뒤)
const twin = s => !s.ev.some(e => e.e === 'play') && s.p.filter(P => P.hand.some(c => P.hand.filter(x => E.mon(x) === E.mon(c)).length === 4)).length > 1;
for (const [n, debt] of [[2], [3], [4], [2, true], [3, true], [4, true]]) {
  const seen = {}, rule = { stake: 10000, per: 100, n, debt }; let st = null, draws = 0, overs = 0, gobak = 0, minus = 0; const N = debt ? 1000 : 3000;
  for (let g = 0; g < N; g++) {
    const was = st; st = E.deal(st, rule); A.equal(st.p.length, n);
    if (st.phase !== 'end') { A.deepEqual(st.money, was && !was.over ? was.money : Array(n).fill(10000)); A(st.p.every(P => P.hand.length === E.SEATS[n].hand) && st.floor.length === E.SEATS[n].floor); }
    if (was && was.over) A(st.carry === 1 || st.res);
    for (let k = 0; st.phase !== 'end'; k++) {
      A(k < 200);
      const p = st.turn, v = E.view(st, p), a = E.bot(v);
      A(v.p.every((P, i) => i === p || typeof P.hand === 'number')); A.equal(typeof v.deck, 'number');
      // 봇의 수에 무작위를 섞어 드문 상황도 지나가게 한다
      if (a.t === 'play' && Math.random() < .5) { a.card = v.p[p].hand[Math.random() * v.p[p].hand.length | 0]; a.how = Math.random() < .5 ? E.special(v.p[p].hand, v.floor, a.card) : null; }
      if (a.t === 'stop' && Math.random() < .5) a.t = 'go';
      if (a.t === 'kuk' && Math.random() < .5) a.pi = !a.pi;
      if (st.phase === 'sell') { A.deepEqual(v.floor, []); if (Math.random() < .3) a.t = a.t === 'stay' ? 'die' : 'stay'; }
      const mover = Math.random() * n | 0; if (Math.random() < .05 && mover !== p) E.act(st, mover, { t: 'kuk', pi: true });
      const from = st.ev.length, before = st.floor.slice();
      A(E.act(st, p, a), JSON.stringify(a));
      if (st.phase !== 'pick') { // 낸 패와 뒤집은 패: 같은 월이 바닥에 있었으면 뻑이 아닌 한 먹어야 한다
        const ev = st.ev.slice(from), burst = ev.some(e => e.t === '뻑');
        for (const e of ev) if (e.e === 'play' || e.e === 'flip') { const had = before.some(x => x !== e.card && E.mon(x) === E.mon(e.card)); if (had && !burst) A(!st.floor.includes(e.card), `${n}명: ${e.card}가 바닥에 남음`); }
      }
      // 먹은 패는 월마다 짝수 장이다
      for (let m = 1; m <= 12; m++) A.equal(st.p.flatMap(P => P.cap).filter(c => E.mon(c) === m).length % 2, 0, m + '월이 짝이 안 맞음');
      const all = [...st.p.flatMap(P => [...P.hand, ...P.cap]), ...st.floor, ...st.deck];
      A.equal(all.length, 48); A.equal(new Set(all).size, 48);
      for (let m = 1; m <= 12; m++) A(st.floor.filter(c => E.mon(c) === m).length < 4);
    }
    A.equal(sum(st.money), n * 10000); A(debt || st.money.every(x => x >= 0)); A.equal(st.over, !debt && st.money.includes(0)); if (st.money.some(x => x < 0)) minus++; if (st.over) overs++;
    if (st.res.w >= 0) {
      A.equal(st.res.each.length, Math.min(n - 1, 2)); A.equal(st.res.points, sum(st.res.each.map(e => e.points))); if (st.res.each.some(e => e.gobak)) gobak++;
      for (const e of st.res.each) A(e.owed === e.points * 100 && (debt || st.money[e.p] ? e.pay === e.owed : e.pay <= e.owed));
    }
    for (const e of st.ev) { const t = e.t || e.e; seen[t] = (seen[t] || 0) + 1; }
    if (st.res.w < 0) draws++; else A(st.res.points > 0);
    // 마지막까지 간 나가리는 더미와 손패가 모두 비어야 한다
    if (st.res.w < 0 && !st.ev.some(e => e.t === '총통')) A(st.p.every(P => !P.hand.length && !P.bomb) && !st.deck.length || twin(st));
  }
  for (const t of [...(n > 3 ? ['stay', 'rest'] : []), '쪽', '뻑', '자뻑', '따닥', '싹쓸이', '흔들기', 'bomb', '총통', 'go', 'stop', 'kuk']) A(debt || seen[t], n + '명: ' + t + ' 상황이 한 번도 안 나옴');
  A(debt ? minus > 0 && !overs : overs > 0 && !minus); if (n === 3) A(gobak > 0); console.log(n + '명' + (debt ? ' 마이너스' : '') + ' 규칙 통과. ' + N + '판, 나가리 ' + draws + ', 판돈 소진 ' + overs + ', 대신 낸 고박 ' + gobak, JSON.stringify(seen));
}
{ // 처음부터 다시: 둘 다 동의해야 하고, 묻는 동안에는 칠 수 없고, 돈과 배수가 처음으로 돌아간다
  let s; do s = E.deal(null); while (s.phase === 'end'); s.money = [3000, 17000]; s.carry = 4; const t = s.turn, mv = { t: 'play', card: s.p[t].hand[0] };
  A(E.act(s, 0, { t: 'reset' }) && !E.act(s, 0, { t: 'reset' }) && !E.act(s, t, mv) && s.reset === 0);
  A(E.act(s, 1, { t: 'noreset' }) && s.reset === null && !E.act(s, 1, { t: 'noreset' })); A(s.money[0] === 3000 && !s.ready[0]);
  A(E.act(s, 1, { t: 'reset' }) && E.act(s, 0, { t: 'reset' }) && s.ready[0] && s.ready[1]);
  const n = E.deal(s); A([0, 1].includes(n.turn) && n.reset === null && n.game === s.game + 1 && n.v > s.v); if (n.phase !== 'end') A.deepEqual([n.money, n.carry], [[10000, 10000], 1]);
}
{ // 판돈을 새로 정해 시작하고, 이상한 값은 거절한다. 돈이 떨어져 끝난 판에서도 된다
  let s; do s = E.deal(null); while (s.phase === 'end'); s.over = true;
  for (const r of [{ stake: 0, per: 1 }, { stake: 100, per: 101 }, { stake: 1.5, per: 1 }, { stake: '9', per: 1 }, { stake: 2e8, per: 1 }, {}]) A(!E.act(s, 0, { t: 'reset', rule: r }) && s.reset === null);
  A(E.act(s, 0, { t: 'reset', rule: { stake: 777, per: 7, n: 3 } }) && s.rule.stake === 10000 && E.act(s, 1, { t: 'reset', rule: { stake: 5, per: 5 } }));
  let d; do d = E.deal(s); while (d.phase === 'end'); A.deepEqual([d.money, d.rule.per, d.p.length, d.over], [[777, 777], 7, 2, false]);
}
{ // 룰만 바꾸기: 모두 동의하면 치던 판은 그대로 두고 다음 판부터 바뀌며 돈과 배수는 이어진다
  let s; do s = E.deal(null); while (s.phase === 'end'); s.money = [3000, 17000]; s.carry = 2; const R = { stake: 5, per: 5, debt: false, say: true, on: { mission: false, junk: true } }, hand = s.p[0].hand.slice(), t = s.turn;
  A(!E.act(s, 0, { t: 'reset', soft: true }) && E.act(s, 0, { t: 'reset', soft: true, rule: R }) && E.act(s, 1, { t: 'noreset' }) && !s.next, '거절하면 그대로');
  A(E.act(s, 0, { t: 'reset', soft: true, rule: R }) && !E.act(s, t, { t: 'play', card: s.p[t].hand[0] }) && E.act(s, 1, { t: 'reset' }));
  A.deepEqual([s.reset, s.rule.say, s.ready, s.p[0].hand, s.nextAt], [null, undefined, [false, false], hand, s.v]); A.deepEqual(s.next, { stake: 10000, per: 5, debt: false, say: true, on: { mission: false } });
  while (s.phase !== 'end') A(E.act(s, s.turn, E.bot(E.view(s, s.turn)))); if (!s.over) { const m = s.money.slice(), c = s.carry, d = E.deal(s); A(d.rule.say && !d.next && d.rule.per === 5); if (d.phase !== 'end') A.deepEqual([d.money, d.carry], [m, c]); }
  let q; do q = E.deal(null, { stake: 100, per: 10, debt: true }); while (q.phase === 'end'); q.money = [-50, 250]; for (const p of [0, 1]) A(E.act(q, p, { t: 'reset', soft: true, rule: { stake: 100, per: 10, debt: false } })); A(q.next.debt, '빚이 있으면 끝내기로 못 바꿈');
  for (const p of [0, 1]) E.act(q, p, { t: 'reset' }); A(q.next === null && q.over, '판돈까지 새로 시작하면 정해 둔 룰은 버린다'); let o; do o = E.deal(null); while (o.phase === 'end'); o.over = true; A(!E.act(o, 0, { t: 'reset', soft: true, rule: R }), '파산한 자리에서는 안 됨');
}
for (const n of [2, 3]) { // 파산한 자리에서 마이너스로 이어 치기: 못 낸 돈까지 정산하고 배수와 돈을 이어 간다
  let s; const rule = { stake: 100, per: 100, n }; do { s = E.deal(null, rule); while (s.phase !== 'end') E.act(s, s.turn, E.bot(E.view(s, s.turn))); } while (!s.over || s.res.owed === s.res.pay);
  const due = Array(n).fill(100); for (const e of s.res.each) { due[e.p] -= e.owed; due[s.res.w] += e.owed; }
  for (let i = 0; i < n; i++) A(E.act(s, i, { t: 'reset', debt: !i })); A.deepEqual(s.money, due); A(s.money.some(x => x < 0) && !s.over && s.ready.every(Boolean));
  const d = E.deal(s); A(d.rule.debt && d.rule.stake === 100); if (d.phase !== 'end') A.deepEqual(d.money, due);
  let q; do q = E.deal(null, rule); while (q.phase === 'end'); A(!E.act(q, 0, { t: 'reset', debt: true }), '파산 전에는 안 됨');
}
{ // 넷이 칠 때 두 사람이 함께 총통
  let s = E.deal(null, { stake: 1000, per: 100, n: 4 }); const i = k => (s.lead + k) % 4, all = [...Array(48).keys()].sort((a, b) => E.mon(a) - E.mon(b));
  s.p[i(0)].hand = [...all.slice(0, 4), 20, 24, 28]; s.p[i(2)].hand = [...all.slice(4, 8), 21, 25, 29];
  A(E.act(s, i(1), { t: 'die' })); A.deepEqual([s.phase, s.res.w, twin(s)], ['end', -1, true]);
}
{ // 넷이 칠 때: 선은 꼭 치고, 앞의 둘이 치면 마지막 사람이 광을 팔고, 먼저 죽으면 광값이 없다
  const mk = () => { const s = E.deal(null, { stake: 1000, per: 100, n: 4 }), i = k => (s.lead + k) % 4; return [s, i]; };
  let [s, i] = mk(); A.equal(s.phase, 'sell'); A.equal(s.turn, i(1)); A(!E.act(s, i(0), { t: 'die' }) && !E.act(s, i(2), { t: 'stay' }) && !E.act(s, i(1), { t: 'play', card: s.p[i(1)].hand[0] }));
  const hand = s.p[i(3)].hand.slice(), worth = hand.filter(c => E.CARD[c].k === '광' || E.CARD[c].n === 2).length;
  A(E.act(s, i(1), { t: 'stay' }) && E.act(s, i(2), { t: 'stay' })); A.equal(s.out, i(3)); A.equal(s.deck.length, 21); A(hand.every(c => s.deck.includes(c)));
  if (s.phase === 'play') { A.deepEqual([0, 1, 2, 3].map(k => s.money[i(k)]), [1000, 1000 - 100 * worth, 1000 - 100 * worth, 1000 + 200 * worth]); A.equal(s.turn, i(0)); }
  [s, i] = mk(); A(E.act(s, i(1), { t: 'die' })); A.equal(s.out, i(1)); A.equal(s.sale.pay, 0); if (s.phase === 'play') { A.deepEqual(s.money, [1000, 1000, 1000, 1000]); const k = s.turn; while (s.turn === k && s.phase !== 'end') E.act(s, k, E.bot(E.view(s, k))); A(s.phase === 'end' || s.turn === i(2), '쉬는 사람을 건너뜀'); }
}
{ // 셋이면 셋 다 동의해야 한다
  let s; do s = E.deal(null, { stake: 500, per: 1, n: 3 }); while (s.phase === 'end');
  A(E.act(s, 2, { t: 'reset' }) && E.act(s, 0, { t: 'reset' }) && !E.act(s, 0, { t: 'reset' }) && !s.ready[0] && E.act(s, 1, { t: 'reset' }) && s.ready.every(Boolean)); A.equal(E.deal(s).p.length, 3);
}
