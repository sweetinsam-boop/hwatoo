// 파산했을 때 마이너스로 이어 치기를 묻고 고르는지: node tests/test_debt.js [사진 폴더]
const A = require('assert'), rig = require('./rig.js'), E = require('../engine.js'), { wait } = rig;
(async () => {
  const { open, shot, errs, url } = await rig({ reducedMotion: 'reduce' });
  const X = await open('방장', url); await X.fill('input', '영한'); await X.click('text=마이너스로 계속'); await shot(X, '빚-첫화면');
  await X.click('text=둘이 칠 방 만들기'); const link = await X.textContent('.link'), Y = await open('손님', link); await Y.fill('input', '지은'); await Y.click('text=들어가서 치기');
  for (const p of [X, Y]) await p.waitForSelector('#start', { state: 'hidden', timeout: 15000 });
  const key = 'matgo:room:' + link.split('#')[1], st = () => X.evaluate(k => JSON.parse(localStorage[k]).st, key); A.equal((await st()).rule.debt, true);
  // 끝내기로 정한 방에서 파산한 판을 만들어 넣는다. 지난 움직임(ev)은 비워 다시 보여 주지 않는다
  let s; do { s = E.deal(null, { stake: 1000, per: 1000, n: 2 }); while (s.phase !== 'end') E.act(s, s.turn, E.bot(E.view(s, s.turn))); } while (!s.over || s.res.owed === s.res.pay);
  s.v = 5000; s.ev = []; s.evBase = 5000; await X.evaluate(([k, s]) => { const r = JSON.parse(localStorage[k]); r.st = s; localStorage[k] = JSON.stringify(r); }, [key, s]);
  await X.reload(); await X.click('text=방 다시 열기'); for (const p of [X, Y]) await p.waitForSelector('text=마이너스로 이어서 치기', { timeout: 20000 }); await shot(Y, '빚-파산');
  await Y.click('text=마이너스로 이어서 치기'); await X.waitForSelector('text=마이너스로 계속할까요?'); await shot(X, '빚-묻기'); await X.click('text=아니요');
  await Y.waitForSelector('text=마이너스로 이어서 치기', { timeout: 15000 }); A.equal((await st()).over, true, '거절하면 끝난 채로');
  await X.click('text=마이너스로 이어서 치기'); await Y.click('text=좋아요', { timeout: 15000 }); await wait(2500);
  const t = await st(), w = s.res.w; A.equal(t.game, s.game + 1); A(t.rule.debt); if (t.phase !== 'end') A.deepEqual(t.money, [0, 1].map(i => 1000 + (i === w ? 1 : -1) * s.res.owed));
  for (const p of [X, Y]) A((await p.$$eval('.bar .sc small', x => x.map(y => y.textContent))).some(x => x.startsWith('-')), '마이너스가 보임'); await shot(X, '빚-이어치기');
  A.deepEqual(errs, []); console.log('마이너스 통과'); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
