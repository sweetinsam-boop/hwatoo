// 두 폰 크기 창이 초대 링크로 만나 맞고를 치는지: node tests/test_ui.js [real] [사진 폴더]
// 기본은 시험용 중계 서버(npm i aedes ws), real이면 실제 공개 중계 서버를 쓴다.
const A = require('assert'), rig = require('./rig.js'), { wait } = rig;
(async () => {
  const { open, shot, errs, heard, kick, url, real } = await rig(), shots = rig.shots;
  const X = await open('방장', url); await X.fill('input', '영한'); await shot(X, '1-첫화면');
  // 만들어 낸 소리마다 실제로 들을 만한 크기가 나오는지
  // 붓글씨 글꼴에 화면의 한글이 모두 들어 있다: 없는 글자는 뒤에 적은 글꼴로 그려져 너비가 달라진다
  A.deepEqual(await X.evaluate(async () => {
    await document.fonts.load('100px Brush', '국'); const g = document.createElement('canvas').getContext('2d'), w = (c, f) => { g.font = '100px ' + f; return g.measureText(c).width; };
    const all = (await Promise.all(['app.js', 'engine.js', 'index.html'].map(f => fetch(f).then(r => r.text())))).join(''), alone = w('국', 'Brush');
    return [[...new Set(all.match(/[가-힣]/g))].filter(c => w(c, 'Brush') === w(c, 'NoSuchFont') || w(c, 'Brush, monospace') !== w(c, 'Brush')).join(''), alone !== w('국', 'NoSuchFont')];
  }), ['', true], '붓글씨 글꼴에 없는 글자');
  const loud = await X.evaluate(async () => { const o = {}; for (const n of Sound.names) o[n] = +(await Sound.render(n)).toFixed(2); return o; });
  for (const n in loud) A(loud[n] > .03, '소리가 안 남: ' + n); console.log('소리 크기', JSON.stringify(loud));
  const money = async (a, b) => { await X.fill('.stakes label:nth-child(1) input', a); await X.fill('.stakes label:nth-child(2) input', b); }; // 직접 적는 판돈
  for (const [a, b, why] of [['', '100', '1억'], ['200000000', '100', '1억'], ['5000', '5001', '판돈까지'], ['5000', '0', '판돈까지']]) { await money(a, b); await X.click('text=둘이 칠 방 만들기'); await X.waitForSelector('.err >> text=' + why); }
  await money('7777', '1000'); A.equal(await X.inputValue('.stakes input'), '7,777'); // 첫 승부에 바닥나는 판돈
  await X.click('text=둘이 칠 방 만들기'); const link = await X.textContent('.link'); await shot(X, '2-초대');
  const Y = await open('손님', link, { width: 360, height: 640 }); await Y.click('text=들어가서 치기'); await Y.waitForSelector('text=이름을 적어야'); await Y.fill('input', '<b>지은'); await shot(Y, '3-초대받음'); await Y.click('text=들어가서 치기');
  const t0 = Date.now(); for (const p of [X, Y]) await p.waitForSelector('#start', { state: 'hidden', timeout: 30000 }); console.log('만나기까지', Date.now() - t0, 'ms');
  A.equal(await X.textContent('#barOpp .nm'), '<b>지은', '이름은 글자 그대로');
  // 세 번째 사람은 막는다
  const Z = await open('제삼자', link); await Z.fill('input', '남'); await Z.click('text=들어가서 치기'); await Z.waitForSelector('text=이미 다 모여서', { timeout: 15000 }); await Z.context().close();
  // 치는 중에도 이름을 바꾸면 상대 화면까지 바뀐다
  const menu = async p => { for (let i = 0; i < 60; i++) { await p.click('#menuBtn', { timeout: 500 }).catch(() => {}); if (await p.$('#dlg[open] input')) return; await wait(250); } A.fail('메뉴가 안 열림'); };
  const rename = async (p, other, n) => { await menu(p); await p.fill('#dlg input[type=text]', n); await shot(p, '이름-바꾸기'); await p.click('#dlg >> text=닫기'); A.equal(await p.textContent('#barMe .nm'), n); await other.waitForFunction(n => document.querySelector('#barOpp .nm').textContent === n, n, { timeout: 15000 }); };
  await rename(Y, X, '지은이'); await rename(X, Y, '영한이'); await wait(3500); A.equal(await Y.textContent('#barMe .nm'), '지은이');
  // 다시 시작: 거절하면 그대로, 동의하면 새 판
  const game = () => X.evaluate(() => JSON.parse(localStorage['matgo:room:' + location.hash.slice(1)]).st.game), g0 = await game();
  for (const yes of [false, true]) {
    await menu(Y); await Y.click('#dlg >> text=판돈까지 새로 시작'); await Y.fill('#dlg .stakes label:nth-child(1) input', yes ? '8888' : '5'); await shot(Y, '새로시작-묻기'); if (!yes) { await Y.click('#dlg >> text="새로 시작"'); await Y.waitForSelector('#dlg .err >> text=판돈까지'); await Y.fill('#dlg .stakes label:nth-child(1) input', '9999'); } await Y.click('#dlg >> text="새로 시작"'); await Y.waitForSelector('text=물어봤어요'); await X.waitForSelector('text=지은이 님이', { timeout: 15000 }); await shot(X, '다시시작-' + yes);
    if (yes) { await X.click('text=좋아요'); await wait(1500); A.equal(await game(), g0 + 1); A.deepEqual(await Y.$$eval('.bar .sc small', x => x.slice(0, 1).concat(x.slice(-1)).map(y => y.textContent)), ['8,888원', '8,888원'], '새 판돈'); await Y.waitForFunction(() => !document.querySelector('#dlg').open, null, { timeout: 15000 }); }
    else { await X.click('text=이어서 치기'); await Y.waitForSelector('text=이어서 치자고'); A.equal(await game(), g0); await Y.click('#dlg >> text=닫기'); }
  }
  const names = ['방장', '손님']; let plays = 0, asked = {}, ends = 0, over = 0, cut = false; const limit = Date.now() + (real ? 45000 : 75000);
  const need = { pick: 0, big: 0 };
  while (Date.now() < limit && ends < 2) {
    for (const [i, p] of [X, Y].entries()) {
      const s = await p.evaluate(() => { const d = document.querySelector('#dlg'); if (d.open) return { d: d.querySelector('h2')?.textContent || d.querySelector('p')?.textContent, b: [...d.querySelectorAll('button:not(:disabled)')].map(x => x.textContent) };
        const t = [...document.querySelectorAll('.card[tabindex="0"]')].map(x => { const r = x.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2, x.classList.contains('can'), r.width]; }); const pb = document.querySelector('#passBtn'); return { t, pass: !pb.hidden }; });
      if (s.b && s.b.length) {
        if (!asked[s.d]) { asked[s.d] = 1; await shot(p, '대화-' + s.d.slice(0, 8).replace(/\W/g, x => x === ' ' ? '_' : x)); }
        if (s.b.some(x => x.startsWith('다음 판') || x.includes('다시 시작'))) { ends++; if (s.b[0].includes('다시 시작')) { over++; A(/다 땄다|판돈 소진/.test(s.d)); const m = await p.$$eval('.bar .sc small', x => x.map(y => y.textContent).sort()); A.deepEqual(m, ['0원', '17,776원']); } console.log(names[i], s.d, '/ 판', ends); if (ends === 1) { await shot(p, '결과-' + names[i]); } }
        await p.locator('#dlg button:not(:disabled)', { hasNotText: /마이너스|판돈까지|나가기|판 보기/ }).first().click({ timeout: 2000 }).catch(() => {});
      } else if (s.t && s.t.length) {
        const c = s.t.find(x => x[2]) || s.t[0]; plays++; if (plays === 7) { await wait(400); await shot(p, '평상시'); }
        await p.mouse.move(c[0], c[1]); await p.mouse.down(); await wait(plays < 6 ? 260 : 20);
        if (plays < 6) { const k = await p.evaluate(() => { const r = document.querySelector('#fly').getBoundingClientRect(); return { v: document.querySelector('#fly').style.visibility, w: r.width, W: innerWidth }; }); A.equal(k.v, 'visible'); A(k.w > k.W * .25, '고르는 패가 크게 보여야 함 ' + JSON.stringify(k)); need.big++; }
        if (plays === 2 || plays === 3) await shot(p, '고르기-' + names[i]);
        await p.mouse.up();
        if (plays === 4) { for (let q = 0; q < 6; q++) { await shot([X, Y][1 - i], '상대가-냄-' + q); } }
        if (plays === 8) { await shot(X, '중반-방장'); await shot(Y, '중반-손님'); }
        if (plays === 10 && !real) { kick(); cut = true; } // 연결이 끊겨도 이어져야 한다
        if (plays === 12) { await Y.reload(); await X.reload(); await wait(1500); } // 둘 다 새로 고쳐도
      } else if (s.pass) await p.click('#passBtn');
    }
    await wait(60);
  }
  A.deepEqual([await X.textContent('#barOpp .nm'), await Y.textContent('#barOpp .nm')], ['지은이', '영한이'], '새로 고쳐도 바꾼 이름');
  if (over === 2) { await wait(1500); A.deepEqual(await X.$$eval('.bar .sc small', x => x.map(y => y.textContent)), ['8,888원', '8,888원'], '다시 시작하면 처음 판돈'); } else if (!real) A(ends && !over, '나가리가 아니면 판돈이 바닥나야 함');
  A.deepEqual(errs, []); A(need.big > 3); A(ends || plays > 14, '진행이 멈춤: ' + plays); if (!real) A(ends >= 1, '한 판이 끝나지 않음');
  console.log(real ? '실제 중계 서버' : '시험 중계 서버', '통과. 받은 쪽지', JSON.stringify(heard), '낸 패', plays, '끝난 판', ends, '대화', Object.keys(asked).join(' | '));
  process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
