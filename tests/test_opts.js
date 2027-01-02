// 룰을 하나씩 넣고 빼서 방을 만들면 두 폰에 그대로 적용되고, 첫뻑 돈이 그 자리에서 오가는지: node tests/test_opts.js [사진 폴더]
const A = require('assert'), rig = require('./rig.js');
(async () => {
  const { open, shot, errs, url } = await rig({ reducedMotion: 'reduce' });
  const X = await open('방장', url), box = k => X.locator(`.opts input[name=${k}]`);
  await X.fill('input', '영한'); await X.click('text="세이클럽 룰"'); await X.click('.opts summary'); await shot(X, '룰-고르기');
  A(await box('first').isChecked()); await box('mission').uncheck(); await box('ttadak').check(); A((await X.textContent('.about')).includes('첫따닥 돈 넣음, 미션 뺌'));
  await X.click('.seg >> text="기본"'); A(!(await box('first').isChecked()) && !(await box('ttadak').isChecked()) && await X.isHidden('.about'), '룰을 바꾸면 따로 고른 것은 처음대로');
  await box('first').check(); await box('three').uncheck(); await shot(X, '룰-바꿈'); await X.click('text=둘이 칠 방 만들기'); const link = await X.textContent('.link');
  const Y = await open('손님', link); await Y.fill('input', '지은'); await Y.click('text=들어가서 치기'); for (const p of [X, Y]) await p.waitForSelector('#start', { state: 'hidden' });
  const st = () => X.evaluate(() => JSON.parse(localStorage['matgo:room:' + location.hash.slice(1)]).st); await rig.wait(1500);
  A.deepEqual((await st()).rule.on, { first: true, three: false });
  // 방장이 첫 차례에 싸는 판으로 바꿔 놓고 다시 연다
  await X.evaluate(() => { const k = 'matgo:room:' + location.hash.slice(1), r = JSON.parse(localStorage[k]), s = r.st; const P = hand => ({ hand, cap: [], bomb: 0, go: 0, goAt: 0, shake: 0, ppeok: 0, t: 0 });
    Object.assign(s, { floor: [1, 20, 24, 28, 32, 36, 40, 44], p: [P([0, 4, 8, 12, 16, 21, 25, 29, 33, 37]), P([5, 9, 13, 17, 22, 26, 30, 34, 38, 41])], turn: 0, phase: 'play', pend: null, v: 5000, ev: [], evBase: 5000 });
    const used = [...s.floor, ...s.p.flatMap(p => p.hand)]; s.deck = [...[...Array(48).keys()].filter(c => c !== 2 && !used.includes(c)), 2]; localStorage[k] = JSON.stringify(r); });
  await X.reload(); await X.waitForSelector('.card[tabindex="0"]', { timeout: 15000 });
  for (const p of [X, Y]) await p.evaluate(() => { window.said = []; Sound.say = t => said.push(t); new MutationObserver(() => said.push(document.querySelector('#shout').textContent)).observe(document.querySelector('#shout'), { childList: true }); });
  await X.locator('.card[tabindex="0"]').first().focus(); await X.keyboard.press('Enter');
  for (const p of [X, Y]) { await p.waitForFunction(() => said.includes('첫뻑'), null, { timeout: 15000 }); A((await p.evaluate(() => said)).some(t => /첫뻑 700원/.test(t))); }
  await rig.wait(1200); A.deepEqual((await st()).money, [10700, 9300]); for (const p of [X, Y]) A((await p.textContent('#barMe')).includes(p === X ? '10,700' : '9,300')); await shot(Y, '첫뻑');
  await Y.click('#menuBtn'); await Y.click('text=규칙 보기'); A((await Y.textContent('.rules')).includes('기본 룰 (첫뻑 돈 넣음, 세 번 뻑 뺌)')); await shot(Y, '지금-룰');
  // 치던 방에서 룰만 바꾸기: 거절하면 그대로, 동의하면 다음 판부터
  await Y.click('#dlg >> text="닫기"'); await Y.click('#menuBtn'); await Y.click('text="룰 바꾸기"'); A(await Y.isHidden('.stakes >> text=각자 판돈')); await Y.click('.seg >> text="세이클럽 룰"'); await Y.click('.opts summary'); await Y.locator('.opts input[name=mission]').uncheck(); await shot(Y, '룰-바꾸기'); await Y.click('#dlg >> text="바꾸기"');
  await X.waitForSelector('text=룰을 바꿀까요?', { timeout: 15000 }); A((await X.textContent('#dlg')).includes('세이클럽 룰 (미션 뺌)')); await shot(X, '룰-묻기'); await X.click('text="그대로 치기"'); await Y.waitForSelector('text=지금 룰 그대로 치자고 했어요'); await Y.click('#dlg >> text="닫기"'); A(!(await st()).next);
  await Y.click('#menuBtn'); await Y.click('text="룰 바꾸기"'); await Y.click('.seg >> text="세이클럽 룰"'); await Y.click('#dlg >> text="바꾸기"'); await X.click('text="좋아요"', { timeout: 15000 });
  for (const p of [X, Y]) await p.waitForSelector('.toast >> text=다음 판부터 이렇게 칩니다. 세이클럽 룰', { timeout: 15000 }); await shot(Y, '룰-정해짐'); let s = await st(); A(!s.rule.say && s.next.say && s.phase !== 'end'); const game = s.game;
  await X.evaluate(() => { const k = 'matgo:room:' + location.hash.slice(1), r = JSON.parse(localStorage[k]); Object.assign(r.st, { phase: 'end', first: 0, res: { w: -1 }, v: 9000, ev: [], evBase: 9000, money: [10700, 9300], over: false }); localStorage[k] = JSON.stringify(r); }); await X.reload();
  for (const p of [X, Y]) { await p.waitForSelector('#dlg >> text="룰 바꾸기"', { timeout: 15000 }); await shot(p, '결과-룰-바꾸기-' + (p === X ? 1 : 2)); await p.locator('#dlg button.red').first().click(); }
  for (const p of [X, Y]) await p.waitForSelector('.toast >> text=이번 판부터 이렇게 칩니다. 세이클럽 룰', { timeout: 15000 }); s = await st(); A(s.rule.say && !s.next && s.game === game + 1); A.equal(s.money[0] + s.money[1], 20000); A.notEqual(s.money[0], 10000); for (const p of [X, Y]) A(await p.isVisible('#goal'), '미션 줄이 생김');
  A.deepEqual(errs, []); console.log('룰 고르기 통과'); process.exit(0);
})().catch(e => { console.error(e.message); process.exit(1); });
