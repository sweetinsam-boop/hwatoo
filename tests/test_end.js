// 고/스톱 때 상대 점수와 위협이 보이고, 스톱하면 점수를 한 줄씩 세어 진 쪽 점수까지 보여 주는지: node tests/test_end.js [사진 폴더]
const A = require('assert'), rig = require('./rig.js');
(async () => {
  const { open, shot, errs, url } = await rig({});
  const run = async three => {
    const X = await open('방장', url); await X.fill('input', '영한'); if (three) await X.click('text=셋이 고스톱'); await X.click(`text=${three ? '셋이' : '둘이'} 칠 방 만들기`); const link = await X.textContent('.link');
    const Y = await open('손님', link); await Y.fill('input', '지은'); await Y.click('text=들어가서 치기'); if (three) await X.click('text=빈자리는 프로그램이 치기'); await Y.waitForSelector('#start', { state: 'hidden' });
    await X.evaluate(three => {
      const k = 'matgo:room:' + location.hash.slice(1), r = JSON.parse(localStorage[k]), s = r.st, P = (h, cap) => ({ hand: h, cap, bomb: 0, go: 0, goAt: 0, shake: 0, ppeok: 0, t: 5 });
      Object.assign(s, { floor: [30, 42], turn: 0, phase: 'gostop', pend: null, res: null, over: false, v: 5000, ev: [], evBase: 5000, goer: [0] });
      s.money = s.money.map(() => 50000); s.p = [P([13, 14], [1, 5, 9, 21, 37, 33, 25, 46, 0, 8, 28, 2]), P([24, 26], [4, 12, 22, 23, 18, 19, 6, 7, 10, 41]), ...(three ? [P([34, 35], [45, 38, 39])] : [])]; Object.assign(s.p[0], { go: 3, goAt: 7, shake: 1 });
      const used = [...s.floor, ...s.p.flatMap(p => [...p.hand, ...p.cap])]; s.deck = [...Array(48).keys()].filter(c => !used.includes(c)); localStorage[k] = JSON.stringify(r);
    }, three);
    await X.reload(); await X.waitForSelector('#dlg .foe', { timeout: 15000 }); await rig.wait(400); await shot(X, '고스톱-' + (three ? 3 : 2));
    for (const p of [X, Y]) A.deepEqual((await p.$$eval('.sets:not([hidden]) span', n => n.map(x => x.textContent))).sort(), ['고도리 2/3', '청단 3점', '초단 1/3', '홍단 3점'].sort(), '두 폰 모두 족보 진행이 보임');
    A.equal(await X.locator('.foe').count(), three ? 3 : 2); A(await X.locator('.foe').last().evaluate(x => x.classList.contains('mine')), '판처럼 내가 맨 아래'); const foe = await X.locator('.foe').nth(0).textContent(); A(/^상대지은 0점 손패 2장/.test(foe) && foe.includes('고도리 한 장 남음 (+5점)') && foe.includes('피 9장'), foe);
    A.equal(await X.locator('.strip img').count(), three ? 27 : 24); A(!(await X.textContent('#dlg')).includes('undefined')); // 먹은 패와 내 손패만, 상대 손패는 없음
    for (const t of ['고', '스톱']) { const b = await X.locator(`#dlg button:text-is("${t}")`).boundingBox(), h = await X.evaluate(() => innerHeight); A(b.y + b.height <= h, '단추가 보임'); }
    const fit = await X.evaluate(() => { const d = document.querySelector('#dlg'); return d.scrollHeight - d.clientHeight; }); if (!three) A(fit <= 0, '둘이 칠 때는 한 화면에 다 들어감 ' + fit);
    for (const p of [X, Y]) await p.evaluate(() => { window.seen = []; setInterval(() => { const c = document.querySelector('.count'); if (c && seen.at(-1) !== c.textContent) { seen.push(c.textContent); window.t0 ||= performance.now(); window.t1 = performance.now(); } }, 10); });
    for (const [who, n] of [[0, 12], [1, 10]]) { // 먹은 패를 누르면 펼쳐지고 누르면 닫힌다(기다리는 손님의 폰에서)
      await Y.locator('.capBtn:visible').nth(0).waitFor(); const b = await Y.evaluateHandle(w => [...document.querySelectorAll('.capBtn:not([hidden])')].find(x => x.ariaLabel.startsWith(w ? '내가' : '영한')), who); const at = await b.boundingBox();
      await Y.mouse.click(at.x + 30, at.y + at.height / 2); await Y.waitForSelector('.spread'); A.equal(await Y.locator('.spread img').count(), n); await rig.wait(200); await shot(Y, `펼침-${who}-${three ? 3 : 2}`); await Y.click('.spread img >> nth=0'); A(!(await Y.isVisible('#dlg')), '닫힘');
    }
    await X.click('#dlg button:text-is("스톱")'); await X.waitForSelector('.count', { timeout: 8000 }); await rig.wait(700); await shot(X, '세는-중-' + (three ? 3 : 2)); await rig.wait(4000); await shot(X, '결과-' + (three ? 3 : 2)); await shot(Y, '결과-손님-' + (three ? 3 : 2));
    const res = await X.evaluate(() => JSON.parse(localStorage['matgo:room:' + location.hash.slice(1)]).st.res);
    for (const p of [X, Y]) {
      const s = await p.evaluate(() => ({ seen, ms: t1 - t0, left: document.querySelectorAll('.wait').length, rows: document.querySelectorAll('.others tr').length })); console.log(three ? 3 : 2, Math.round(s.ms) + 'ms', s.seen.length);
      A(s.seen.length > 6, '세는 모습'); A.equal(s.left, 0); A.equal(s.rows, three ? 2 : 1); A(s.ms < 4000, '빠르게'); if (!three) A.equal(s.seen.at(-1), res.points + '점'); A(s.seen.every((x, i, a) => !i || parseInt(x) >= parseInt(a[i - 1])), s.seen.join());
    }
    if (!three) { await Y.click('#dlg .stick .btn.red'); await rig.wait(600); A(!(await X.$('.wait')), '상대가 준비해도 다시 세지 않음'); A.equal(await X.textContent('.count'), res.points + '점'); }
  };
  await Promise.all([run(false), run(true)]); A.deepEqual(errs, []); console.log('고스톱 안내와 점수 세기 통과'); process.exit(0);
})().catch(e => { console.error(e.message); process.exit(1); });
