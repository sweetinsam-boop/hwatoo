// 폰 크기 창 3개로 고스톱을 치는지: node tests/test_ui3.js [사진 폴더]
const A = require('assert'), rig = require('./rig.js'), { wait } = rig;
(async () => {
  const { open, shot, errs, kick, url } = await rig({ reducedMotion: 'reduce' }); // 셋이라 오래 걸려 움직임을 줄인다
  const X = await open('방장', url); await X.fill('input', '영한'); await X.click('text=셋이 고스톱'); await shot(X, '셋-첫화면');
  await X.fill('.stakes label:nth-child(1) input', '3000'); await X.fill('.stakes label:nth-child(2) input', '500');
  await X.click('text=셋이 칠 방 만들기'); const link = await X.textContent('.link');
  const join = async (who, size) => { const p = await open(who, link, size); await p.fill('input', who); await p.click('text=들어가서 치기'); return p; };
  const Y = await join('지은', { width: 360, height: 640 }); await X.waitForSelector('text=1명 더 오면'); await Y.waitForSelector('text=1명 더 오면'); A(await X.isVisible('#start'), '둘만 왔을 때는 시작하지 않음');
  const Z = await join('민수', { width: 375, height: 553 }), P = [X, Y, Z], names = ['영한', '지은', '민수'];
  for (const p of P) await p.waitForSelector('#start', { state: 'hidden', timeout: 20000 });
  for (const [i, p] of P.entries()) A.deepEqual(await p.$$eval('#barOpp .nm, #barOpp2 .nm', x => x.map(y => y.textContent)), [names[(i + 1) % 3], names[(i + 2) % 3]], '다음 차례가 위에서부터');
  const W = await join('남'); await W.waitForSelector('text=이미 다 모여서', { timeout: 15000 }); await W.context().close();
  const state = () => X.evaluate(() => JSON.parse(localStorage['matgo:room:' + location.hash.slice(1)]).st);
  const look = p => p.evaluate(() => { const d = document.querySelector('#dlg'); if (d.open) return { d: d.querySelector('h2,p')?.textContent, b: [...d.querySelectorAll('button:not(:disabled)')].map(x => x.textContent) };
    const t = [...document.querySelectorAll('.card[tabindex="0"]')].map(x => { const r = x.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2, x.classList.contains('can')]; }); return { t, pass: !document.querySelector('#passBtn').hidden }; });
  let plays = 0, ends = 0, reset = false; const limit = Date.now() + 80000;
  while (Date.now() < limit && ends < 1) {
    for (const [i, p] of P.entries()) {
      const s = await look(p);
      if (s.b && s.b.length) {
        if (s.b.some(x => x.startsWith('다음 판') || x.includes('다시 시작'))) { ends++; await shot(p, '셋-결과-' + ends); console.log(names[i], s.d); const st = await state(); A.equal(st.money.reduce((a, b) => a + b), 9000); 
          for (const q of P) await q.locator('#dlg button.red:not(:disabled)').first().click({ timeout: 15000 }); await wait(1500); A.equal((await state()).game, st.game + 1, '셋 다 누르면 다음 판'); continue; }
        await p.locator('#dlg button:not(:disabled)', { hasNotText: '나가기' }).first().click({ timeout: 2000 }).catch(() => {});
      } else if (s.t && s.t.length) {
        const c = s.t.find(x => x[2]) || s.t[0]; plays++;
        if (plays === 2 || plays === 9 || plays === 15) for (const [j, q] of P.entries()) await shot(q, `셋-${plays}-${names[j]}`);
        await p.mouse.move(c[0], c[1]); await p.mouse.down(); await wait(30); await p.mouse.up();
        if (plays === 4) kick();
        if (plays === 6) { await Z.reload(); await Z.click('text=들어가서 치기'); await X.reload(); await X.click('text=방 다시 열기'); for (const q of [X, Z]) await q.waitForSelector('#start', { state: 'hidden', timeout: 10000 }); await wait(500); } // 새로 고쳐도 이어진다
      } else if (s.pass) await p.click('#passBtn');
    }
    if (plays >= 8 && !reset) { // 다시 시작은 셋 다 동의해야 한다
      const g = (await state()).game; for (let k = 0; k < 40 && !(await Y.$('#dlg[open] input')); k++) { await Y.click('#menuBtn', { timeout: 400 }).catch(() => {}); await wait(200); }
      if (await Y.$('#dlg[open] input')) {
        reset = true; await Y.click('#dlg >> text=판돈까지 새로 시작'); await Y.click('#dlg >> text="새로 시작"'); await X.click('text=좋아요', { timeout: 15000 }); await X.waitForSelector('text=민수 님에게'); A.equal((await state()).game, g);
        await shot(Z, '셋-다시시작'); await Z.click('text=좋아요'); await wait(1500); A.equal((await state()).game, g + 1);
      }
    }
    await wait(60);
  }
  A(reset); A(ends, '한 판이 끝나야 함, 낸 패 ' + plays); A.deepEqual(errs, []);
  const inside = await Promise.all(P.map(p => p.evaluate(() => { const b = document.querySelector('#board').getBoundingClientRect(); return [...document.querySelectorAll('.card:not(.hid)')].every(c => { const r = c.getBoundingClientRect(); return r.left >= -1 && r.right <= innerWidth + 1 && r.top >= b.top - 1 && r.bottom <= b.bottom + 1; }); }))); A.deepEqual(inside, [true, true, true], '패가 화면 밖으로 나가지 않음');
  console.log('셋 통과. 낸 패', plays, '끝난 판', ends); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
