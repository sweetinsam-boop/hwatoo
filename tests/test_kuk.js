// 국진을 먹으면 묻고, 열끗으로 두었다가 단추로 쌍피로 넘기면 상대 화면에도 보이는지: node tests/test_kuk.js [사진 폴더]
const A = require('assert'), rig = require('./rig.js');
(async () => {
  const { open, shot, errs, url } = await rig({ reducedMotion: 'reduce' });
  const X = await open('방장', url); await X.fill('input', '영한'); await X.click('text=둘이 칠 방 만들기'); const link = await X.textContent('.link');
  const Y = await open('손님', link); await Y.fill('input', '지은'); await Y.click('text=들어가서 치기'); await Y.waitForSelector('#start', { state: 'hidden' });
  const put = async () => {
    await X.evaluate(() => { // 방장이 9월 패로 국진을 먹기 직전의 판
      const k = 'matgo:room:' + location.hash.slice(1), r = JSON.parse(localStorage[k]), s = r.st, P = h => ({ hand: h, cap: [], bomb: 0, go: 0, goAt: 0, shake: 0, ppeok: 0 });
      Object.assign(s, { p: [P([34, 20, 24]), P([9, 10, 12])], floor: [32, 30], turn: 0, phase: 'play', pend: null, res: null, over: false, v: 5000, ev: [], evBase: 5000 });
      s.p[0].cap = [5, 6]; s.p[1].cap = [0, 1]; s.deck = [...Array(48).keys()].filter(c => ![34, 20, 24, 9, 10, 12, 32, 30, 5, 6, 0, 1, 45].includes(c)).concat(45); localStorage[k] = JSON.stringify(r);
    });
    await X.reload(); await X.click('text=방 다시 열기');
  };
  const play = async () => { await X.waitForSelector('.card[data-c="34"][tabindex="0"]'); await rig.wait(600); const b = await X.locator('.card[data-c="34"]').boundingBox(); await X.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await X.mouse.down(); await rig.wait(200); await X.mouse.up(); };
  await put(); await play();
  await X.waitForSelector('text=국진을 쌍피로 넘길까요?'); await shot(X, '국진-묻기'); await Y.waitForFunction(() => document.querySelector('#hint').textContent.includes('국진'));
  await X.click('button:has-text("열끗으로")'); await X.waitForSelector('#moveBtn:visible'); await rig.wait(700); await shot(X, '국진-열끗');
  const pi = p => p.$$eval('.cnt:not([hidden])', n => n.map(x => x.textContent));
  A((await pi(X)).includes('열 1')); await X.click('#moveBtn'); // 상대 차례에도 된다
  await Y.waitForFunction(() => [...document.querySelectorAll('.cnt:not([hidden])')].some(x => x.textContent === '피 4')); await rig.wait(1200); await shot(X, '국진-쌍피'); await shot(Y, '국진-상대');
  A((await pi(X)).includes('피 4')); A(!(await X.isVisible('#moveBtn'))); // 패가 움직이는 동안 눌러도 잊지 않는다
  await put(); await play(); await X.waitForSelector('text=국진을 쌍피로 넘길까요?'); await X.click('button:has-text("열끗으로")'); await X.waitForSelector('#moveBtn:visible');
  await Y.waitForSelector('.card[tabindex="0"]'); const y = await Y.locator('.card[data-c="9"]').boundingBox(); await Y.mouse.move(y.x + y.width / 2, y.y + y.height / 2); await Y.mouse.down(); await rig.wait(50); await Y.mouse.up();
  await X.waitForSelector('#cap.on'); A((await pi(X)).includes('열 1')); await X.click('#moveBtn'); await X.waitForFunction(() => [...document.querySelectorAll('.cnt:not([hidden])')].some(x => x.textContent === '피 4'), null, { timeout: 8000 });
  A.deepEqual(errs, []); console.log('국진 통과'); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
