// 멈추거나 사라지지 않는지: 메뉴, 두 창, 늦게 온 판, 표시 오류, 죽은 소켓, 결과에서 판 보기, 돌아가기: node tests/test_solid.js [사진 폴더]
const A = require('assert'), rig = require('./rig.js'), { wait } = rig;
(async () => {
  const { open, shot, errs, url, freeze } = await rig({ reducedMotion: 'reduce' });
  const sit = async () => { const X = await open('방장', url); await X.fill('input', '영한'); await X.click('text=둘이 칠 방 만들기'); const link = await X.textContent('.link'), Y = await open('손님', link); await Y.fill('input', '지은'); await Y.click('text=들어가서 치기'); for (const p of [X, Y]) await p.waitForSelector('#start', { state: 'hidden' }); return [X, Y, link]; };
  const st = X => X.evaluate(() => JSON.parse(localStorage['matgo:room:' + location.hash.slice(1)]).st);
  const set = async (X, f) => { await X.evaluate(f => { const k = 'matgo:room:' + location.hash.slice(1), r = JSON.parse(localStorage[k]); new Function('s', f)(r.st); r.st.v += 50; r.st.ev = []; r.st.evBase += 500; localStorage[k] = JSON.stringify(r); }, f); await X.reload(); await X.waitForSelector('#start', { state: 'hidden' }); };
  const step = async p => { await p.waitForFunction(() => { const d = document.querySelector('#dlg'); const b = d.open ? d.querySelector('button:not(:disabled):not(.line)') : null; if (b) { b.click(); return false; } const c = document.querySelector('.card[tabindex="0"]'); if (!c) return false; c.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); return true; }, null, { polling: 200, timeout: 20000 }); };
  const quiet = `Object.assign(s, { turn: 0, phase: 'play', floor: [0, 4, 8, 12, 16], deck: [20, 24, 29, 33, 37, 41, 45, 2], pend: null }); s.p.forEach((P, i) => { P.cap = []; P.hand = i ? [36, 40, 44] : [21, 25, 30]; P.go = 0; });`; // 아무 일도 안 생기는 판
  // 메뉴를 보는 동안 상대가 쳐도 메뉴가 닫히지 않고, 닫으면 그 판이 나온다. 움직이는 동안 누른 메뉴도 열린다
  const menus = async () => {
    const [X, Y] = await sit(); await set(X, quiet); await Y.waitForFunction(() => document.querySelectorAll('.card[data-where=hand]:not(.hid)').length === 3);
    await Y.click('#menuBtn'); await Y.fill('#dlg input[type=text]', '지은이'); await step(X); await wait(2500); A.equal((await st(X)).turn, 1); A(await Y.isVisible('#dlg .sw'), '메뉴가 닫힘'); A.equal(await Y.inputValue('#dlg input[type=text]'), '지은이'); await Y.click('#dlg >> text=닫기'); await Y.waitForSelector('#barMe.on', { timeout: 8000 });
    await Y.emulateMedia({ reducedMotion: 'no-preference' }); await step(Y); await Y.click('#menuBtn'); await Y.waitForSelector('#dlg .sw', { timeout: 10000 }); await Y.click('#dlg >> text=닫기');
  };
  // 같은 자리를 두 창에서 열면 나중 창이 잇고 먼저 창은 멈춘다. 새로 고치면 바로 자리로 돌아온다
  const twice = async () => {
    const [X, Y, link] = await sit(); await set(X, quiet); const X2 = await X.context().newPage(); await X2.addInitScript(x => { window.BROKERS = x; }, await X.evaluate(() => window.BROKERS)); await X2.goto(link); await X2.click('text=방 다시 열기'); await X.waitForSelector('text=다른 창에서'); await shot(X, '두-창'); await X2.waitForSelector('#start', { state: 'hidden' }); await step(X2); await Y.waitForSelector('#barMe.on', { timeout: 10000 });
    await X.click('text=여기서 이어서 치기'); await X2.waitForSelector('text=다른 창에서'); await X.waitForSelector('#start', { state: 'hidden' }); await step(Y); await X.waitForSelector('#barMe.on', { timeout: 10000 }); A.equal(await Y.evaluate(() => document.querySelectorAll('.card[data-where=hand]:not(.hid)').length), 2);
  };
  // 늦게 온 옛 판은 버린다. 보여 주다 오류가 나도 판이 이어진다
  const late = async () => {
    const [X, Y] = await sit(); await set(X, quiet); await Y.waitForFunction(() => document.querySelectorAll('.card[data-where=hand]:not(.hid)').length === 3); const old = await X.evaluate(() => { const r = JSON.parse(localStorage['matgo:room:' + location.hash.slice(1)]); return { to: r.guests[0].pid, s: Engine.view(r.st, 1), names: ['영한', '지은'] }; });
    await X.evaluate(() => { const p = Sound.play; Sound.play = (...a) => { if (a[0] === 'flip') { Sound.play = p; throw new Error('시험'); } return p(...a); }; }); await step(X); await Y.waitForSelector('#barMe.on'); await X.waitForSelector('#barOpp.on'); const snap = () => Y.evaluate(() => [...document.querySelectorAll('.card:not(.hid)')].map(c => c.dataset.where + c.dataset.c).join());
    await wait(1500); const was = await snap(); await X.evaluate(async m => { const n = await Net(location.hash.slice(1), 'zzz', () => {}, () => {}); const t = setInterval(() => { if (n.up().length) { clearInterval(t); n.send({ t: 's', ...m }); } }, 50); }, old); for (let i = 0; i < 20; i++) { A.equal(await snap(), was, '옛 판이 보임'); await wait(100); }
    await step(Y); await X.waitForSelector('#barMe.on', { timeout: 10000 });
  };
  // 결과를 접고 판을 본 뒤 다시 편다. 나간 손님은 첫 화면에서 돌아간다
  const peek = async () => {
    const [X, Y] = await sit(); await set(X, `Object.assign(s, { phase: 'end', pend: null, res: { w: -1 }, first: 0, ready: [false, false] });`); for (const p of [X, Y]) await p.click('#dlg >> text=판 보기', { timeout: 15000 }); await X.waitForSelector('#dlg', { state: 'hidden' }); await shot(X, '판-보기'); await X.click('#backBtn'); await X.click('#dlg button:text-matches("^다음 판")'); await wait(1500); A(!(await Y.isVisible('#dlg')), '접어 둔 결과는 그대로'); await Y.click('#backBtn'); await Y.click('#dlg button:text-matches("^다음 판")'); await X.waitForSelector('#dlg', { state: 'hidden', timeout: 15000 }).catch(async e => { throw new Error(await X.textContent('#dlg') + ' / ' + await Y.textContent('#dlg') + JSON.stringify((await st(X)).ready)); });
    await Y.waitForFunction(() => document.querySelector('#backBtn').hidden); for (let i = 0; i < 40 && !(await Y.isVisible('#dlg .sw')); i++) { await Y.click('#menuBtn', { timeout: 300 }).catch(() => {}); await wait(200); } await Y.click('text=게임 나가기'); await Y.click('#dlg >> text="나가기"'); await Y.waitForSelector('text=영한 님 방으로 돌아가기'); await shot(Y, '돌아가기'); await Y.click('text=영한 님 방으로 돌아가기'); await Y.waitForSelector('#start', { state: 'hidden', timeout: 15000 });
  };
  // 알림 없이 죽은 소켓은 알아서 버리고 새로 붙는다. 화면 꺼짐 막기, 중계 서버가 안 될 때의 안내
  const dead = async () => {
    const r = await rig({ reducedMotion: 'reduce' }), X = await r.open('방장', r.url); await X.addInitScript(() => { window.locks = 0; Object.defineProperty(navigator, 'wakeLock', { value: { request: async () => { locks++; return new EventTarget(); } } }); }); await X.reload(); await X.fill('input', '영한'); await X.click('text=둘이 칠 방 만들기'); const Y = await r.open('손님', await X.textContent('.link')); await Y.fill('input', '지은'); await Y.click('text=들어가서 치기'); for (const p of [X, Y]) await p.waitForSelector('#start', { state: 'hidden' });
    A.equal(await X.evaluate(() => locks), 1); await set(X, quiet); await Y.waitForFunction(() => document.querySelectorAll('.card[data-where=hand]:not(.hid)').length === 3); r.freeze(); await step(X); await Y.waitForSelector('#barMe.on', { timeout: 50000 });
    const Z = await r.open('먹통', r.url); await Z.evaluate(() => { BROKERS.splice(0, 9, 'ws://localhost:1/'); }); await Z.fill('input', '나'); await Z.click('text=둘이 칠 방 만들기'); await Z.waitForSelector('text=중계 서버에 연결하지 못하고', { timeout: 20000 }); A.deepEqual(r.errs, []);
  };
  const only = process.argv[3], all = { menus, twice, late, peek, dead }, out = await Promise.allSettled(Object.values(all).map(f => !only || f.name === only ? f() : 0)); out.forEach((r, i) => console.log(Object.keys(all)[i], r.reason ? r.reason.stack.slice(0, 700) : '됨'));
  A(out.every(r => !r.reason)); A.deepEqual(errs, []); console.log('튼튼함 통과'); process.exit(0);
})().catch(e => { console.error(e.message); process.exit(1); });
