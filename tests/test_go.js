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
    await X.reload(); await X.click('text=방 다시 열기'); const p = [X, Y][who], btn = `#dlg button:text-is("${key}")`; await p.waitForSelector(btn, { timeout: 15000 }); await shot(p, `고스톱-${who}-${key}-${kuk}`);
    const st = () => X.evaluate(() => JSON.parse(localStorage['matgo:room:' + location.hash.slice(1)]).st); 
    if (trouble === '거절') { // 판정하는 폰이 한 번 거절해도(두 폰의 판이 다를 때) 버튼이 죽지 않고 다시 물어야 한다
      await X.evaluate(() => { const act = Engine.act; Engine.act = () => { Engine.act = act; return false; }; }); await p.click(btn); await rig.wait(1500); A(await p.isVisible(btn), '거절된 뒤 다시 물음');
    }
    if (trouble === '끊김') { // 보낸 것이 안 닿는 동안 메뉴를 열었다 닫아도 듣지 않는 버튼을 보이지 않고, 이어지면 저절로 반영된다
      await p.evaluate(() => { const send = WebSocket.prototype.send; WebSocket.prototype.send = () => {}; window.heal = () => { WebSocket.prototype.send = send; }; }); await p.click(btn); await rig.wait(500); await p.click('#menuBtn'); await p.click('#dlg >> text=닫기'); await rig.wait(1500);
      A(!(await p.isVisible(btn)), '듣지 않는 버튼이 보임'); A((await p.textContent('#hint')).includes('기다리는')); await shot(p, '고스톱-끊김'); await p.evaluate(() => heal()); await rig.wait(2500);
    } else await p.click(btn);
    await rig.wait(2500); const s = await st();
    console.log(who ? '손님' : '방장', key, kuk ? '국진' : '', trouble || '', s.phase, s.p[who].go); A(key === '고' ? s.p[who].go === 2 && s.turn === 1 - who : s.phase === 'end'); await X.context().close(); await Y.context().close();
  };
  const all = await Promise.allSettled([...[0, 1].flatMap(w => ['고', '스톱'].map(k => run(w, k, k === '고'))), run(0, '고', false, '거절'), run(1, '스톱', false, '거절'), run(1, '고', false, '끊김')]);
  for (const r of all) if (r.reason) console.error(r.reason.message.slice(0, 200)); A(all.every(r => !r.reason)); A.deepEqual(errs, []); console.log('고스톱 통과'); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
