// 이펙트가 모두 오류 없이 나오고, 끝나면 그림판이 치워지며, 움직임 줄이기를 켠 폰에서는 나오지 않는지: node tests/test_fx.js
const A = require('assert'), rig = require('./rig.js'), { wait } = rig;
const ALL = { hit: [195, 300, 3], take: [195, 300, true], tap: [195, 300], boom: [195, 320], fire: [3], rays: [195, 320], hearts: [195, 320], mud: [195, 320], bolt: [195, 320], sweep: [], coins: [], works: [], fall: [['#a5632a']] };
(async () => {
  const { open, shot, errs, url } = await rig({ reducedMotion: 'no-preference' });
  await Promise.all(Object.entries(ALL).map(async ([k, args]) => {
    const p = await open(k, url); await p.evaluate(() => { document.querySelector('#start').hidden = true; });
    A(await p.evaluate(async ([k, a]) => { // 살아 있는 동안 그림판에 무엇이든 그려진다
      FX[k](...a); for (let i = 0; i < 400; i++) { await new Promise(requestAnimationFrame); const c = document.querySelector('#fx'); if (!c) return false; if (i % 4 === 3 && c.getContext('2d').getImageData(0, 0, c.width, c.height).data.some(x => x)) return true; }
    }, [k, args]), k + ' 그려짐'); await wait(160); await shot(p, k);
    A.equal(await p.evaluate(() => document.elementFromPoint(195, 320).id === 'fx'), false, '누르는 것을 막지 않음');
    await p.evaluate(() => { const d = document.querySelector('#dlg'); d.append('창'); d.showModal(); }); await p.waitForFunction(() => { const c = document.querySelector('#fx'); return !c || c.parentNode.id === 'dlg'; }, null, { timeout: 2000, polling: 'raf' }); // 창 위에 보인다
    await p.waitForFunction(() => !FX.n && !document.querySelector('#fx'), null, { timeout: 15000 }); await p.context().close();
  }));
  const q = await rig({ reducedMotion: 'reduce' }), p = await q.open('줄이기', q.url); await p.evaluate(a => Object.entries(a).forEach(([k, x]) => FX[k](...x)), ALL); A.equal(await p.evaluate(() => FX.n), 0);
  A.deepEqual(errs.concat(q.errs), []); console.log('이펙트 통과'); process.exit(0);
})().catch(e => { console.error(e.message); process.exit(1); });
