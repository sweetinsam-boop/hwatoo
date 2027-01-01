/* 음성채팅: 폰끼리 직접 잇는다(WebRTC). 연결에 필요한 쪽지만 게임과 같은 암호화 통로로 주고받고, 말소리는 중계 서버를 거치지 않는다.
   shortcut: 말소리 중계(TURN) 서버가 없어 통신망에 따라 안 이어질 수 있다. 자주 안 되면 ICE에 TURN을 더한다 */
(function () {
'use strict';
const ICE = [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }]; // 내 바깥 주소를 알려 주는 공개 서버
const peers = new Map(); // pid -> {muted, heard, pc, tx, at, n, tries, audio}
let io = null, on = false, mic = null, deaf = false, beat = null, starting = false; // on인데 mic이 없으면 듣기만 한다
const say = (k, to, x) => io && io.send({ t: 'r', k, to, name: io.name(), ...x });
const hi = to => on && say('hi', to, { muted: !mic });
const up = p => !!p.pc && p.pc.connectionState === 'connected';
const alive = p => up(p) || (!!p.pc && !['failed', 'closed'].includes(p.pc.connectionState) && Date.now() - p.at < 15000);
const change = () => V.onchange();
function hang(p) { if (p.pc) { p.pc.onconnectionstatechange = p.pc.ontrack = null; p.pc.close(); p.pc = p.tx = null; } if (p.audio) { p.audio.srcObject = null; p.audio = null; } }
function drop(id) { const p = peers.get(id); if (p) { hang(p); peers.delete(id); change(); } }
// 사파리는 마이크가 꺼져 있으면 누르기 전에는 소리를 못 내게 하므로 다음에 누를 때 다시 튼다
const play = p => p.audio && p.audio.play().catch(() => addEventListener('pointerup', () => play(p), { once: true }));
const feed = p => p.tx && p.tx.sender.replaceTrack(mic).catch(() => {});
async function listen() { // 마이크 허락을 못 받으면 까닭(error.name)을 던진다
  if (mic || starting) return; starting = true; let t;
  try { t = (await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } })).getAudioTracks()[0]; } finally { starting = false; }
  if (!io) return t.stop(); // 기다리는 사이 방을 나간 경우
  mic = t; on = true; t.onended = () => V.mute(true); // 전화가 오는 등 폰이 마이크를 거둬 간 경우
  peers.forEach(feed); hi(); change();
}
function dial(p) {
  hang(p); const pc = p.pc = new RTCPeerConnection({ iceServers: ICE }); p.at = Date.now(); p.tries = (p.tries || 0) + 1;
  pc.ontrack = e => { const a = p.audio = new Audio(); a.autoplay = true; a.muted = deaf; a.setAttribute('playsinline', ''); a.srcObject = e.streams[0] || new MediaStream([e.track]); play(p); };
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
const quiet = () => { if (mic) { mic.onended = null; mic.stop(); mic = null; } };
const V = window.Voice = {
  onchange() {}, get on() { return on; }, get muted() { return !mic; }, get deaf() { return deaf; }, can: !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.RTCPeerConnection),
  // {send, me, name(), allowed(pid)}: 방에 앉은 사람하고만 잇는다
  bind(x) { V.unbind(); io = x; beat = setInterval(() => { for (const [id, p] of peers) if (Date.now() - p.heard > 14000) drop(id); hi(); }, 4000); },
  unbind() { V.stop(); clearInterval(beat); for (const id of [...peers.keys()]) drop(id); io = null; },
  start() { if (!on) deaf = false; return listen(); },
  stop() { if (!on) return; say('bye'); on = false; quiet(); for (const p of peers.values()) { hang(p); p.tries = 0; } change(); },
  // 마이크를 끄면 폰에 돌려준다: 쥐고 있으면 아이폰이 통화 중으로 보아 음량을 끝까지 줄일 수 없다
  mute(x) { if (!on) return; if (!x) return listen(); quiet(); peers.forEach(p => { feed(p); play(p); }); hi(); change(); },
  hush(x) { deaf = x; peers.forEach(p => { if (p.audio) p.audio.muted = x; }); change(); },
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
