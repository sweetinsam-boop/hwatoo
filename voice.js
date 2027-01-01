/* 음성채팅: 폰끼리 직접 잇는다(WebRTC). 연결에 필요한 쪽지만 게임과 같은 암호화 통로로 주고받고, 말소리는 중계 서버를 거치지 않는다.
   shortcut: 말소리 중계(TURN) 서버가 없어 통신망에 따라 안 이어질 수 있다. 자주 안 되면 ICE에 TURN을 더한다 */
(function () {
'use strict';
const ICE = [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }]; // 내 바깥 주소를 알려 주는 공개 서버
const peers = new Map(); // pid -> {muted, heard, pc, tx, at, n, tries, audio, amp}
let io = null, on = false, mic = null, sent = null, tune = null, deaf = false, vol = 1, beat = null, starting = false; // on인데 mic이 없으면 듣기만 한다
const say = (k, to, x) => io && io.send({ t: 'r', k, to, name: io.name(), ...x });
const hi = to => on && say('hi', to, { muted: !mic });
const up = p => !!p.pc && p.pc.connectionState === 'connected';
const alive = p => up(p) || (!!p.pc && !['failed', 'closed'].includes(p.pc.connectionState) && Date.now() - p.at < 15000);
const change = () => V.onchange();
function hang(p) { if (p.pc) { p.pc.onconnectionstatechange = p.pc.ontrack = null; p.pc.close(); p.pc = p.tx = null; } if (p.amp) { p.amp.src.disconnect(); p.amp.disconnect(); p.amp = null; } if (p.audio) { p.audio.srcObject = null; p.audio = null; } }
function drop(id) { const p = peers.get(id); if (p) { hang(p); peers.delete(id); change(); } }
// 들리는 크기. 아이폰은 <audio>의 volume을 바꿀 수 없어(늘 1) 소리 처리로 줄인다. 처리를 못 쓰면 원래 크기로라도 들리게 둔다
function loud(p) {
  const a = p.audio, ac = Sound.ac; if (!a) return; a.volume = vol;
  if (p.amp && p.amp.context !== ac) { p.amp.src.disconnect(); p.amp.disconnect(); p.amp = null; } // 소리 처리를 새로 만든 경우
  if (!p.amp && vol < 1 && a.volume === 1 && ac) { const s = ac.createMediaStreamSource(a.srcObject); p.amp = ac.createGain(); p.amp.src = s; s.connect(p.amp).connect(ac.destination); ac.addEventListener('statechange', () => p.audio === a && loud(p)); }
  const amp = p.amp && vol < 1 && ac.state === 'running'; if (p.amp) p.amp.gain.value = amp && !deaf ? vol : 0; a.muted = deaf || !vol || !!amp;
}
// 사파리는 마이크가 꺼져 있으면 누르기 전에는 소리를 못 내게 하므로 다음에 누를 때 다시 튼다
const play = p => p.audio && p.audio.play().catch(() => addEventListener('pointerup', () => play(p), { once: true }));
const feed = p => p.tx && p.tx.sender.replaceTrack(sent).catch(() => {});
// 지금 들려오는 상대 목소리의 크기(0~1). 브라우저가 알려 주지 않으면 0
const incoming = () => { let m = 0; for (const p of peers.values()) { const r = p.tx && p.tx.receiver; if (r && r.getSynchronizationSources) for (const x of r.getSynchronizationSources()) if (x.timestamp !== p.last) { p.last = x.timestamp; m = Math.max(m, x.audioLevel || 0); } } return m; }; // 멈춘 소리의 옛 값은 버린다
// 마이크 감도를 저절로 맞춘다. 내 목소리 크기(top)를 익혀, 그보다 한참 작은 옆사람 소리와 새어 든 소리는 보내지 않고,
// 작은 목소리는 키우고 큰 목소리는 줄인다. 같은 높이의 소리가 이어지면 하울링으로 보고 잠깐 끊은 뒤 감도를 낮춘다
function leveler(ac, track) {
  const src = ac.createMediaStreamSource(new MediaStream([track])), ear = ac.createAnalyser(), amp = ac.createGain(), lim = ac.createDynamicsCompressor(), dst = ac.createMediaStreamDestination(), late = ac.createDelay(); late.delayTime.value = .06; // 첫마디가 잘리지 않게 판단할 틈을 둔다
  ear.smoothingTimeConstant = 0; lim.threshold.value = -12; lim.ratio.value = 12; lim.attack.value = .003; amp.gain.value = 0; src.connect(ear); src.connect(late).connect(amp).connect(lim).connect(dst);
  const d = new Float32Array(ear.fftSize), f = new Float32Array(ear.frequencyBinCount); let top = .03, cap = 4, other = 0, open = 0, cut = 0, pitch = -9, same = 0;
  const t = setInterval(() => {
    const now = Date.now(); ear.getFloatTimeDomainData(d); let s = 0; for (const x of d) s += x * x; const r = Math.sqrt(s / d.length);
    if (incoming() > .02) other = now; const busy = now - other < 400;
    if (r > top) top += (r - top) * .06; else if (!busy) top = Math.max(.01, top * .9943); // 탁 치는 소리에는 덜 따라가고, 조용하면 6초에 반씩 잊는다
    if (r > top * (busy ? .6 : .25)) open = now; cap = Math.min(4, cap * 1.002);
    ear.getFloatFrequencyData(f); let k = 0, sum = 0; for (let i = 0; i < f.length; i++) { if (f[i] > f[k]) k = i; sum += Math.max(f[i], -140); }
    same = r > .02 && f[k] - sum / f.length > 30 && Math.abs(k - pitch) < 2 ? same + 1 : 0; pitch = k;
    if (same > 16) { cut = now + 1500; cap = Math.max(.2, Math.min(cap, .08 / top) * .5); same = 0; V.onhowl(); }
    amp.gain.setTargetAtTime(now < cut || now - open > 250 ? 0 : Math.min(cap, Math.max(.2, .08 / top)), ac.currentTime, .015);
  }, 50);
  // 소리 처리가 멈추면(전화, 시리 등) 마이크 소리를 그대로 보내 말이 끊기지 않게 한다
  const pick = () => { const x = ac.state === 'running' ? dst.stream.getAudioTracks()[0] : track; if (sent !== x) { sent = x; peers.forEach(feed); } if (ac.state !== 'running' && ac.state !== 'closed') ac.resume().catch(() => {}); };
  ac.onstatechange = pick; addEventListener('pointerup', pick); pick(); // 누르기 전에는 소리 처리를 막는 브라우저가 있어 누를 때 다시 해 본다
  return () => { clearInterval(t); ac.onstatechange = null; removeEventListener('pointerup', pick); ac.close().catch(() => {}); };
}
async function listen() { // 마이크 허락을 못 받으면 까닭(error.name)을 던진다
  if (mic || starting) return; starting = true; let t; const C = window.AudioContext || window.webkitAudioContext, ac = C && new C(); // 누른 순간에 만들어야 사파리가 돌려 준다
  try { t = (await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: false } })).getAudioTracks()[0]; } finally { starting = false; if (!t && ac) ac.close(); }
  if (!io) { if (ac) ac.close(); return t.stop(); } // 기다리는 사이 방을 나간 경우
  mic = sent = t; on = true; try { tune = ac && leveler(ac, t); } catch (e) { sent = t; } t.onended = () => V.mute(true); // 전화가 오는 등 폰이 마이크를 거둬 간 경우
  peers.forEach(feed); hi(); change();
}
function dial(p) {
  hang(p); const pc = p.pc = new RTCPeerConnection({ iceServers: ICE }); p.at = Date.now(); p.tries = (p.tries || 0) + 1;
  pc.ontrack = e => { const a = p.audio = new Audio(); a.autoplay = true;  a.setAttribute('playsinline', ''); a.srcObject = e.streams[0] || new MediaStream([e.track]); loud(p); play(p); };
  pc.onconnectionstatechange = () => { if (up(p)) p.tries = 0; change(); };
  return pc;
}
// 주소 후보를 다 모은 뒤 한 번에 보낸다: 쪽지가 빠져도 다음 신호에서 처음부터 다시 하면 된다
const gathered = pc => new Promise(r => { if (pc.iceGatheringState === 'complete') return r(); const t = setTimeout(r, 2500); pc.addEventListener('icegatheringstatechange', () => { if (pc.iceGatheringState === 'complete') { clearTimeout(t); r(); } }); });
async function offer(id, p) {
  const pc = dial(p), n = p.n = Math.random().toString(36).slice(2); p.tx = pc.addTransceiver('audio'); feed(p); change();
  await pc.setLocalDescription(await pc.createOffer()); await gathered(pc);
  if (p.pc === pc) say('offer', id, { n, sdp: pc.localDescription.sdp });
}
async function answer(id, p, m) {
  const pc = dial(p); change();
  await pc.setRemoteDescription({ type: 'offer', sdp: m.sdp }); if (p.pc !== pc) return; p.tx = pc.getTransceivers()[0]; p.tx.direction = 'sendrecv'; feed(p); await pc.setLocalDescription(await pc.createAnswer()); await gathered(pc);
  if (p.pc === pc) say('answer', id, { n: m.n, sdp: pc.localDescription.sdp });
}
const quiet = () => { if (mic) { mic.onended = null; mic.stop(); if (tune) tune(); mic = sent = tune = null; } };
const V = window.Voice = {
  onchange() {}, onhowl() {}, get on() { return on; }, get muted() { return !mic; }, get deaf() { return deaf; }, can: !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.RTCPeerConnection),
  // {send, me, name(), allowed(pid)}: 방에 앉은 사람하고만 잇는다
  bind(x) { V.unbind(); io = x; beat = setInterval(() => { for (const [id, p] of peers) if (Date.now() - p.heard > 14000) drop(id); hi(); }, 4000); },
  unbind() { V.stop(); clearInterval(beat); for (const id of [...peers.keys()]) drop(id); io = null; },
  start() { if (!on) deaf = false; return listen(); },
  stop() { if (!on) return; say('bye'); on = false; quiet(); for (const p of peers.values()) { hang(p); p.tries = 0; } change(); },
  // 마이크를 끄면 폰에 돌려준다: 쥐고 있으면 아이폰이 통화 중으로 보아 음량을 끝까지 줄일 수 없다
  mute(x) { if (!on) return; if (!x) return listen(); quiet(); peers.forEach(p => { feed(p); play(p); }); hi(); change(); },
  hush(x) { deaf = x; peers.forEach(loud); change(); },
  get vol() { return vol; }, set vol(x) { vol = x; peers.forEach(loud); },
  // 그 사람의 음성 상태: '' 안 켬, 'call' 켜고 기다림, 'try' 잇는 중, 'fail' 잘 안 이어짐, 'mute' 마이크 끔, 'on'
  state(id) { const p = peers.get(id); return !p ? '' : !on ? 'call' : up(p) ? p.muted ? 'mute' : 'on' : p.tries > 2 ? 'fail' : 'try'; },
  got(m) {
    if (!io || (m.to && m.to !== io.me) || !io.allowed(m.from)) return;
    if (m.k === 'bye') return drop(m.from);
    let p = peers.get(m.from); const first = !p; if (first) peers.set(m.from, p = { tries: 0 });
    p.heard = Date.now();
    if (m.k === 'hi') {
      const was = p.muted; p.muted = !!m.muted; if (first || was !== p.muted) change();
      if (!on || alive(p)) return;
      if (io.me < m.from) offer(m.from, p).catch(() => {}); else if (!m.to) hi(m.from); // 번호가 앞선 쪽이 건다
    } else if (m.k === 'offer' && on) answer(m.from, p, m).catch(() => {});
    else if (m.k === 'answer' && p.pc && p.n === m.n && p.pc.signalingState === 'have-local-offer') p.pc.setRemoteDescription({ type: 'answer', sdp: m.sdp }).catch(() => {});
  },
};
})();
