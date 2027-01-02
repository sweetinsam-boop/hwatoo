// 폰 크기 창 4개로 치고, 한 사람은 광을 팔고 구경하는지: node tests/test_ui4.js [사진 폴더]
const A = require('assert'), rig = require('./rig.js'), { wait } = rig;
(async () => {
  const { open, shot, errs, url } = await rig({ reducedMotion: 'reduce' });
  const X = await open('방장', url); await X.fill('input', '영한'); await X.click('text=넷이 고스톱'); await shot(X, '넷-첫화면');
  await X.click('text=넷이 칠 방 만들기'); const link = await X.textContent('.link'), names = ['영한', '지은', '민수', '하나'], P = [X];
  for (const n of names.slice(1)) { const p = await open(n, link, { width: 360, height: 640 }); await p.fill('input', n); await p.click('text=들어가서 치기'); P.push(p); await wait(300); }
  for (const p of P) await p.waitForSelector('#start', { state: 'hidden', timeout: 20000 });
  const state = () => X.evaluate(() => JSON.parse(localStorage['matgo:room:' + location.hash.slice(1)]).st), shown = p => p.$$eval('.card:not(.hid)', c => c.length);
  let s = await state(); A.equal(s.phase, 'sell'); const at = k => P[(s.lead + k) % 4];
  await at(1).waitForSelector('text=이번 판 칠까요?'); await shot(at(1), '넷-묻기'); A.equal(await shown(at(1)), 7, '바닥은 아직 안 보임'); await shot(at(3), '넷-마지막');
  await at(1).click('#dlg >> text="치기"'); await at(2).click('#dlg >> text="치기"', { timeout: 15000 });
  const R = at(3), r = (s.lead + 3) % 4; await R.waitForSelector('#dlg[open] .ttl >> text=광 팔기', { timeout: 15000 }); await shot(R, '넷-광팔기'); await R.waitForSelector('#rest.me', { timeout: 15000 });
  let plays = 0, end = false; const limit = Date.now() + 70000;
  while (Date.now() < limit && !end) {
    for (const [i, p] of P.entries()) {
      const d = await p.evaluate(() => { const d = document.querySelector('#dlg'), c = [...document.querySelectorAll('.card[tabindex="0"]')]; if (d.open) return { b: [...d.querySelectorAll('button')].map(x => x.textContent) }; const k = c.find(x => x.classList.contains('can')) || c[0]; if (!k) return { pass: !document.querySelector('#passBtn').hidden }; const r = k.getBoundingClientRect(); return { at: [r.x + r.width / 2, r.y + r.height / 2] }; });
      if (d.b && d.b.some(x => /다음 판|다시 시작|기다리는 중/.test(x))) { end = true; break; }
      if (d.b && d.b.length) await p.locator('#dlg button:not(:disabled)').nth(d.b[0] === '고' ? 1 : 0).click({ timeout: 2000 }).catch(() => {});
      else if (d.at) { A.notEqual(i, r, '쉬는 사람은 치지 않음'); plays++; if (plays === 8) for (const [j, q] of P.entries()) { await shot(q, '넷-' + names[j] + (j === r ? '-구경' : '')); const b = await q.evaluate(() => [...document.querySelectorAll('.card:not(.hid)')].every(c => { const r = c.getBoundingClientRect(); return r.left >= -1 && r.right <= innerWidth + 1 && r.top >= 0 && r.bottom <= innerHeight + 1; })); A(b, '패가 화면 안에 있음'); }
        await p.mouse.move(...d.at); await p.mouse.down(); await wait(30); await p.mouse.up(); }
      else if (d.pass) await p.click('#passBtn');
    }
    await wait(60);
  }
  A(end, '한 판이 끝나야 함, 낸 패 ' + plays); await R.waitForSelector('#dlg[open] >> text=다음 판', { timeout: 15000 }); await wait(1500); await shot(R, '넷-결과-구경'); await shot(X, '넷-결과');
  s = await state(); A.equal(s.money.reduce((a, b) => a + b), 40000); for (const p of P) await p.locator('#dlg button.red:not(:disabled)').first().click({ timeout: 15000 });
  await wait(1500); A.equal((await state()).game, s.game + 1, '넷 다 누르면 다음 판'); A.deepEqual(errs, []); console.log('넷 통과. 낸 패', plays); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
