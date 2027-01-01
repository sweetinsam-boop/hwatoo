// 빈자리를 프로그램이 치는지: node tests/test_bot.js [사진 폴더]
const A = require('assert'), rig = require('./rig.js'), { wait } = rig;
(async () => {
  const { open, shot, errs, url } = await rig({ reducedMotion: 'reduce' });
  const X = await open('방장', url); await X.fill('input', '영한'); await X.click('text=셋이 고스톱'); await X.click('text=셋이 칠 방 만들기'); const link = await X.textContent('.link');
  const join = async who => { const p = await open(who, link); await p.fill('input', who); await p.click('text=들어가서 치기'); return p; };
  let Y = await join('지은'); await X.waitForSelector('text=1명 더 오면'); await shot(X, '빈자리-기다림'); await X.click('text=빈자리는 프로그램이 치기');
  for (const p of [X, Y]) await p.waitForSelector('#start', { state: 'hidden', timeout: 15000 });
  const state = () => X.evaluate(() => JSON.parse(localStorage['matgo:room:' + location.hash.slice(1)]).st), names = p => p.$$eval('#barOpp .nm, #barOpp2 .nm', x => x.map(y => y.textContent));
  A.deepEqual(await names(X), ['지은', '컴퓨터']);
  // 사람 차례면 대신 눌러 준다
  const press = p => p.evaluate(() => { const d = document.querySelector('#dlg'); if (d.open) { const b = d.querySelector('button.red:not(:disabled)') || d.querySelector('button:not(:disabled):not(.line)'); return b && b.click(); }
    const c = document.querySelector('.card.can[tabindex="0"]') || document.querySelector('.card[tabindex="0"]'), pb = document.querySelector('#passBtn'); if (c) c.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); else if (!pb.hidden) pb.click(); });
  const until = async (ps, ok, why, ms = 45000) => { const end = Date.now() + ms; while (!await ok()) { A(Date.now() < end, why); for (const p of ps) await press(p); await wait(100); } };
  const moves = async seat => { const s = await state(); return s.game * 1000 + s.ev.filter(e => e.p === seat && (e.e === 'play' || e.e === 'pass')).length; };
  let m = await moves(2); await until([X, Y], async () => await moves(2) >= m + 2, '컴퓨터가 쳐야 함'); await shot(X, '빈자리-치는중');
  // 늦게 온 사람은 프로그램 자리에 앉는다
  const Z = await join('민수'); await Z.waitForSelector('#start', { state: 'hidden', timeout: 15000 }); await X.waitForFunction(() => document.querySelector('#barOpp2 .nm').textContent === '민수');
  // 나간 사람 대신 치고, 돌아오면 다시 직접 친다
  const ctx = Y.context(); await Y.close(); const sub = X.locator('text=프로그램이 대신 치기'); await sub.waitFor({ timeout: 30000 }); await shot(X, '나간-사람'); await sub.click();
  await X.waitForFunction(() => document.querySelector('#barOpp .nm').textContent === '지은 (자동)');
  m = await moves(1); await until([X, Z], async () => await moves(1) >= m + 1, '지은 대신 쳐야 함'); await until([X, Z], async () => (await names(Z)).includes('지은 (자동)'), '민수에게도 보임');
  Y = await ctx.newPage(); await Y.addInitScript(x => { window.BROKERS = x; }, await X.evaluate(() => window.BROKERS)); await Y.goto(link); await Y.click('text=들어가서 치기'); await Y.waitForSelector('#start', { state: 'hidden', timeout: 15000 });
  await X.waitForFunction(() => document.querySelector('#barOpp .nm').textContent === '지은', null, { timeout: 15000 });
  A.deepEqual(errs, []); console.log('빈자리 통과'); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
