// 세이클럽 룰로 치면서 일부러 연결을 끊고, 새로 고치고, 메뉴를 열어 둔다. 모든 폰의 화면이 방장의 판과 늘 같아지는지: node tests/test_chaos.js [사진 폴더]
const A = require('assert'), rig = require('./rig.js'), { wait } = rig;
(async () => {
  const { open, shot, errs, kick, url } = await rig({ reducedMotion: 'reduce' }), log = [];
  const play = async (names, mode, seconds) => {
    const X = await open(names[0], url); await X.fill('input', names[0]); if (mode) await X.click('text=' + mode); await X.click('text=세이클럽 룰'); await X.click('text=마이너스로 계속'); if (!mode) await shot(X, '룰-첫화면');
    await X.click('text=칠 방 만들기'); const link = await X.textContent('.link'), P = [X]; for (const n of names.slice(1)) { const p = await open(n, link, { width: 360, height: 640 }); await p.fill('input', n); await p.click('text=들어가서 치기'); P.push(p); }
    for (const p of P) await p.waitForSelector('#start', { state: 'hidden', timeout: 20000 });
    const st = () => X.evaluate(() => JSON.parse(localStorage['matgo:room:' + location.hash.slice(1)]).st), s0 = await st(); A(s0.rule.say && s0.rule.debt);
    const screen = p => p.evaluate(() => ({ cards: [...document.querySelectorAll('.card:not(.hid)')].map(c => c.dataset.where + c.dataset.c).sort().join(), money: [...document.querySelectorAll('.bar:not([hidden]) .sc small')].map(x => x.textContent).sort().join(), deck: document.querySelector('#deckN').textContent, goal: document.querySelector('#goal').hidden ? '' : document.querySelector('#goal').textContent, open: document.querySelector('#dlg').open && !!document.querySelector('#dlg #menu, #dlg .sw') }));
    const want = (s, me) => ({ cards: [...s.floor.map(c => 'floor' + c), ...s.p[me].hand.map(c => 'hand' + c), ...s.p.flatMap(P => P.cap.map(c => 'cap' + c))].sort().join(), money: s.money.filter((_, i) => i !== s.out).map(x => x.toLocaleString('ko-KR') + '원').sort().join(), deck: String(s.deck.length || '') });
    const agree = async () => { // 잠시 두면 모두 같은 판을 보고 있어야 한다
      for (const p of P) await p.evaluate(() => { const d = document.querySelector('#dlg'), b = [...d.querySelectorAll('button')].find(x => /^(닫기|취소|계속 치기|다른 패 고르기)$/.test(x.textContent)); if (d.open && b) b.click(); });
      let bad; for (let k = 0; k < 60; k++) { const s = await st(), now = await Promise.all(P.map(screen)); bad = P.map((_, i) => i).filter(i => { const w = want(s, i); return Object.keys(w).some(x => w[x] !== now[i][x]) || !now[i].goal.includes(s.mission ? s.mission.name : '') || !s.mission !== !now[i].goal; }); if (!bad.length && (await st()).v === s.v) return s; await wait(250); }
      const s = await st(); for (const i of bad) console.log(names[i], JSON.stringify(want(s, i)), JSON.stringify(await screen(P[i])), s.phase, await P[i].evaluate(() => document.querySelector('#dlg').open && document.querySelector('#dlg').textContent)); A.fail('화면이 방장의 판과 다름: ' + bad.map(i => names[i]));
    };
    let n = 0, games = 0, last = s0.game, seen = {}, still = Date.now(), v0 = 0; const end = Date.now() + seconds * 1000;
    while (Date.now() < end) {
      const s = await st(); if (s.v !== v0) { v0 = s.v; still = Date.now(); } A(Date.now() - still < 20000, '멈춤 ' + s.phase + ' ' + s.turn);
      if (s.game !== last) { games++; last = s.game; } for (const e of s.ev) seen[e.e === 'say' ? e.t : e.e] = 1;
      for (const p of s.phase === 'end' ? P : [P[s.turn]]) { const did = await p.evaluate(() => { const d = document.querySelector('#dlg'); if (d.open) { const b = [...d.querySelectorAll('button:not(:disabled):not(.line)')]; if (!b.length) return 0; b[Math.random() * b.length | 0].click(); return 1; }
        const c = [...document.querySelectorAll('.card[tabindex="0"]')]; if (!c.length) { const q = document.querySelector('#passBtn'); if (!q.hidden) { q.click(); return 1; } return 0; } const x = c.find(x => +x.dataset.c > 47) || c.find(x => x.classList.contains('can')) || c[0]; x.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); return +x.dataset.c > 47 ? 2 : 1; });
        if (did === 2) { await wait(250); await shot(p, '룰-보너스' + P.length); } if (did) n++; }
      if (n && n % 7 === 0) { n++; const i = Math.random() * P.length | 0, k = Math.random() * 4 | 0; seen['사고' + k] = (seen['사고' + k] || 0) + 1;
        if (k === 0) kick(); else if (k === 1) await P[i].reload(); else if (k === 2) { await P[i].click('#menuBtn', { timeout: 300 }).catch(() => {}); await wait(600); } else { await P[0].reload(); await P.at(-1).reload(); } }
      if (n % 12 === 5) { n++; const g = await agree(); if (g.mission) for (const [i, p] of P.entries()) { A((await screen(p)).goal.includes(g.mission.name)); await shot(p, `룰-미션${P.length}-${i}`); } }
      await wait(60);
    }
    await agree(); A.equal((await st()).money.reduce((a, b) => a + b), names.length * s0.rule.stake); log.push([names.length + '명', '한 일 ' + n, '판 ' + games, JSON.stringify(seen)].join(' ')); A(games, '끝난 판이 없음');
  };
  const r = await Promise.allSettled([play(['가', '나'], '', 75), play(['다', '라', '마'], '셋이 고스톱', 75), play(['바', '사', '아', '자'], '넷이 고스톱', 75)]); console.log(log.join('\n'));
  for (const x of r) if (x.reason) throw x.reason; A.deepEqual(errs.filter(e => !/requestfailed|\.webp|\.woff2|\?t=/.test(e)), []); console.log('험한 대국 통과'); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
