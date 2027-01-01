// 음성채팅: 가짜 마이크의 소리가 상대 창에 실제로 닿는지, 음소거와 끄기, 셋이 서로 이어지는지: node tests/test_voice.js [사진 폴더]
const A = require('assert'), rig = require('./rig.js'), { wait } = rig;
(async () => {
  const { open, shot, errs, url } = await rig({ reducedMotion: 'reduce' });
  const spy = p => p.addInitScript(() => { window.pcs = []; const R = window.RTCPeerConnection; window.RTCPeerConnection = class extends R { constructor(...a) { super(...a); pcs.push(this); } }; window.auds = []; const U = window.Audio; window.Audio = function () { const a = new U(); auds.push(a); return a; }; window.mics = []; const g = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices); navigator.mediaDevices.getUserMedia = async c => { const s = await g(c); mics.push(...s.getTracks()); return s; }; });
  const energy = p => p.evaluate(async () => { const o = []; for (const c of pcs) if (c.connectionState === 'connected') for (const s of (await c.getStats()).values()) if (s.type === 'inbound-rtp' && s.kind === 'audio') o.push(s.totalAudioEnergy || 0); return o; });
  const heard = async (p, n) => { const a = await energy(p); await wait(2500); const b = await energy(p); A.equal(b.length, n, '이어진 사람 수'); return b.map((x, i) => x - (a[i] || 0)); };
  // 마이크를 가짜 목소리로 바꾼다. vol로 크기를, tone으로 끊기지 않는 소리(하울링)를 정한다
  const fake = (p, v) => p.evaluate(v => { navigator.mediaDevices.getUserMedia = async () => {
    const c = new AudioContext(), o = c.createOscillator(), g = c.createGain(), d = c.createMediaStreamDestination(); o.frequency.value = 300; g.gain.value = 0; window.vol = v; window.tone = false;
    setInterval(() => g.gain.setTargetAtTime(window.tone || Date.now() % 600 < 400 ? window.vol : 0, c.currentTime, .005), 20); o.connect(g).connect(d); o.start(); if (window.mics) mics.push(...d.stream.getTracks()); return d.stream; }; }, v);
  const sit = async (names, mode) => {
    const X = await open('방장', url); await spy(X); await X.reload(); await X.fill('input', names[0]); if (mode) await X.click('text=' + mode); await X.click('text=칠 방 만들기'); const link = await X.textContent('.link'), P = [X];
    for (const n of names.slice(1)) { const p = await open(n, link, { width: 360, height: 640 }); await spy(p); await p.reload(); await p.fill('input', n); await p.click('text=들어가서 치기'); P.push(p); }
    for (const p of P) await p.waitForSelector('#start', { state: 'hidden', timeout: 20000 }); for (const p of P) await fake(p, .5); return [P, link];
  };
  const tags = (p, n) => p.waitForFunction(n => [...document.querySelectorAll('#barOpp .tags span, #barOpp2 .tags span')].filter(x => x.textContent === '음성').length === n, n, { timeout: 20000 });
  const two = async () => {
    const [[X, Y], link] = await sit(['영한', '지은']); await X.click('#voiceBtn'); await Y.waitForSelector('text=음성채팅을 켰어요'); await shot(Y, '음성-상대가-켬'); A.deepEqual(await energy(Y), [], '켜지 않으면 이어지지 않음');
    // 링크만 가진 다른 사람은 음성에 못 끼어든다
    const Z = await open('남', link); await Z.evaluate(async () => { const n = await Net(location.hash.slice(1), 'zzz', m => { if (m.t === 'r' && m.to === 'zzz') window.leak = 1; }, () => {}); setInterval(() => n.send({ t: 'r', k: 'hi', name: '남' }), 300); });
    await Y.click('#voiceBtn'); for (const p of [X, Y]) await tags(p, 1); await shot(X, '음성-연결');
    for (const p of [X, Y]) A((await heard(p, 1))[0] > 1e-4, '소리가 닿지 않음'); A.equal(await Z.evaluate(() => window.leak), undefined); A.equal(await X.evaluate(() => pcs.length), 1);
    await Y.click('#voiceBtn'); await X.waitForSelector('text="음성 끔"'); await wait(500); A.deepEqual(await Y.evaluate(() => mics.map(t => t.readyState)), ['ended'], '마이크를 껐으면 폰에 돌려줌'); await Y.waitForSelector('text=상대 소리는 계속 들려요'); await shot(Y, '음성-내-마이크-끔'); const left = await heard(X, 1); if (left[0] >= 1e-6) console.log('남은 소리', left[0]); A(left[0] < 1e-6 || (await heard(X, 1))[0] < 1e-6, '마이크를 껐는데 소리가 계속 감'); // 이미 보낸 소리의 꼬리는 봐준다 A((await heard(Y, 1))[0] > 1e-4);
    await Y.click('#voiceBtn'); await tags(X, 1); A((await heard(X, 1))[0] > 1e-4, '마이크를 다시 켰는데 안 들림'); for (let i = 0; i < 30 && !(await X.$('#dlg[open] #voiceState')); i++) { await X.click('#menuBtn', { timeout: 300 }).catch(() => {}); await wait(150); }
    await X.waitForSelector('text=지은: 연결됨'); await X.click('text=상대 소리 끄기'); await shot(X, '음성-메뉴'); const off = () => X.evaluate(() => auds.at(-1).muted); A.equal(await off(), true); await X.click('text=상대 소리 켜기'); A.equal(await off(), false); // 음량 막대. 아이폰처럼 <audio>의 크기를 못 바꾸는 곳에서는 소리 처리로 줄인다
    const slide = (t, v) => X.locator('label', { hasText: t }).locator('input').evaluate((i, v) => { i.value = v; i.oninput(); i.onchange(); }, v), last = () => X.evaluate(() => { const a = auds.at(-1); return [a.volume, a.muted]; });
    await slide('상대 목소리 크기', 30); A.deepEqual(await last(), [.3, false]); await X.evaluate(() => { auds.at(-1).volume = 1; Object.defineProperty(auds.at(-1), 'volume', { get: () => 1, set() {} }); });
    await X.waitForFunction(() => Sound.ac.state === 'running'); await slide('상대 목소리 크기', 40); A.deepEqual(await last(), [1, true]); await slide('상대 목소리 크기', 100); A.deepEqual(await last(), [1, false]); await slide('효과음 크기', 50); A.equal(await X.evaluate(() => Sound.vol), .5);
    A.equal(await X.evaluate(() => JSON.parse(localStorage.getItem(Object.keys(localStorage).find(k => /sound/.test(k)))).vol), .5); await shot(X, '음성-음량');
    await X.click('text=음성채팅 끄기'); await tags(Y, 0); A.deepEqual(await energy(Y), []);
    await X.click('text=음성채팅 켜기'); await tags(Y, 1); // 다시 켜면 다시 이어진다
    await X.reload(); await fake(X, .5); await X.click('text=방 다시 열기'); await tags(Y, 0); await Y.click('#voiceBtn'); await X.click('#voiceBtn'); await tags(Y, 1); await X.waitForSelector('text="음성 끔"'); A((await heard(Y, 1))[0] > 1e-4, '듣기만 하는 사람에게도 이어져야 함'); await Y.click('#voiceBtn'); await tags(X, 1); A((await heard(X, 1))[0] > 1e-4); // 새로 고친 뒤에도
  };
  const three = async () => { const [P] = await sit(['하나', '두리', '세찌'], '셋이 고스톱'); for (const p of P) await p.click('#voiceBtn'); for (const p of P) await tags(p, 2); await shot(P[1], '음성-셋'); for (const e of await Promise.all(P.map(p => heard(p, 2)))) A(e.every(x => x > 1e-4), '셋이 서로 들려야 함'); };
  const denied = async () => { const [[X]] = await sit(['가', '나']); await X.evaluate(() => { navigator.mediaDevices.getUserMedia = () => Promise.reject(new DOMException('', 'NotAllowedError')); }); await X.click('#voiceBtn'); await X.waitForSelector('text=마이크가 막혀 있어요'); await shot(X, '음성-막힘'); await X.click('#dlg >> text=닫기'); };
  const level = async () => {
    const [[X, Y]] = await sit(['작게', '크게']); await fake(X, .03); await fake(Y, .8); const got = async p => (await heard(p, 1))[0];
    for (const p of [X, Y]) await p.click('#voiceBtn'); for (const p of [X, Y]) await tags(p, 1); await X.click('#voiceBtn'); await wait(3000);
    const loud = await got(X); await X.click('#voiceBtn'); await Y.click('#voiceBtn'); await wait(3000); const soft = await got(Y), r = Math.sqrt(loud / soft); A(r < 4 && r > .25, '목소리 크기가 맞춰지지 않음 ' + r);
    // 옆사람 소리: 내 목소리를 익힌 뒤 들어온 작은 소리는 걸러지고, 상대가 말하는 동안에는 더 세게 거른다
    await X.click('#voiceBtn'); await Y.click('#voiceBtn'); await wait(2500); await Y.evaluate(() => { vol = .12; }); await wait(700); const near = await got(X);
    await Y.evaluate(() => { vol = .8; }); await wait(1500); await Y.evaluate(() => { vol = .33; }); await wait(700); const alone = await got(X);
    await Y.evaluate(() => { vol = .8; }); await X.click('#voiceBtn'); await wait(2500); await Y.evaluate(() => { vol = .33; }); await wait(1200); const over = await got(X);
    // 하울링: 끊기지 않는 한 가지 소리
    await X.click('#voiceBtn'); await Y.evaluate(() => { vol = .8; tone = true; }); await Y.waitForSelector('text=하울링이 나서', { timeout: 8000 }); await shot(Y, '음성-하울링'); await wait(300); const howl = await got(X);
    console.log('크기 차이', r.toFixed(2), '큰 소리', loud, '옆사람', near, '혼자 작게', alone, '상대가 말할 때', over, '하울링', howl);
    A(near < loud * .03, '옆사람 소리가 감'); A(alone > loud * .03, '내 목소리까지 막힘'); A(over < alone * .2, '상대가 말할 때 새어 든 소리가 감'); A(howl < loud * .6, '하울링이 이어짐');
  };
  const all = await Promise.allSettled([two(), three(), denied(), level()]); for (const r of all) if (r.reason) console.error(r.reason.stack.slice(0, 500)); A(all.every(r => !r.reason)); A.deepEqual(errs, []); console.log('음성 통과'); process.exit(0);
})().catch(e => { console.error(e.message); process.exit(1); });
