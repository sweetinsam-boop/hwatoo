// 음성채팅: 가짜 마이크의 소리가 상대 창에 실제로 닿는지, 음소거와 끄기, 셋이 서로 이어지는지: node tests/test_voice.js [사진 폴더]
const A = require('assert'), rig = require('./rig.js'), { wait } = rig;
(async () => {
  const { open, shot, errs, url } = await rig({ reducedMotion: 'reduce' });
  const spy = p => p.addInitScript(() => { window.pcs = []; const R = window.RTCPeerConnection; window.RTCPeerConnection = class extends R { constructor(...a) { super(...a); pcs.push(this); } }; window.auds = []; const U = window.Audio; window.Audio = function () { const a = new U(); auds.push(a); return a; }; window.mics = []; const g = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices); navigator.mediaDevices.getUserMedia = async c => { const s = await g(c); mics.push(...s.getTracks()); return s; }; });
  const energy = p => p.evaluate(async () => { const o = []; for (const c of pcs) if (c.connectionState === 'connected') for (const s of (await c.getStats()).values()) if (s.type === 'inbound-rtp' && s.kind === 'audio') o.push(s.totalAudioEnergy || 0); return o; });
  const heard = async (p, n) => { const a = await energy(p); await wait(2500); const b = await energy(p); A.equal(b.length, n, '이어진 사람 수'); return b.map((x, i) => x - (a[i] || 0)); };
  const sit = async (names, mode) => {
    const X = await open('방장', url); await spy(X); await X.reload(); await X.fill('input', names[0]); if (mode) await X.click('text=' + mode); await X.click('text=칠 방 만들기'); const link = await X.textContent('.link'), P = [X];
    for (const n of names.slice(1)) { const p = await open(n, link, { width: 360, height: 640 }); await spy(p); await p.reload(); await p.fill('input', n); await p.click('text=들어가서 치기'); P.push(p); }
    for (const p of P) await p.waitForSelector('#start', { state: 'hidden', timeout: 20000 }); return [P, link];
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
    await X.waitForSelector('text=지은: 연결됨'); await X.click('text=상대 소리 끄기'); await shot(X, '음성-메뉴'); const off = () => X.evaluate(() => auds.at(-1).muted); A.equal(await off(), true); await X.click('text=상대 소리 켜기'); A.equal(await off(), false); await X.click('text=음성채팅 끄기'); await tags(Y, 0); A.deepEqual(await energy(Y), []);
    await X.click('text=음성채팅 켜기'); await tags(Y, 1); // 다시 켜면 다시 이어진다
    await X.reload(); await X.click('text=방 다시 열기'); await tags(Y, 0); await Y.click('#voiceBtn'); await X.click('#voiceBtn'); await tags(Y, 1); await X.waitForSelector('text="음성 끔"'); A((await heard(Y, 1))[0] > 1e-4, '듣기만 하는 사람에게도 이어져야 함'); await Y.click('#voiceBtn'); await tags(X, 1); A((await heard(X, 1))[0] > 1e-4); // 새로 고친 뒤에도
  };
  const three = async () => { const [P] = await sit(['하나', '두리', '세찌'], '셋이 고스톱'); for (const p of P) await p.click('#voiceBtn'); for (const p of P) await tags(p, 2); await shot(P[1], '음성-셋'); for (const e of await Promise.all(P.map(p => heard(p, 2)))) A(e.every(x => x > 1e-4), '셋이 서로 들려야 함'); };
  const denied = async () => { const [[X]] = await sit(['가', '나']); await X.evaluate(() => { navigator.mediaDevices.getUserMedia = () => Promise.reject(new DOMException('', 'NotAllowedError')); }); await X.click('#voiceBtn'); await X.waitForSelector('text=마이크가 막혀 있어요'); await shot(X, '음성-막힘'); await X.click('#dlg >> text=닫기'); };
  const all = await Promise.allSettled([two(), three(), denied()]); for (const r of all) if (r.reason) console.error(r.reason.stack.slice(0, 500)); A(all.every(r => !r.reason)); A.deepEqual(errs, []); console.log('음성 통과'); process.exit(0);
})().catch(e => { console.error(e.message); process.exit(1); });
