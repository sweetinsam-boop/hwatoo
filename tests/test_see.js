// 크게 뜨는 패와 고르는 창이 먹은 패를 가리지 않고, 진행 안내가 크게 보이는지: node tests/test_see.js [사진 폴더]
const A = require('assert'), rig = require('./rig.js'), { wait } = rig;
const SIZES = [[390, 720], [360, 596], [430, 860]]; // 596: 작은 폰에 미션 줄까지 있을 때와 같은 높이
async function game(n) {
  const { open, shot, errs, url } = await rig({ reducedMotion: 'reduce' }), names = ['영한', '지은', '민수'].slice(0, n);
  const X = await open('방장', url); await X.fill('input', '영한'); if (n > 2) await X.click('text=셋이 고스톱'); await X.click(`text=${n > 2 ? '셋이' : '둘이'} 칠 방 만들기`); const link = await X.textContent('.link'), P = [X];
  for (const k of names.slice(1)) { const p = await open(k, link); await p.fill('input', k); await p.click('text=들어가서 치기'); P.push(p); await wait(300); }
  for (const p of P) await p.waitForSelector('#start', { state: 'hidden', timeout: 20000 });
  const put = async () => { await X.evaluate(n => {
    const k = 'matgo:room:' + location.hash.slice(1), r = JSON.parse(localStorage[k]), s = r.st, H = (h, cap) => ({ hand: h, cap, bomb: 0, go: 0, goAt: 0, shake: 0, ppeok: 0 });
    const p = [H([4, 34, 20, 21, 22, 24, 12], [0, 1, 2, 3, 9, 10, 11, 42, 43]), H([13, 14, 15], [28, 29, 30, 31, 36, 37, 38, 39]), H([16, 17, 18], [40, 41, 44, 45])].slice(0, n), floor = [5, 6, 32, 26, 47]; const used = [...floor, ...p.flatMap(x => [...x.hand, ...x.cap])];
    Object.assign(s, { p, floor, turn: 0, phase: 'play', pend: null, res: null, over: false, v: 5000 + (window.N = Date.now() % 1e6), ev: [], evBase: 5000 }); s.deck = [...Array(48).keys()].filter(c => !used.includes(c)); localStorage[k] = JSON.stringify(r);
  }, n); await X.reload(); await X.waitForSelector('#hint.me:not(:empty)'); await wait(500); };
  const see = (p, sel) => p.evaluate(sel => { const b = document.querySelector(sel).getBoundingClientRect(), cap = [...document.querySelectorAll('.card:not(.hid)')].filter(c => c.dataset.where === 'cap').map(c => c.getBoundingClientRect()); return { over: cap.filter(c => c.bottom > b.top + 2 && c.top < b.bottom - 2).length, cap: cap.length, w: b.width, h: b.height, top: b.top, bottom: b.bottom, scroll: document.querySelector(sel).scrollHeight - document.querySelector(sel).clientHeight }; }, sel);
  const at = async c => { const b = await X.locator(`.card[data-c="${c}"]`).boundingBox(); return [b.x + b.width / 2, b.y + b.height / 2, b.width]; };
  for (const [w, h] of SIZES) {
    for (const p of P) await p.setViewportSize({ width: w, height: h }); const tag = `${n}명-${h}-`;
    const hint = async (p, re) => { const k = await p.evaluate(() => { const e = document.querySelector('#hint'), r = e.getBoundingClientRect(); return { t: e.textContent, f: parseFloat(getComputedStyle(e).fontSize), l: r.left, r: r.right, W: innerWidth }; }); A.match(k.t, re); A(k.f >= 17 && k.l >= 0 && k.r <= k.W, '안내가 크고 화면 안에 있음 ' + JSON.stringify(k)); };
    await put(); await shot(X, tag + '내차례'); await hint(X, /내 차례! 패를 고르세요/); await wait(900); await P[1].waitForFunction(() => /영한 님이 패를 고르는 중/.test(document.querySelector('#hint').textContent)); await hint(P[1], /영한/); await shot(P[1], tag + '상대차례');
    let a = await at(4); await X.mouse.move(a[0], a[1]); await X.mouse.down(); await wait(350); await shot(X, tag + '큰패');
    let k = await see(X, '#fly'); A.equal(k.over, 0, tag + '큰 패가 먹은 패를 가림 ' + JSON.stringify(k)); A(k.w > a[2] * 1.3, tag + '손패보다 커야 함 ' + k.w + ' ' + a[2]);
    k = await see(X, '#mates'); A.equal(k.over, 0, tag + '바닥의 짝이 먹은 패를 가림 ' + JSON.stringify(k));
    await X.mouse.up(); await X.waitForSelector('.two', { timeout: 9000 }); await wait(300); await shot(X, tag + '먹을패'); k = await see(X, '#dlg'); A.equal(k.over, 0, tag + '고르는 창이 먹은 패를 가림 ' + JSON.stringify(k)); A(k.scroll <= 1, '창이 잘리지 않음');
    await P[1].waitForFunction(() => /먹을 패를 고르는 중/.test(document.querySelector('#hint').textContent)); await hint(P[1], /영한 님이 먹을 패를/);
    for (const [c, sel, name] of [[20, 'text=흔들기', '흔들기'], [34, 'text=국진을 쌍피로 넘길까요?', '국진']]) {
      await put(); a = await at(c); await X.mouse.move(a[0], a[1]); await X.mouse.down(); await wait(120); await X.mouse.up(); await X.waitForSelector('#dlg[open] >> ' + sel, { timeout: 9000 }); await wait(300); await shot(X, tag + name); k = await see(X, '#dlg'); A.equal(k.over, 0, tag + name + ' 창이 먹은 패를 가림 ' + JSON.stringify(k));
    }
  }
  A.deepEqual(errs, []); return n;
}
Promise.all([game(2), game(3)]).then(r => { console.log('가림 통과', r); process.exit(0); }).catch(e => { console.error(e); process.exit(1); });
