/* 효과음: 녹음 파일 없이 즉석에서 만든다. 패 치는 소리, 가야금 줄, 장구, 징. */
(function () {
'use strict';
let ac, out, noise, master, vol = 1;
const S = window.Sound = { on: true, voice: true, get ac() { return ac; }, get vol() { return vol; }, set vol(x) { vol = x; if (master) master.gain.value = x; } };
// 전화, 다른 앱, 마이크를 켜고 끄는 일로 소리가 멈추면 다음에 손을 뗄 때 되살린다(사파리는 누르는 순간이 아니라 떼는 순간에만 허락한다).
// 켜져 있다면서 시계가 멈춘 경우도 있어, 그때는 버리고 새로 만든다
let clock = -1, at = 0;
S.unlock = () => {
  if (ac && ac.state === 'running') { const now = Date.now(); if (now - at > 400) { if (ac.currentTime === clock) { ac.close().catch(() => {}); ac = null; for (const k in strings) delete strings[k]; clock = -1; } else { clock = ac.currentTime; at = now; } } }
  if (!ac) {
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
    ac = new C(); out = ac.createDynamicsCompressor(); out.threshold.value = -14; master = ac.createGain(); master.gain.value = vol; out.connect(master).connect(ac.destination);
    noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  if (ac.state !== 'running') ac.resume().catch(() => {});
  prime();
};
// 아이폰은 말소리를 내고 나면 효과음을 멈춘 채로 둘 때가 있다. 다음에 누를 때까지 기다리지 않고 되살려 본다
const revive = () => {
  const c = ac; if (!c) return Promise.resolve(); if (c.state !== 'running') return c.resume().catch(() => {});
  const t = c.currentTime; return new Promise(r => setTimeout(r, 150)).then(() => c === ac && c.state === 'running' && c.currentTime === t && c.suspend().then(() => c.resume())).catch(() => {}); // 켜져 있다면서 시계가 멈춘 경우
};
const ok = () => S.on && ac && ac.state === 'running';
function env(t, peak, dur, attack = .001) {
  const g = ac.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(peak, t + attack);
  g.gain.exponentialRampToValueAtTime(.0001, t + dur); g.connect(out); return g;
}
function hiss(t, type, f, q, peak, dur, f2) {
  const s = ac.createBufferSource(), b = ac.createBiquadFilter(); s.buffer = noise; s.loop = true;
  b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f, t); if (f2) b.frequency.exponentialRampToValueAtTime(f2, t + dur);
  s.connect(b).connect(env(t, peak, dur)); s.start(t, Math.random() * .5, dur + .02);
}
function tone(t, type, f, f2, peak, dur, attack) {
  const o = ac.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t);
  o.frequency.exponentialRampToValueAtTime(f2, t + dur); o.connect(env(t, peak, dur, attack)); o.start(t); o.stop(t + dur + .02);
}
const strings = {};
function pluck(t, f, peak = .5) { // 카플러스-스트롱 방식의 뜯는 줄
  let b = strings[f];
  if (!b) {
    const sr = ac.sampleRate, n = Math.round(sr / f), len = sr * 1.4 | 0, d = new Float32Array(len);
    for (let i = 0; i < len; i++) d[i] = i < n ? Math.random() * 2 - 1 : .996 * .5 * (d[i - n] + d[i - n + 1]);
    b = strings[f] = ac.createBuffer(1, len, sr); b.copyToChannel(d, 0);
  }
  const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; g.gain.value = peak; s.connect(g).connect(out); s.start(t);
}
const P = { a: 220, c: 261.6, d: 293.7, e: 329.6, g: 392, A: 440, C: 523.3, D: 587.3, E: 659.3 };
const tune = (s, gap, v) => [...s].forEach((n, i) => P[n] && pluck(ac.currentTime + .01 + i * gap, P[n], v));
function slap(t, v) { // 담요 위에 패를 내리치는 "착"
  hiss(t, 'highpass', 3500, .7, .9 * v, .035); hiss(t, 'bandpass', 1500, 1.2, 1.1 * v, .07);
  tone(t, 'sine', 190, 55, 1 * v, .13); hiss(t + .012, 'bandpass', 700, .8, .5 * v, .1);
}
function drum(t, v = 1) { tone(t, 'sine', 150, 62, v, .32); hiss(t, 'lowpass', 900, .7, .5 * v, .06); tone(t, 'triangle', 420, 300, .35 * v, .09); }
function gong(t, v = .4) { [[1, 1], [1.52, .5], [2.03, .45], [2.74, .3], [3.6, .15]].forEach(([r, a]) => tone(t, 'sine', 128 * r, 124 * r, v * a, 2.6 / r + .5, .02)); }
const bank = {
  tick: t => hiss(t, 'bandpass', 3200, 3, .25, .025),
  lift: t => hiss(t, 'bandpass', 900, 1, .3, .12, 2600),
  flip: t => { hiss(t, 'bandpass', 1400, 1.5, .4, .09, 4200); hiss(t + .09, 'highpass', 4000, 1, .25, .03); },
  slap: t => slap(t, .8),
  hit: t => { slap(t, 1); hiss(t + .02, 'highpass', 5000, 1, .4, .05); },
  take: (t, n) => { for (let i = 0; i < Math.min(n, 5); i++) hiss(t + i * .055, 'bandpass', 2000 + i * 300, 1.5, .4, .05); },
  deal: t => { for (let i = 0; i < 10; i++) hiss(t + i * .06, 'bandpass', 1800 + (i % 2) * 700, 1.3, .35, .045); },
  steal: t => { tone(t, 'triangle', 700, 260, .3, .16); hiss(t + .1, 'bandpass', 2400, 1, .4, .05); },
  good: () => tune('eAD', .08, .5), bad: () => tune('gdc', .13, .5),
  ask: () => tune('dA', .14, .4),
  boom: t => { // 터지는 "쾅", 이어지는 "우르르", 떨어지는 파편. 폰 스피커는 낮은 소리를 못 내서 중간 소리를 함께 채운다
    hiss(t, 'highpass', 2200, .7, 1.2, .07); hiss(t, 'lowpass', 5500, .7, 2, 1.5, 130); hiss(t, 'bandpass', 750, .6, 1.8, .8, 200); hiss(t + .2, 'lowpass', 1100, .7, .9, 2.2, 90);
    tone(t, 'sine', 150, 28, 1.3, .9); tone(t, 'triangle', 380, 48, .8, .35);
    for (let i = 0; i < 7; i++) hiss(t + .3 + i * .09 + Math.random() * .05, 'bandpass', 900 + Math.random() * 1800, 2, .35 - i * .04, .06);
  },
  set: t => { gong(t, .25); tune('aCDEA', .07, .5); for (let i = 0; i < 6; i++) tone(t + .1 + i * .05, 'sine', 1800 + i * 260, 1750 + i * 260, .12, .3); },
  coins: t => { for (let i = 0; i < 12; i++) { const f = 2100 + Math.random() * 1500; tone(t + i * .07, 'sine', f, f * .98, .22, .16); tone(t + i * .07, 'sine', f * 1.5, f * 1.48, .1, .1); } },
  shake: t => { for (let i = 0; i < 7; i++) hiss(t + i * .07, 'bandpass', 2600, 2, .45, .05); },
  go: (t, n) => { drum(t); drum(t + .22, .7); drum(t + .33); tune('deA' + (n > 2 ? 'DE' : ''), .11, .45); },
  win: t => { gong(t); drum(t); tune('deAgADE', .12, .5); }, lose: t => { gong(t, .3); tune('Agedca', .17, .4); },
  clap: t => { for (let i = 0; i < 26; i++) hiss(t + i * .05 + Math.random() * .04, 'bandpass', 1100 + Math.random() * 1300, 1.4, .3 + Math.random() * .35, .05); },
  join: () => tune('aeA', .1, .4), turn: () => tune('A', .1, .25),
};
S.play = (name, n) => {
  if (ok()) return bank[name](ac.currentTime + .005, n);
  const t = Date.now(); if (S.on && ac) revive().then(() => { if (ok() && Date.now() - t < 400) bank[name](ac.currentTime + .005, n); }); // 늦게 살아나면 지난 소리는 버린다
};
let talk = null; // 말이 끝나기 전에 치워지면 끝났다는 알림이 오지 않아 쥐고 있는다
let spoke = false; // 이 화면에서 말소리가 한 번이라도 시작됐는지
S.say = (text, loud = vol) => {
  if (!S.on || !S.voice || !window.speechSynthesis) return;
  const s = speechSynthesis, v = s.getVoices().find(v => /^ko/i.test(v.lang)); if (!v) return; // 한국어 음성이 없으면 말하지 않는다
  const u = talk = new SpeechSynthesisUtterance(text); u.onstart = () => { spoke = true; }; u.onend = u.onerror = revive; u.voice = v; u.lang = v.lang; u.rate = 1.15; u.volume = loud; u.pitch = 1.1;
  if (s.speaking || s.pending) s.cancel(); s.speak(u); // 말하는 중이 아닌데 cancel을 부르면 바로 이은 말이 먹히는 브라우저가 있다
};
// 사파리는 누른 순간에 한 번 말한 뒤에야 "뻑!"처럼 저절로 나오는 말을 허락한다. 첫 누름에 들리지 않게 한 번 말해 둔다
function prime() { if (!spoke && window.speechSynthesis && !speechSynthesis.speaking && !speechSynthesis.pending) S.say(' ', 0); }
S.buzz = ms => { if (S.on && navigator.vibrate) navigator.vibrate(ms); };
// 파일 없이 만든 소리가 실제로 나는지 시험에서 재 보려고 연다
S.render = async name => {
  const live = [ac, out, noise], C = new OfflineAudioContext(1, 44100 * 2, 44100);
  ac = C; out = C.createGain(); out.connect(C.destination); noise = C.createBuffer(1, 44100, 44100);
  const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  for (const k in strings) delete strings[k];
  bank[name](.005, 3); const b = await C.startRendering();
  [ac, out, noise] = live; for (const k in strings) delete strings[k];
  return b.getChannelData(0).reduce((m, x) => Math.max(m, Math.abs(x)), 0);
};
for (const t of ['pointerup', 'touchend', 'click', 'keydown']) addEventListener(t, () => S.unlock(), true);
S.names = Object.keys(bank);
})();
