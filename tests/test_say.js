// 세이클럽 룰: 보너스 패, 두 장 폭탄, 핵폭탄, 총통 고르기, 미션, 정산. 끝에 프로그램끼리 많은 판을 쳐 패와 돈이 맞는지 본다: node tests/test_say.js [판 수]
const A = require('assert'), E = require('../engine.js'), rule = { ...E.RULE, say: true };
const blank = o => ({ game: 1, turn: 0, lead: 0, phase: 'play', floor: [], deck: [], ppeokBy: {}, carry: 1, rule, money: [10000, 10000], over: false, pend: null, res: null, turns: 9,
  ready: [false, false], ev: [], evBase: 0, v: 1, ...o, p: [0, 1].map(i => ({ hand: [], cap: [], bomb: 0, go: 0, goAt: 0, shake: 0, ppeok: 0, ...(o.p || [])[i] })) });
// 보너스 패를 내면 피 한 장과 새 패를 받고 차례가 이어진다. 상대에게는 받은 패를 알리지 않는다
let s = blank({ rule: { ...rule, on: { plus: true } }, p: [{ hand: [20, 49] }, { hand: [9, 10], cap: [6, 47] }], floor: [30], deck: [14, 3] });
A(!E.act(s, 0, { t: 'play', card: 49, how: 'bomb' })); A(E.act(s, 0, { t: 'play', card: 49 })); A.deepEqual([s.p[0].hand, s.p[0].cap, s.turn, s.phase, s.floor], [[3, 20], [49, 6], 0, 'play', [30]]);
A.equal(E.view(s, 0).ev.at(-1).card, 3); A.equal(E.view(s, 1).ev.at(-1).card, undefined); A.equal(E.tally([49, 48], false).pi, 5);
s = blank({ p: [{ hand: [20, 49] }, { hand: [9, 10], cap: [6, 47] }], floor: [30], deck: [14, 3] }); A(E.act(s, 0, { t: 'play', card: 49 })); A.deepEqual([s.p[0].hand, s.p[0].cap, s.p[1].cap, s.turn], [[3, 20], [49], [6, 47], 0], '세이클럽 룰에서도 상대 피는 걷지 않음');
// 뒤집어서 나오면 갖고 한 장 더 뒤집는다
s = blank({ p: [{ hand: [20, 3] }, { hand: [9, 10], cap: [6] }], floor: [30], deck: [14, 41, 48], rule: { ...rule, on: { plus: true } } }); A(E.act(s, 0, { t: 'play', card: 20 })); A.deepEqual([s.p[0].cap, s.floor.length, s.turn], [[48, 6], 3, 1]);
// 두 장 폭탄: 뒤집기만 하는 차례는 한 번
s = blank({ p: [{ hand: [0, 1, 20] }, { hand: [9, 10], cap: [6] }], floor: [2, 3, 30], deck: [14, 41] }); A(E.act(s, 0, { t: 'play', card: 0, how: 'bomb' })); A.deepEqual([s.p[0].bomb, s.p[0].shake, s.p[0].cap.length], [1, 1, 5]);
A(!E.act(blank({ rule: E.RULE, p: [{ hand: [0, 1, 20] }], floor: [2, 3] }), 0, { t: 'play', card: 0, how: 'bomb' }), '기본 룰에는 없음');
// 핵폭탄: 상대가 방금 버린 패면 두 장, 전부터 있던 패면 한 장. 첫 장이 쌍피면 한 장만
for (const [pi, left, n] of [[[6, 7], true, 2], [[6, 7], false, 1], [[41, 47], true, 1]]) {
  s = blank({ p: [{ hand: [0, 1, 2, 20] }, { hand: [3, 10], cap: pi }], floor: left ? [30] : [3, 30], deck: [45, 16, 14], turn: left ? 1 : 0 });
  if (left) { A(E.act(s, 1, { t: 'play', card: 3 })); A.equal(s.turn, 0); } A(E.act(s, 0, { t: 'play', card: 0, how: 'bomb' })); A.equal(s.p[0].cap.length, 4 + n);
}
// 총통: 이기거나(7점) 이어서 친다. 네 장을 흔들고 나면 남은 석 장으로 폭탄
const four = () => blank({ phase: 'chong', lead: 1, p: [{ hand: [0, 1, 2, 3, 20] }, { hand: [9, 10] }], floor: [30], deck: [14, 15, 41, 45] });
s = four(); A(!E.act(s, 1, { t: 'chong', stop: true }) && !E.act(s, 0, { t: 'play', card: 0 })); A(E.act(s, 0, { t: 'chong', stop: true })); A.deepEqual([s.phase, s.res.points, s.res.w], ['end', 7, 0]);
s = four(); A(E.act(s, 0, { t: 'chong' })); A.deepEqual([s.phase, s.turn], ['play', 1]); s.turn = 0; A(E.act(s, 0, { t: 'play', card: 0, how: 'shake' })); s.turn = 0; A(E.act(s, 0, { t: 'play', card: 1, how: 'bomb' })); A.equal(s.p[0].shake, 2);
// 정산: 미션 배수, 피가 없으면 피박 아님, 한 장도 못 먹으면 안 냄, 나가리는 8배까지
const pi10 = [2, 3, 6, 7, 10, 11, 14, 15, 18, 19], m = { name: '홍단', cards: [1, 5, 9], x: 3 };
s = blank({ p: [{ cap: [...pi10, 1, 5, 9] }, { cap: [22] }], mission: m }); A.equal(E.settle(s, 0).points, 4 * 3 * 2); s.p[1].cap = [21]; A.equal(E.settle(s, 0).points, 12); s.p[1].cap = []; A.equal(E.settle(s, 0).points, 0);
s.p[1].cap = [21, 1]; s.p[0].cap = [...pi10, 5, 9]; A.equal(E.settle(s, 0).points, 1, '뺏기면 미션 실패');
// 많은 판: 패 50장이 늘 하나씩, 더미가 모자라지 않고, 돈의 합이 그대로, 미션은 한 바퀴 뒤에 한 번
const N = +process.argv[2] || 6000, got = {};
// 고/스톱 때 상대의 위협: 보이는 패만으로 따지고, 내가 쥔 패나 이미 먹힌 패는 빼고 센다
{ const see = (foe, hand = [], cap = []) => E.threat(E.view(blank({ p: [{ hand, cap }, { hand: [2, 3], ...foe }] }), 0), 1);
  let t = see({ cap: [4, 12] }); A(t.list.includes('고도리 한 장 남음 (+5점)')); A(!t.one); A(!see({ cap: [4, 12] }, [29]).list.length); A(!see({ cap: [4, 12] }, [], [29]).list.length);
  t = see({ cap: [4, 12, 1, 5, 9] }); A.equal(t.score, 3); A(t.one, '고도리면 8점'); t = see({ cap: [0, 8] }); A(t.list.includes('광 2장, 한 장 더 먹으면 +3점') && t.list.includes('내 광이 없어 광박 위험'));
  A(!see({ cap: [0, 8] }, [], [28]).list.some(x => /광박/.test(x))); t = see({ cap: [2, 3, 6, 7, 10, 11, 14, 15], go: 1, goAt: 9, shake: 1 }, [], [18]); A.equal(t.need, 10); A.deepEqual(t.list, ['1고를 부른 상태', '피 8장 (10장부터 점수)', '흔들기·폭탄 1번 (2배)', '내 피가 1장이라 피박 위험']);
}
// 손패의 초출과 죽은 패
{ const v = E.view(blank({ floor: [4], p: [{ hand: [0, 1, 5, 8, 12, 13, 16, 48], cap: [9, 10] }, { hand: [2], cap: [11, 14, 15, 17, 18] }] }), 0);
  A.deepEqual(v.p[0].hand.map(c => E.fresh(v, c)), ['초출', '초출', '', '죽은', '죽은', '죽은', '', '']); }
// 먹을 패 고르기: 고도리를 채우는 쪽, 상대를 막는 쪽, 쌍피를 추천하고 비슷하면 추천하지 않는다
{ const go = (mine, his, pend, ...x) => E.advise(E.view(blank({ phase: 'pick', pend, p: [{ hand: [], cap: mine, ...x[0] }, { hand: [], cap: his }] }), 0)).map(t => [t.pick, t.list]);
  A.deepEqual(go([4, 12], [], { c: 30, from: [28, 29] })[1], [true, ['고도리 완성 (+5점)']]); // 공산 광과 견줘도
  A.deepEqual(go([4], [], { flip: 15, from: [12, 13] }), [[true, ['고도리 한 장 남음']], [false, ['초단 1/3']]]);
  A.deepEqual(go([4], [29], { flip: 15, from: [12, 13] }), [[false, []], [true, ['초단 1/3']]], '이미 끊긴 고도리는 셈하지 않음');
  A.deepEqual(go([], [1, 5], { c: 10, from: [9, 11] })[0], [true, ['상대 홍단 막음']]);
  A.deepEqual(go([0, 8], [], { c: 31, from: [28, 29] })[0], [true, ['광 3장 (+3점)']]);
  A.deepEqual(go([0], [], { c: 27, from: [24, 26] }).map(x => x[0]), [false, false]); }
// 고도리와 단을 모은 장수: 다른 사람이 한 장이라도 먹으면 끊긴 것
{ const see = (a, b) => E.sets(blank({ p: [{ cap: a }, { cap: b }] }), 0).map(s => [s.name, s.have, s.cut]);
  A.deepEqual(see([4, 12, 1, 21, 33, 37], [13]), [['홍단', 1, false], ['청단', 3, false], ['고도리', 2, false]]); A.deepEqual(see([4, 12, 1], [29, 5]), [['고도리', 2, true]]); A.deepEqual(see([0, 2], []), []); }
// 첫뻑 돈: 첫 차례부터 이어서 싼 것만, 그 자리에서 받는다
const pp = (on, t, ppeok, money = [10000, 10000]) => { const s = blank({ rule: { ...rule, on }, money, floor: [1, 20], deck: [30, 2], p: [{ hand: [0, 40], t, ppeok }, { hand: [9, 13], t }] }); A(E.act(s, 0, { t: 'play', card: 0 })); return s; };
const tips = s => s.ev.filter(e => e.e === 'tip').map(e => [e.t, e.pay]);
A.deepEqual(tips(pp({}, 0, 0)), [['첫뻑', [700, -700]]]); A.deepEqual(pp({}, 0, 0).money, [10700, 9300]); A.deepEqual(tips(pp({}, 1, 1)), [['연뻑', [1400, -1400]]]);
A.deepEqual(tips(pp({}, 1, 0)), []); A.deepEqual(tips(pp({ first: false }, 0, 0)), []); A.deepEqual(tips(pp({}, undefined, 0)), []); A.deepEqual(pp({}, 0, 0, [10000, 300]).money, [10300, 0]);
{ const s = pp({}, 2, 2); A.deepEqual(tips(s), [['삼연뻑', [2100, -2100]]]); A.equal(s.phase, 'end'); A.deepEqual(s.money, [12800, 7200]); A.equal(pp({ three: false }, 2, 2).phase, 'play'); A.equal(pp({ seven: false }, 5, 2).res.points, 10); }
{ // 다른 폰에서 온 룰은 아는 것만 받는다
  const s = E.deal(null, rule); A(E.act(s, 0, { t: 'reset', rule: { stake: 5000, per: 100, say: false, on: { first: true, mission: 'x', nope: true } } })); A(E.act(s, 1, { t: 'reset' })); A.deepEqual(s.rule.on, { first: true }); A(E.has(s.rule, 'first') && !E.has(s.rule, 'mission'));
}
const mix = () => Object.fromEntries(E.OPTS.filter(() => Math.random() < .5).map(o => [o[0], Math.random() < .5])); // 아무렇게나 섞어도 끝까지 쳐지는지
for (const n of [2, 3, 4]) for (const say of [true, false]) for (const on of [{}, { bonus: true, plus: true }, mix(), mix()]) {
  let st = E.deal(null, { stake: 1e6, per: 100, n, debt: true, say, on }); const plusOn = E.has(st.rule, 'bonus');
  for (let g = 0; g < N; g++) {
    for (let k = 0; st.phase !== 'end'; k++) {
      A(k < 200); const p = st.turn; let a = E.bot(E.view(st, p)); if (st.phase === 'chong' && g % 2) a = { t: 'chong' }; if (st.phase === 'gostop' && g % 3) a = { t: 'go' };
      A(E.act(st, p, a), JSON.stringify(a)); A.equal(st.v > 0, true);
      const all = [...st.floor, ...st.deck, ...st.p.flatMap(P => [...P.hand, ...P.cap])]; A.equal(new Set(all).size, plusOn ? 50 : 48); A.equal(all.length, plusOn ? 50 : 48); A(!all.includes(undefined));
    }
    const ms = st.ev.filter(e => e.e === 'mission').length; A(ms <= (E.has(st.rule, 'mission') ? 1 : 0)); got.mission = (got.mission || 0) + ms; A.equal(st.money.reduce((a, b) => a + b), n * 1e6); A(st.carry <= 8 || !E.has(st.rule, 'cap8'));
    for (const x of st.res.mult || []) got[x[0].split(' ')[0]] = (got[x[0].split(' ')[0]] || 0) + 1; for (const e of st.ev) if (e.e === 'bonus' || e.why === '보너스') got[e.e] = (got[e.e] || 0) + 1;
    if (st.res.w < 0 && st.ev.some(e => e.e === 'play')) A(st.deck.every(E.plus), '다 쳤으면 더미에는 맨 밑의 보너스 패만 남을 수 있다'); st = E.deal(st);
  }
}
A(got.미션 && got.bonus && got.steal); console.log('세이클럽 룰 통과', JSON.stringify(got));
