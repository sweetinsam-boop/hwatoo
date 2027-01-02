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
  // 쉬는 사람의 응원: 고른 사람에게 보내고 넷 모두에게 보인다. 치는 사람에게는 단추가 없다
  await R.waitForSelector('#cheers:visible'); for (const p of P) if (p !== R) A(await p.locator('#cheers').isHidden(), '치는 사람에게는 응원 단추가 없음');
  const box = await R.evaluate(() => [...document.querySelectorAll('#cheers button')].map(b => { const r = b.getBoundingClientRect(); return [r.width, r.height, r.bottom <= document.querySelector('#barMe').getBoundingClientRect().top, b.scrollWidth <= b.clientWidth]; })); A.equal(box.length, 10); A(box.every(b => b[0] >= 44 && b[1] >= 44 && b[2] && b[3]), '응원 단추 크기 ' + JSON.stringify(box));
  const T1 = s.lead; await R.click(`#cheers .who >> text="${names[T1]}"`); await R.click('#cheers .do >> text="화이팅"');
  await Promise.all(P.map(p => p.waitForSelector('.cheer >> text=화이팅!', { timeout: 5000 }))); A.match(await P[T1].textContent('.cheer'), new RegExp(names[r] + ' 님이 나에게')); A.match(await at(1).textContent('.cheer'), new RegExp(names[T1] + ' 님에게'));
  for (const [j, q] of P.entries()) await shot(q, '응원-' + names[j]);
  await wait(2300); const fake = (seat, m) => X.evaluate(async ([seat, m]) => { const id = location.hash.slice(1), g = JSON.parse(localStorage['matgo:room:' + id]), up = {}, linked = new Promise(r => { up.ok = r; }), n = await Net(id, [g.pid, ...g.guests.map(x => x.pid)][seat], () => {}, on => on && up.ok()); await linked; await n.send(m); await new Promise(r => setTimeout(r, 400)); n.close(); }, [seat, m]);
  await fake(r, { t: 'c', k: 1, to: -1 }); A.equal(await X.locator('.cheer >> text=짝짝짝').count(), 1, '쉬는 사람의 응원은 보임'); await wait(2000);
  await fake((s.lead + 1) % 4, { t: 'c', k: 1, to: -1 }); A.equal(await X.locator('.cheer').count(), 0, '치는 사람이 보낸 응원은 받지 않음');
  await fake(r, { t: 'c', k: 99, to: 'x' }); await fake(r, { t: 'c', k: 2, to: 'x' }); A.match(await X.textContent('.cheer'), /모두에게/, '엉뚱한 자리는 모두에게로');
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
