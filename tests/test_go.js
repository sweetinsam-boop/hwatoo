// 1고를 부른 뒤 점수가 더 나서 다시 묻는 자리에서 고와 스톱이 듣는지(방장과 손님, 국진이 열끗으로 있을 때도): node tests/test_go.js [사진 폴더]
const A = require('assert'), rig = require('./rig.js');
(async () => {
  const { open, shot, errs, url } = await rig({ reducedMotion: 'reduce' });
  const run = async (who, key, kuk, trouble) => {
    const X = await open('방장', url); await X.fill('input', '영한'); await X.click('text=둘이 칠 방 만들기'); const link = await X.textContent('.link');
    const Y = await open('손님', link); await Y.fill('input', '지은'); await Y.click('text=들어가서 치기'); await Y.waitForSelector('#start', { state: 'hidden' });
    await X.evaluate(([who, kuk]) => {
      const k = 'matgo:room:' + location.hash.slice(1), r = JSON.parse(localStorage[k]), P = h => ({ hand: h, cap: [], bomb: 0, go: 0, goAt: 0, shake: 0, ppeok: 0 }), s = r.st;
      Object.assign(s, { floor: [30, 42], turn: who, phase: 'gostop', pend: null, res: null, over: false, v: 5000, ev: [], evBase: 5000, goer: [who] });
      s.p = [P([9, 10, 12]), P([13, 14, 24])]; s.p[who].cap = [1, 5, 9, 21, 37, 33, 25, 46, 0, ...(kuk ? [32, 2, 3, 6, 7, 10, 11] : [])]; s.p[who].go = 1; s.p[who].goAt = 7; s.p[who].kukAsked = true; s.p[1 - who].cap = [22, 23];
      const used = [...s.floor, ...s.p.flatMap(p => [...p.hand, ...p.cap])]; s.deck = [...Array(48).keys()].filter(c => !used.includes(c)); localStorage[k] = JSON.stringify(r);
    }, [who, kuk]);
    await X.reload(); const p = [X, Y][who], btn = `#dlg button:text-is("${key}")`; await p.waitForSelector(btn, { timeout: 15000 }); await shot(p, `고스톱-${who}-${key}-${kuk}`);
    const st = () => X.evaluate(() => JSON.parse(localStorage['matgo:room:' + location.hash.slice(1)]).st);
    for (const q of [X, Y]) await q.evaluate(() => { window.said = []; Sound.say = t => said.push(t); });
    if (trouble === '거절') { // 판정하는 폰이 한 번 거절해도(두 폰의 판이 다를 때) 버튼이 죽지 않고 다시 물어야 한다
      await X.evaluate(() => { const act = Engine.act; Engine.act = () => { Engine.act = act; return false; }; }); await p.click(btn); await rig.wait(1500); A(await p.isVisible(btn), '거절된 뒤 다시 물음');
    }
    if (trouble === '끊김') { // 보낸 것이 안 닿는 동안 메뉴를 열었다 닫아도 듣지 않는 버튼을 보이지 않고, 이어지면 저절로 반영된다
      await p.evaluate(() => { const send = WebSocket.prototype.send; WebSocket.prototype.send = () => {}; window.heal = () => { WebSocket.prototype.send = send; }; }); await p.click(btn); await rig.wait(500); await p.click('#menuBtn'); await p.click('#dlg >> text=닫기'); await rig.wait(1500);
      A(!(await p.isVisible(btn)), '듣지 않는 버튼이 보임'); A((await p.textContent('#hint')).includes('기다리는')); await shot(p, '고스톱-끊김'); await p.evaluate(() => heal()); await rig.wait(2500);
    } else await p.click(btn);
    await rig.wait(2500); const s = await st();
    if (key === '고') for (const q of [X, Y]) A((await q.evaluate(() => said)).includes('투고!'), '2고는 투고로 말함');
    console.log(who ? '손님' : '방장', key, kuk ? '국진' : '', trouble || '', s.phase, s.p[who].go); A(key === '고' ? s.p[who].go === 2 && s.turn === 1 - who : s.phase === 'end'); await X.context().close(); await Y.context().close();
  };
  // 나가기: 메뉴에서 나가 첫 화면으로 가고, 방장은 "이어서 치기"로, 손님은 링크로 돌아온다
  const exit = async () => {
    const X = await open('방장', url); await X.fill('input', '영한'); await X.click('text=둘이 칠 방 만들기'); const link = await X.textContent('.link'), Y = await open('손님', link); await Y.fill('input', '지은'); await Y.click('text=들어가서 치기');
    const menu = async p => { for (let i = 0; i < 40 && !(await p.$('#dlg[open] >> text=게임 나가기')); i++) { await p.click('#menuBtn', { timeout: 300 }).catch(() => {}); await rig.wait(150); } };
    for (const p of [Y, X]) { await p.waitForSelector('#start', { state: 'hidden' }); await menu(p); if (p === X) await shot(p, '나가기-메뉴'); await p.click('text=게임 나가기'); await p.click('text=계속 치기'); await p.waitForSelector('#dlg[open]', { state: 'detached' }).catch(() => {}); await menu(p); await p.click('text=게임 나가기'); if (p === X) await shot(p, '나가기'); await p.click('#dlg button:text-is("나가기")'); await p.waitForSelector('text=혼자 연습하기'); A.equal(await p.evaluate(() => location.hash), ''); }
    await X.click('text=님과 이어서 치기'); await Y.goto(link); await Y.click('text=들어가서 치기'); for (const p of [X, Y]) await p.waitForSelector('#start', { state: 'hidden', timeout: 15000 });
    // 판이 끝난 화면에서도 나갈 수 있다. "계속 치기"를 누르면 결과로 돌아온다
    await X.evaluate(() => { const k = 'matgo:room:' + location.hash.slice(1), r = JSON.parse(localStorage[k]); Object.assign(r.st, { phase: 'end', pend: null, res: { w: -1 }, first: 0, v: 9000, ev: [], ready: [false, false] }); localStorage[k] = JSON.stringify(r); }); await X.reload();
    await X.waitForSelector('#dlg >> text=나가리', { timeout: 15000 }); await shot(X, '나가기-결과'); await X.click('text=게임 나가기'); await X.click('text=계속 치기'); await X.waitForSelector('#dlg >> text=나가리'); console.log('나가기 됨');
  };
  const all = await Promise.allSettled([exit(), ...[0, 1].flatMap(w => ['고', '스톱'].map(k => run(w, k, k === '고'))), run(0, '고', false, '거절'), run(1, '스톱', false, '거절'), run(1, '고', false, '끊김')]);
  for (const r of all) if (r.reason) console.error(r.reason.message.slice(0, 200)); A(all.every(r => !r.reason)); A.deepEqual(errs, []); console.log('고스톱 통과'); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
