// 금테(.can)는 바닥에 같은 월이 있는 내 손패에만, 내가 낼 수 있을 때만 둘러야 한다: node tests/test_gold.js
const A = require('assert'), rig = require('./rig.js'), { wait } = rig;
(async () => {
  const { open, errs, url } = await rig({ reducedMotion: 'reduce' });
  const run = async k => {
    const p = await open('나', url); await p.fill('input', '나'); if (k % 2) await p.click('text=셋이 고스톱'); await p.click('text=마이너스로 계속'); await p.click('text=혼자 연습하기');
    await p.evaluate(() => { // 그려질 때마다 화면에 보이는 것만으로 검사한다
      window.bad = {}; window.seen = 0; const mon = c => c.dataset.c >> 2;
      const look = () => {
        const vis = [...document.querySelectorAll('.card:not(.hid)')], mine = document.querySelector('#barMe').classList.contains('on');
        for (const c of document.querySelectorAll('.card.can')) { seen++; const mate = vis.some(x => x !== c && mon(x) === mon(c) && x.dataset.where === 'floor'); const why = !mine ? '내 차례가 아님' : c.dataset.where !== 'hand' ? '손패가 아님' : !mate ? '바닥에 짝이 없음' : ''; if (why) bad[why] = [(bad[why] || [0])[0] + 1, c.dataset.c]; }
        // 묶인 패끼리는 같은 색, 다른 달끼리는 다른 색. 바닥의 테두리에는 늘 내 손패 짝이 있다
        const wrong = (w, c) => { bad[w] = [(bad[w] || [0])[0] + 1, c.dataset.c]; }, ring = {}, by = {}, lit = [...document.querySelectorAll('.card.can,.card.mate')].filter(c => +c.dataset.c < 48);
        for (const c of lit) { const k = c.style.getPropertyValue('--ring'), m = mon(c); if ((ring[m] ||= k) !== k) wrong('같은 달인데 다른 색', c); if ((by[k] ??= m) !== m) wrong('다른 달인데 같은 색', c); window.most = Math.max(window.most || 0, Object.keys(by).length); if (c.classList.contains('mate') && !lit.some(x => x.classList.contains('can') && mon(x) === m)) wrong('손패에 짝이 없는 바닥 테두리', c); }
        for (const c of vis) { if (c.dataset.tag && c.dataset.where !== 'hand') wrong('손패가 아닌데 초출·죽은', c); if (c.dataset.where === 'hand' && c.dataset.tag === '초출' && c.classList.contains('can')) wrong('초출인데 바닥에 짝', c); }
        requestAnimationFrame(look); }; look();
    });
    for (const t = Date.now() + 35000; Date.now() < t;) {
      const d = await p.evaluate(() => { const d = document.querySelector('#dlg'); if (d.open) return { n: [...d.querySelectorAll('button:not(:disabled)')].length }; const c = [...document.querySelectorAll('.card[tabindex="0"]')]; if (!c.length) return { pass: !document.querySelector('#passBtn').hidden }; const r = c[Math.random() * c.length | 0].getBoundingClientRect(); return { at: [r.x + r.width / 2, r.y + r.height / 2] }; });
      if (d.n) await p.locator('#dlg button:not(:disabled)', { hasNotText: /나가기|판 보기/ }).first().click({ timeout: 1000 }).catch(() => {});
      else if (d.at) { await p.mouse.move(...d.at); await p.mouse.down(); await wait(20); await p.mouse.up(); } else if (d.pass) await p.click('#passBtn', { timeout: 500 }).catch(() => {});
      await wait(60);
    }
    return p.evaluate(() => ({ seen, bad, most }));
  };
  { // 소리가 멈추면 아무 데나 누를 때 되살아난다. 켜져 있다면서 시계가 멈춘 것도 새로 만든다
    const p = await open('나', url); await p.fill('input', '나'); await p.click('text=혼자 연습하기'); await p.waitForFunction(() => Sound.ac && Sound.ac.state === 'running');
    await p.evaluate(() => Sound.ac.suspend()); A.equal(await p.evaluate(() => Sound.ac.state), 'suspended'); await p.mouse.click(5, 300); await p.waitForFunction(() => Sound.ac.state === 'running', null, { timeout: 3000 });
    // 말소리가 효과음을 멈춰 놓아도(아이폰) 누르지 않고 되살아난다: 말이 끝날 때, 그 알림이 없어도 다음 소리를 낼 때, 켜져 있다면서 시계가 멈췄을 때
    await p.evaluate(() => { window.SpeechSynthesisUtterance = class { constructor(t) { this.text = t; } }; window.mute = true; Object.defineProperty(window, 'speechSynthesis', { value: { getVoices: () => [{ lang: 'ko-KR' }], cancel() {}, speak(u) { (window.words ||= []).push([u.text, u.volume]); u.onstart(); Sound.ac.suspend().then(() => { if (mute) setTimeout(() => u.onend(), 100); }); } } }); });
    const alive = () => p.waitForFunction(() => Sound.ac.state === 'running', null, { timeout: 2000 }), say = async m => { await p.evaluate(m => { mute = m; Sound.say('고'); }, m); await p.waitForFunction(() => Sound.ac.state === 'suspended', null, { polling: 5 }); };
    for (let i = 0; i < 2; i++) { await p.mouse.click(5, 300); await rig.wait(300); } A.deepEqual(await p.evaluate(() => words.filter(w => w[0] === ' ')), [[' ', 0]], '첫 누름에 소리 없이 한 번만 말해 둠 ' + await p.evaluate(() => JSON.stringify(words))); await alive();
    await say(true); await alive(); await say(false); await p.evaluate(() => Sound.play('slap')); await alive();
    await p.evaluate(() => { const c = Sound.ac, r = c.resume; window.woke = 0; Object.defineProperty(c, 'currentTime', { value: 7, configurable: true }); c.resume = () => { woke++; delete c.currentTime; delete c.resume; return r.call(c); }; speechSynthesis.speak = u => u.onend(); Sound.say('고'); }); await p.waitForFunction(() => woke === 1 && Sound.ac.state === 'running', null, { timeout: 2000 });
    await p.evaluate(() => { window.was = Sound.ac; Object.defineProperty(was, 'currentTime', { value: 7 }); }); for (let i = 0; i < 2; i++) { await rig.wait(500); await p.mouse.click(5, 300); } await p.waitForFunction(() => Sound.ac !== was && Sound.ac.state === 'running' && was.state === 'closed', null, { timeout: 3000 });
    const now = await p.evaluateHandle(() => Sound.ac); for (let i = 0; i < 3; i++) { await rig.wait(450); await p.mouse.click(5, 300); } A(await p.evaluate(x => x === Sound.ac, now), '멀쩡한 소리를 새로 만듦'); await p.context().close();
  }
  { // 크게 나오는 패에 앞서 낸 패의 그림이 비치지 않게, 패마다 따로 둔 그림을 이미 풀린 채로 보여 준다
    const p = await open('나', url); await p.fill('input', '나'); await p.click('text=혼자 연습하기');
    await p.evaluate(() => { window.seenBig = []; window.reused = 0; const f = document.querySelector('#fly'); new MutationObserver(l => l.forEach(m => m.type === 'attributes' ? reused++ : m.addedNodes.forEach(n => n.tagName === 'IMG' && seenBig.push(n.complete && n.naturalWidth > 0)))).observe(f, { subtree: true, childList: true, attributes: true, attributeFilter: ['src'] }); });
    await p.waitForSelector('.card[tabindex="0"]', { timeout: 30000 }); await p.focus('.card[tabindex="0"]'); await p.keyboard.press('Enter'); await p.click('text=그냥 내기', { timeout: 800 }).catch(() => {}); /* 같은 월 세 장이면 묻는다 */ await p.waitForFunction(() => seenBig.length > 1 || reused > 1, null, { timeout: 15000 });
    A.deepEqual(await p.evaluate(() => [reused, seenBig.every(Boolean)]), [0, true], '큰 패의 그림을 돌려 씀'); await p.context().close();
  }
  { // 손패에 초점이 가도 테두리가 보이지 않고, 글쇠로 옮겨 다닐 때만 보인다
    const p = await open('나', url); await p.fill('input', '나'); await p.click('text=혼자 연습하기'); await p.waitForSelector('.card[tabindex="0"]', { timeout: 30000 });
    const line = () => p.evaluate(() => getComputedStyle(document.activeElement).outlineStyle + ' ' + document.activeElement.className); await p.keyboard.press('a'); await p.focus('.card[tabindex="0"]'); A.match(await line(), /^none card/); await p.keyboard.press('Tab'); A.match(await line(), /^solid card/); await p.mouse.click(5, 300); A.ok(!(await p.evaluate(() => document.documentElement.classList.contains('keys')))); await p.context().close();
  }
  const r = await Promise.all([0, 1, 2].map(run)); console.log(JSON.stringify(r)); A(r.every(x => x.seen > 10 && x.most > 1)); A.deepEqual(r.map(x => x.bad), [{}, {}, {}], '금테가 잘못 남음'); A.deepEqual(errs, []); console.log('금테 통과'); process.exit(0);
})().catch(e => { console.error(e.message); process.exit(1); });
