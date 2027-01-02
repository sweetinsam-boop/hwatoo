// 새 버전이 배포되면 새로 고치지 않아도 판과 판 사이에 저절로 바뀌고 치던 판이 이어지는지: node tests/test_update.js [사진 폴더]
const A = require('assert'), rig = require('./rig.js'), { wait } = rig;
(async () => {
  const { open, shot, errs, url } = await rig({ reducedMotion: 'reduce' });
  const X = await open('방장', url); await X.fill('input', '영한'); await X.click('text=둘이 칠 방 만들기'); const link = await X.textContent('.link');
  const Y = await open('손님', link); await Y.fill('input', '지은'); await Y.click('text=들어가서 치기'); const P = [X, Y]; for (const p of P) await p.waitForSelector('#start', { state: 'hidden' });
  const st = () => X.evaluate(() => JSON.parse(localStorage['matgo:room:' + location.hash.slice(1)]).st), ver = p => p.evaluate(() => +/v=(\d+)/.exec(document.querySelector('script[src^="app.js"]').src)[1]), now = await ver(X);
  for (const p of P) { await p.click('#voiceBtn'); await p.evaluate(() => { window.old = true; }); }
  for (const p of P) await p.waitForSelector('#barOpp .tags >> text="음성"', { timeout: 20000 });
  // 한 장 친 뒤에 새 버전이 나온다
  await X.waitForFunction(() => document.querySelector('.card[tabindex="0"]') || true); let s = await st(); const first = P[s.turn];
  for (let i = 0; i < 40 && (await st()).v === s.v; i++) { await first.evaluate(() => { const b = document.querySelector('#dlg[open] button') || document.querySelector('.card[tabindex="0"]'); if (b) b.tagName === 'BUTTON' && b.closest('#dlg') ? b.click() : b.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); }); await wait(300); }
  A((await st()).v > s.v, '한 장 침');
  rig.html = t => t.replaceAll('?v=' + now, '?v=' + (now + 1)); for (const p of P) await p.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await wait(2500); for (const p of P) A(await p.evaluate(() => window.old), '판 중간에는 바꾸지 않음');
  // 판을 끝낸 상태로 만들고 둘 다 "다음 판"을 누른다
  for (let calm = 0; calm < 3; await wait(500)) if (await X.isVisible('#dlg[open]')) { calm = 0; await X.evaluate(() => document.querySelector('#dlg[open] button')?.click()); } else calm++; // 나눠 준 패에 따라 고르는 창이 떠 있을 수 있다
  const game = (await st()).game; await X.evaluate(() => { const k = 'matgo:room:' + location.hash.slice(1), e = Engine.act; Engine.act = (st, p, a) => { Engine.act = e; Object.assign(st, { phase: 'end', pend: null, res: { w: -1 }, first: 0, v: st.v + 1, ready: [false, false] }); return true; }; });
  await X.click('#menuBtn'); await X.click('text=판돈까지 새로 시작'); await X.click('#dlg .btn.red'); // 아무 행동이나 보내 끝난 판을 띄운다
  for (const p of P) await p.waitForSelector('#dlg button:text-matches("^다음 판")', { timeout: 15000 }); await Y.click('#dlg button:text-matches("^다음 판")'); await Y.waitForFunction(() => !window.old && document.querySelector('#start').hidden, null, { timeout: 20000 });
  await X.click('#dlg button:text-matches("^다음 판")'); await X.waitForFunction(() => !window.old && document.querySelector('#start').hidden, null, { timeout: 20000 });
  for (const p of P) { A.equal(await ver(p), now + 1); await p.waitForFunction(() => document.querySelector('#hint') && !document.querySelector('#dlg[open]'), null, { timeout: 15000 }); await p.waitForSelector('#barOpp .tags >> text="음성"', { timeout: 20000 }); A(!(await p.evaluate(() => location.search))); A((await p.textContent('#barOpp .nm')).match(p === X ? /지은/ : /영한/)); }
  A.equal((await st()).game, game + 1); await shot(Y, '새-버전'); await Y.evaluate(() => { window.old = 2; document.dispatchEvent(new Event('visibilitychange')); }); await wait(1500); A.equal(await Y.evaluate(() => window.old), 2, '다시 바뀌지 않음');
  A.deepEqual(errs.filter(e => !/\?t=\d+$/.test(e)), []); console.log('새 버전 통과'); process.exit(0);
})().catch(e => { console.error(e.message); process.exit(1); });
