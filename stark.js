/* Modo Stark: controlar a Mente com as mãos pela webcam.
   A detecção das mãos (MediaPipe) roda no próprio aparelho; nenhuma imagem sai dele.
   Gestos: pinça e arraste = girar (cérebro) ou mover (rede); pinça rápida = abrir;
   pinça num ponto da rede e arraste = puxar o ponto; duas pinças = zoom; punho fechado = visão geral. */
(() => {
const A = window.menteAPI;
if (!A) return;
const MP = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.2.3';
const WURL = (document.currentScript && document.currentScript.src || 'stark.js').replace(/stark\.js/, 'stark-worker.js');
const MODEL = 'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task';

A.addText({
  'Modo Stark: controlar com as mãos': 'Stark mode: control with your hands',
  'Modo Stark': 'Stark mode',
  'Ligando a câmera…': 'Turning on the camera…',
  'Carregando a visão das mãos…': 'Loading hand tracking…',
  'Mostre a mão para a câmera': 'Show your hand to the camera',
  'Mão detectada': 'Hand detected',
  'Duas mãos': 'Two hands',
  'Girando': 'Rotating',
  'Movendo': 'Moving',
  'Puxando o ponto': 'Pulling the point',
  'Zoom': 'Zoom',
  '1 mão': '1 hand', '2 mãos': '2 hands',
  'Lendo uma mão (mais rápido). Toque para ler duas.': 'Reading one hand (faster). Tap to read two.',
  'Lendo duas mãos. Toque para ler só uma (mais rápido).': 'Reading two hands. Tap to read only one (faster).',
  'Lendo uma mão: mais rápido.': 'Reading one hand: faster.',
  'Lendo duas mãos: zoom com duas pinças e desmontar afastando as mãos.': 'Reading two hands: zoom with two pinches and take apart by spreading your hands.',
  'Mão aberta mais perto ou longe': 'Open hand closer or farther',
  '· zoom ou desmontar o corpo': '· zoom or take the body apart',
  'câmera': 'camera',
  'Luz baixa: a câmera está mandando poucos quadros. Acender a luz deixa tudo mais rápido.': 'Low light: the camera is sending few frames. Turning on a light makes everything faster.',
  'Desmontando': 'Taking apart',
  'Montando': 'Putting together',
  'Puxando a peça': 'Pulling the piece',
  'Encaixou': 'Snapped in',
  'Corpo montado': 'Body assembled',
  'Cabeça': 'Head',
  'Mãos abertas se afastando': 'Open hands moving apart',
  '· desmontar o corpo': '· take the body apart',
  'Visão geral': 'Overview',
  'Pinça e arraste': 'Pinch and drag',
  '· girar ou mover': '· rotate or move',
  'Pinça rápida': 'Quick pinch',
  '· abrir o projeto': '· open the project',
  'Duas pinças': 'Two pinches',
  '· afastar ou aproximar': '· zoom in or out',
  'Punho fechado': 'Closed fist',
  '· voltar à visão geral': '· back to the overview',
  'Modo Stark ligado. A câmera é processada só neste aparelho, nenhuma imagem sai daqui.': 'Stark mode on. The camera is processed only on this device, no image leaves it.',
  'Modo Stark desligado.': 'Stark mode off.',
  'A câmera não foi liberada no navegador.': "The camera wasn't allowed in the browser.",
  'Não achei uma câmera neste aparelho.': "I couldn't find a camera on this device.",
  'Este navegador não deixa usar a câmera aqui.': "This browser doesn't allow the camera here.",
  'Não consegui carregar a visão das mãos. Confira a internet e tente de novo.': "I couldn't load hand tracking. Check your internet and try again.",
});

const css = `
#zstark svg{width:19px;height:19px}
#zstark.busy{opacity:.6;pointer-events:none}
#zstark.on{border-color:var(--hi);color:var(--hi);box-shadow:0 0 14px rgba(95,208,255,.45)}
#stk{position:fixed;pointer-events:none;z-index:6;display:none}
body.stark #stk{display:block}
#stk canvas{position:absolute;inset:0;width:100%;height:100%}
#stk .scan{position:absolute;inset:0;background:repeating-linear-gradient(0deg,rgba(95,208,255,.035) 0 1px,transparent 1px 4px);box-shadow:inset 0 0 120px rgba(40,150,255,.16);animation:stkScan 7s linear infinite}
@keyframes stkScan{to{background-position:0 160px}}
#stk .cn{position:absolute;width:26px;height:26px;border:2px solid rgba(95,208,255,.55)}
#stk .cn.a{left:14px;top:14px;border-right:0;border-bottom:0}#stk .cn.b{right:14px;top:14px;border-left:0;border-bottom:0}
#stk .cn.c{left:14px;bottom:14px;border-right:0;border-top:0}#stk .cn.d{right:14px;bottom:14px;border-left:0;border-top:0}
#stkCam{position:absolute;left:18px;bottom:84px;width:184px;border:1px solid rgba(95,208,255,.5);border-radius:12px;overflow:hidden;background:rgba(4,8,16,.85);box-shadow:0 0 22px rgba(60,170,255,.25)}
#stkCam video{display:block;width:100%;aspect-ratio:4/3;object-fit:cover;transform:scaleX(-1);opacity:.55;filter:saturate(.3) brightness(1.1) hue-rotate(170deg)}
#stkCam .st{font:600 11px/1.2 Sora,Inter,sans-serif;letter-spacing:.08em;text-transform:uppercase;color:var(--hi);padding:7px 10px;display:flex;align-items:center;gap:7px}
#stkCam .hb{pointer-events:auto;position:absolute;top:6px;right:6px;font:600 10px/1 Sora,Inter,sans-serif;letter-spacing:.06em;text-transform:uppercase;color:var(--hi);background:rgba(4,10,20,.8);border:1px solid rgba(95,208,255,.5);border-radius:10px;padding:5px 8px;cursor:pointer}
#stkCam .hb:hover{background:rgba(95,208,255,.18)}
#stkCam .st i{width:7px;height:7px;border-radius:50%;background:var(--hi);box-shadow:0 0 8px var(--hi);animation:stkBlink 1.4s infinite}
@keyframes stkBlink{50%{opacity:.25}}
#stkHelp{position:absolute;left:50%;top:60px;transform:translateX(-50%);display:flex;gap:6px;flex-wrap:wrap;justify-content:center;max-width:min(94%,720px);transition:opacity .6s}
#stkHelp span{font:12px/1.3 Inter,sans-serif;color:var(--ink);background:rgba(6,12,24,.82);border:1px solid rgba(95,208,255,.35);border-radius:20px;padding:6px 11px}
#stkHelp b{color:var(--hi);font-weight:600}
#stkHelp.off{opacity:0}
#stkHelp .bd{display:none}body.stk-corpo #stkHelp .bd{display:inline}body.stk-uma #stkHelp .two{display:none}
#stkMsg{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);font:600 13px Sora,Inter,sans-serif;letter-spacing:.14em;text-transform:uppercase;color:var(--hi);text-shadow:0 0 12px rgba(95,208,255,.8);opacity:0;transition:opacity .4s}
#stkMsg.on{opacity:.9}
@media (max-width:700px){#stkCam{width:112px;left:10px;bottom:auto;top:58px}#stkHelp{top:auto;bottom:90px}#stk .cn{display:none}}
`;
document.head.insertAdjacentHTML('beforeend', `<style>${css}</style>`);

const hand = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 13V5.5a1.5 1.5 0 0 1 3 0V12M11 11.5V4a1.5 1.5 0 0 1 3 0v7.5M14 11.5V5.5a1.5 1.5 0 0 1 3 0V13M17 9.5a1.5 1.5 0 0 1 3 0V15a7 7 0 0 1-7 7h-1.2a7 7 0 0 1-5.4-2.6L3.6 16a1.6 1.6 0 0 1 2.4-2.1L8 16"/></svg>';
const zi = document.getElementById('zi');
if (!zi) return;
const btn = document.createElement('button');
btn.id = 'zstark'; btn.title = btn.ariaLabel = 'Modo Stark: controlar com as mãos';
btn.setAttribute('aria-label', btn.title); btn.setAttribute('aria-pressed', 'false');
btn.innerHTML = hand;
zi.before(btn);

const box = document.createElement('div');
box.id = 'stk';
box.innerHTML = `<div class="scan"></div><canvas></canvas><i class="cn a"></i><i class="cn b"></i><i class="cn c"></i><i class="cn d"></i>
<div id="stkHelp"><span><b>Pinça e arraste</b> · girar ou mover</span><span><b>Pinça rápida</b> · abrir o projeto</span><span><b>Mão aberta mais perto ou longe</b> · zoom ou desmontar o corpo</span><span class="two"><b>Duas pinças</b> · afastar ou aproximar</span><span><b>Punho fechado</b> · voltar à visão geral</span><span class="bd two"><b>Mãos abertas se afastando</b> · desmontar o corpo</span></div>
<div id="stkMsg"></div>
<div id="stkCam"><video playsinline muted></video><div class="st"><i></i><span>Modo Stark</span></div><button class="hb" type="button"></button></div>`;
document.body.appendChild(box);
const cv = box.querySelector('canvas'), g = cv.getContext('2d'), video = box.querySelector('video');
const hBtn = box.querySelector('#stkCam .hb');
const hLabel = () => { const n = handsWanted(); hBtn.textContent = T_(n === 1 ? '1 mão' : '2 mãos'); hBtn.title = T_(n === 1 ? 'Lendo uma mão (mais rápido). Toque para ler duas.' : 'Lendo duas mãos. Toque para ler só uma (mais rápido).'); };
hBtn.addEventListener('click', e => {
  e.stopPropagation();
  const n = handsWanted() === 1 ? 2 : 1;
  try { localStorage.setItem(HKEY, String(n)); localStorage.setItem(HKEY + '.fixo', '1'); } catch (er) {}
  hLabel(); toast(n === 1 ? 'Lendo uma mão: mais rápido.' : 'Lendo duas mãos: zoom com duas pinças e desmontar afastando as mãos.');
  DIAG.hands = n;
  if (landmarker && landmarker.setOptions) { const pr = landmarker.setOptions({ numHands: n }); pr && pr.catch && pr.catch(() => {}); }
  if (engine === 'worker' && W) useEngine('worker').catch(() => {});
});
const stTxt = box.querySelector('#stkCam .st span'), help = box.querySelector('#stkHelp'), msgEl = box.querySelector('#stkMsg');
const T_ = s => A.tr(s), toast = m => A.toast(m);

let on = false, landmarker = null, stream = null, raf = 0, vfc = 0, lastVT = -1, helpT = 0, msgT = 0, lastDraw = 0;
const PERF = { fps: 0, last: 0, shown: 0 };
const HD = {};
const PEND = { dx: 0, dy: 0, part: false, z: 0, zx: 0, zy: 0, e: 0 };
const CAM = { n: 0, t: 0, fps: 0 };
const S_ = { push: null, hands: [], cur: null, pinch: null, zoomD: 0, openD: 0, fist0: 0, fistDone: false, lost: 0, mode: '', coast: null, fx: null, fy: null };

/* Filtro "One Euro": parado fica firme (sem tremer), rápido fica solto (sem atraso). */
const oeA = (c, dt) => 1 / (1 + 1 / (2 * Math.PI * c * dt));
function oe(f, v, t) {
  if (f.x === null) { f.x = v; f.t = t; f.dx = 0; return v; }
  const dt = Math.max(.004, (t - f.t) / 1000); f.t = t;
  f.dx += ((v - f.x) / dt - f.dx) * oeA(1, dt);
  f.x += (v - f.x) * oeA(1.6 + .025 * Math.abs(f.dx), dt);
  return f.x;
}
const newOE = () => ({ x: null, t: 0, dx: 0 });

/* ---------- geometria da mão ---------- */
const ASP = () => (video.videoWidth && video.videoHeight ? video.videoWidth / video.videoHeight : 4 / 3);
const d2 = (a, b) => Math.hypot((a.x - b.x) * ASP(), a.y - b.y);
const MARGIN = .12;
const area = () => A.area();
// Modo realidade aumentada (A.coverMap): a imagem da câmera cobre a tela, e os pontos da mão seguem a mesma
// escala, então a mão desenhada fica em cima da mão de verdade no vídeo.
const COVZ = 1.12;
function camBox(r) {
  r = r || area();
  const vw = video.videoWidth || 640, vh = video.videoHeight || 480, sc = Math.max(r.width / vw, r.height / vh) * COVZ;
  return { w: vw * sc, h: vh * sc, left: (r.width - vw * sc) / 2, top: (r.height - vh * sc) / 2 };
}
function toPx(p, clamp, r) {
  r = r || area();
  if (A.coverMap) {
    const b = camBox(r); let x = b.left + (1 - p.x) * b.w, y = b.top + p.y * b.h;
    if (clamp) { x = Math.min(r.width, Math.max(0, x)); y = Math.min(r.height, Math.max(0, y)); }
    return { x, y };
  }
  let u = ((1 - p.x) - MARGIN) / (1 - 2 * MARGIN), v = (p.y - MARGIN) / (1 - 2 * MARGIN);
  if (clamp) { u = Math.min(1, Math.max(0, u)); v = Math.min(1, Math.max(0, v)); }
  return { x: u * r.width, y: v * r.height };
}
function feat(lm, prev) {
  const size = d2(lm[0], lm[9]) || 1e-3;
  const ext = [[8, 6], [12, 10], [16, 14], [20, 18]].filter(([t, p]) => d2(lm[0], lm[t]) > d2(lm[0], lm[p]) * 1.12).length;
  const pr = d2(lm[4], lm[8]) / size, reach = d2(lm[0], lm[8]) / size;
  const was = prev && prev.pinch;
  const pinch = reach > .95 && (was ? pr < .55 : pr < .38);
  const fist = !pinch && ext === 0 && reach < .95;
  const mid = { x: (lm[4].x + lm[8].x) / 2, y: (lm[4].y + lm[8].y) / 2 };
  return { lm, size, ext, pinch, fist, mid };
}

/* ---------- ações na Mente (pela ponte do app.js) ---------- */
function overview() { flash(A.overview() ? 'Corpo montado' : 'Visão geral'); }
function flash(s) { msgEl.textContent = T_(s); msgEl.classList.add('on'); clearTimeout(msgT); msgT = setTimeout(() => msgEl.classList.remove('on'), 900); }
function releaseNode(p) { if (p && p.node) { A.release(p.node); p.node = null; } if (p && p.part >= 0) { A.releasePart(); p.part = -1; } }

/* ---------- interpretação dos gestos (uma chamada por quadro da câmera) ---------- */
function feed(list, now) {
  now = now ?? performance.now();
  const r = area(), prev = S_.hands;
  const hands = list.map((h, i) => feat(h.lm, prev.find(o => o.side === h.side) || prev[i]));
  hands.forEach((h, i) => { h.side = list[i].side || 'h' + i; h.px = toPx(h.mid, true, r); });
  S_.hands = hands;
  if (A.screen !== 'mente') return;

  if (!hands.length) {
    if (S_.pinch) { releaseNode(S_.pinch); S_.pinch = null; }
    if (!S_.lost) S_.lost = now;
    S_.palms = null;
    if (now - S_.lost > 400) { S_.cur = null; S_.fx = S_.fy = null; S_.zoomD = 0; S_.mode = ''; }
    status(hands.length);
    return;
  }
  S_.lost = 0;
  const primary = hands.find(h => S_.pinch && h.side === S_.pinch.side) || hands.find(h => h.pinch) || hands[0];

  // Cursor suavizado (One Euro).
  const tgt = primary.px;
  if (!S_.fx) { S_.fx = newOE(); S_.fy = newOE(); }
  S_.cur = { x: oe(S_.fx, tgt.x, now), y: oe(S_.fy, tgt.y, now) };
  const cx = S_.cur.x, cy = S_.cur.y;

  // Duas pinças: zoom.
  const pinched = hands.filter(h => h.pinch);
  if (pinched.length >= 2) {
    const [a, b] = pinched, d = Math.hypot(a.px.x - b.px.x, a.px.y - b.px.y);
    if (S_.pinch) { releaseNode(S_.pinch); S_.pinch.zoomed = true; }
    S_.coast = null;
    if (S_.zoomD) { PEND.z += 1.3 * Math.log(d / S_.zoomD); PEND.zx = (a.px.x + b.px.x) / 2; PEND.zy = (a.px.y + b.px.y) / 2; }
    S_.zoomD = d; S_.mode = 'Zoom'; status(hands.length); return;
  }
  S_.zoomD = 0;

  // Duas mãos abertas (visão Sistema nervoso): afastar desmonta o corpo, aproximar monta.
  const opens = hands.filter(h => !h.pinch && !h.fist && h.ext >= 3);
  if (opens.length >= 2 && A.body() && !S_.pinch) {
    const [a, b] = opens, pa = toPx(a.lm[9], true, r), pb = toPx(b.lm[9], true, r), d = Math.hypot(pa.x - pb.x, pa.y - pb.y);
    S_.coast = null;
    if (d < r.width * .1) { if (A.exploded() > .02 || S_.openD) { PEND.e = 0; A.explode(-2); } S_.mode = 'Montando'; }
    else if (S_.openD) { const dd = d - S_.openD; if (Math.abs(dd) > 1) { PEND.e += dd / (r.width * .42); S_.mode = dd > 0 ? 'Desmontando' : 'Montando'; } }
    S_.openD = d; S_.palms = [pa, pb]; S_.cur = { x: (pa.x + pb.x) / 2, y: (pa.y + pb.y) / 2 }; S_.fx = S_.fy = null;
    status(hands.length); return;
  }
  S_.openD = 0; S_.palms = null;

  // Mão aberta aproximando/afastando da câmera: zoom (cérebro e rede) ou desmontar/montar (sistema nervoso).
  if (hands.length === 1 && !S_.pinch && !primary.pinch && !primary.fist && primary.ext >= 4) {
    const sz = primary.size;
    if (!S_.push) S_.push = { s: sz, t: now, sum: 0, live: false };
    else {
      const ds = Math.log(sz / S_.push.s); S_.push.s = sz;
      if (Math.abs(ds) < .25) {                       // ignora saltos da detecção
        S_.push.sum += ds;
        if (!S_.push.live && Math.abs(S_.push.sum) > .07 && now - S_.push.t > 200) S_.push.live = true;
        if (S_.push.live && Math.abs(ds) > .004) {
          if (A.body()) { PEND.e += ds * 2.4; S_.mode = ds > 0 ? 'Desmontando' : 'Montando'; }
          else { PEND.z += ds * 1.8; PEND.zx = S_.cur ? S_.cur.x : r.width / 2; PEND.zy = S_.cur ? S_.cur.y : r.height / 2; S_.mode = 'Zoom'; }
          S_.coast = null;
        }
      }
    }
  } else S_.push = null;

  // Punho fechado segurado: visão geral.
  if (primary.fist) {
    if (!S_.fist0) S_.fist0 = now;
    S_.coast = null;
    if (!S_.fistDone && now - S_.fist0 > 600) { S_.fistDone = true; overview(); }
  } else { S_.fist0 = 0; S_.fistDone = false; }

  // Pinça: arrastar, ou clique se for rápida e parada.
  if (primary.pinch) {
    if (!S_.pinch) {
      S_.pinch = { side: primary.side, t0: now, moved: 0, x: cx, y: cy, zoomed: false, vx: 0, vy: 0, lt: now }; S_.coast = null;
      S_.pinch.node = A.grab(cx, cy);
      S_.pinch.part = A.body() && A.exploded() > .25 ? A.grabPart(cx, cy) : -1;
    } else {
      const p = S_.pinch, dx = cx - p.x, dy = cy - p.y, ft = Math.max(8, now - p.lt); p.x = cx; p.y = cy; p.lt = now; p.moved += Math.abs(dx) + Math.abs(dy);
      p.vx = p.vx * .4 + (dx / ft) * .6; p.vy = p.vy * .4 + (dy / ft) * .6;   // px por ms, para a inércia
      if (p.moved > 8 && !p.zoomed) {
        if (p.node) S_.mode = A.drag(dx, dy, p.node, cx, cy) || S_.mode;   // ponto da rede segue a posição exata
        else { if (PEND.part !== (p.part >= 0)) { PEND.dx = PEND.dy = 0; PEND.part = p.part >= 0; } PEND.dx += dx; PEND.dy += dy;
          S_.mode = p.part >= 0 ? 'Puxando a peça' : A.mode === 'rede' ? 'Movendo' : 'Girando'; }
      }
    }
  } else if (S_.pinch) {
    const p = S_.pinch, hadNode = !!p.node || p.part >= 0; S_.pinch = null; releaseNode(p);
    if (p.part >= 0) { const i = A.releasePart(); if (p.moved > 22) { flash('Encaixou'); SNAPS.push({ i, t: now }); } }
    if (!p.zoomed && p.moved < 22 && now - p.t0 < 650) A.click(p.x, p.y);
    else if (!p.zoomed && !hadNode && Math.hypot(p.vx, p.vy) > .15) S_.coast = { vx: p.vx, vy: p.vy };   // solta com embalo
    S_.mode = '';
  } else {
    A.hover(cx, cy); S_.mode = '';
  }
  status(hands.length);
}
function status(n) {
  const t = !n ? 'Mostre a mão para a câmera' : S_.mode || (n > 1 ? 'Duas mãos' : 'Mão detectada');
  const f = PERF.shown ? ` · ${PERF.shown} fps` + (CAM.fps && CAM.fps < PERF.shown + 4 && CAM.fps < 24 ? ` (${T_('câmera')} ${CAM.fps})` : '') : '';
  if (stTxt.dataset.t !== t + f) { stTxt.dataset.t = t + f; stTxt.textContent = T_(t) + f; }
}

/* ---------- desenho do holograma ---------- */
const BONES = [[0,1],[1,2],[2,3],[3,4],[0,5],[5,6],[6,7],[7,8],[5,9],[9,10],[10,11],[11,12],[9,13],[13,14],[14,15],[15,16],[13,17],[17,18],[18,19],[19,20],[0,17]];
function place() {
  const r = area(), dpr = Math.min(devicePixelRatio || 1, 2);
  Object.assign(box.style, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' });
  const w = Math.round(r.width * dpr), h = Math.round(r.height * dpr);
  if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  return r;
}
function draw(now) {
  const fdt = lastDraw ? Math.min(50, now - lastDraw) : 16; lastDraw = now;
  // A câmera entrega poucos quadros; os movimentos são espalhados entre eles para a tela ficar fluida.
  const span = Math.max(16, 1000 / (PERF.fps || 30)), f = Math.min(1, fdt / span);
  if (A.screen === 'mente') {
    if (PEND.dx || PEND.dy) { const dx = PEND.dx * f, dy = PEND.dy * f; PEND.dx -= dx; PEND.dy -= dy; PEND.part ? A.dragPart(dx, dy) : A.drag(dx, dy, null, 0, 0); if (Math.abs(PEND.dx) + Math.abs(PEND.dy) < .05) PEND.dx = PEND.dy = 0; }
    if (PEND.z) { const z = PEND.z * f; PEND.z -= z; A.zoom(Math.exp(z), PEND.zx, PEND.zy); if (Math.abs(PEND.z) < 1e-4) PEND.z = 0; }
    if (PEND.e) { const e = PEND.e * f; PEND.e -= e; A.explode(e); if (Math.abs(PEND.e) < 1e-4) PEND.e = 0; }
  }
  if (S_.coast && !S_.pinch && A.screen === 'mente') {
    const c = S_.coast, k = Math.exp(-fdt / 320);
    A.drag(c.vx * fdt, c.vy * fdt, null, 0, 0);
    c.vx *= k; c.vy *= k;
    if (Math.hypot(c.vx, c.vy) < .02) S_.coast = null;
  }
  const r = place();
  g.clearRect(0, 0, r.width, r.height);
  document.body.classList.toggle('stk-corpo', A.mode === 'corpo');
  document.body.classList.toggle('stk-uma', DIAG.hands === 1);
  if (A.mode === 'corpo') drawBody(now);
  g.lineCap = 'round';
  const sm = 1 - Math.exp(-fdt / 38), seen = new Set();
  for (const h of S_.hands) {
    const T0 = h.lm.map(p => toPx(p, false, r)), old = HD[h.side];
    const P = old ? T0.map((q, i) => ({ x: old[i].x + (q.x - old[i].x) * sm, y: old[i].y + (q.y - old[i].y) * sm })) : T0;
    HD[h.side] = P; seen.add(h.side);
    const col = h.pinch ? '255,181,71' : '95,208,255', t = now / 1000;
    // Estrutura bem discreta, só para dar forma à mão.
    g.shadowBlur = 0; g.strokeStyle = `rgba(${col},.24)`; g.lineWidth = 1.1;
    g.beginPath(); for (const [a, b] of BONES) { g.moveTo(P[a].x, P[a].y); g.lineTo(P[b].x, P[b].y); } g.stroke();
    // Palma: anel girando.
    const pc = [0, 5, 9, 13, 17].reduce((o, i) => ({ x: o.x + P[i].x / 5, y: o.y + P[i].y / 5 }), { x: 0, y: 0 }), pr = Math.hypot(P[0].x - P[9].x, P[0].y - P[9].y) * .26;
    g.shadowColor = `rgba(${col},1)`; g.shadowBlur = 12; g.strokeStyle = `rgba(${col},.5)`; g.lineWidth = 1.4;
    g.beginPath(); g.arc(pc.x, pc.y, pr, t * 1.5, t * 1.5 + 4.2); g.stroke();
    g.fillStyle = `rgba(${col},.35)`; g.beginPath(); g.arc(pc.x, pc.y, 2.5, 0, 6.283); g.fill();
    // Juntas pequenas e apagadas.
    g.shadowBlur = 0; g.fillStyle = `rgba(${col},.35)`;
    for (const i of [1, 2, 3, 5, 6, 7, 9, 10, 11, 13, 14, 15, 17, 18, 19]) { g.beginPath(); g.arc(P[i].x, P[i].y, 1.6, 0, 6.283); g.fill(); }
    // Pontas dos dedos: o destaque.
    g.shadowColor = `rgba(${col},1)`; g.shadowBlur = 18;
    for (const i of [4, 8, 12, 16, 20]) {
      const big = i === 4 || i === 8;
      g.fillStyle = `rgba(${col},.95)`; g.beginPath(); g.arc(P[i].x, P[i].y, big ? 4.5 : 3.4, 0, 6.283); g.fill();
      g.strokeStyle = `rgba(${col},.45)`; g.lineWidth = 1; g.beginPath(); g.arc(P[i].x, P[i].y, big ? 9 : 7, 0, 6.283); g.stroke();
    }
    // Polegar e indicador ligados: fica claro quando a pinça vai fechar.
    const near = Math.max(0, 1 - Math.hypot(P[4].x - P[8].x, P[4].y - P[8].y) / (pr * 4.6));
    if (near > .05) { g.strokeStyle = `rgba(${col},${.25 + near * .7})`; g.lineWidth = 1 + near * 2; g.beginPath(); g.moveTo(P[4].x, P[4].y); g.lineTo(P[8].x, P[8].y); g.stroke(); }
  }
  for (const k in HD) if (!seen.has(k)) delete HD[k];
  drawGestures(now);
  if (!S_.cur) S_.curD = null;
  if (S_.cur) {
    if (!S_.curD) S_.curD = { ...S_.cur }; else { S_.curD.x += (S_.cur.x - S_.curD.x) * sm; S_.curD.y += (S_.cur.y - S_.curD.y) * sm; }
    const { x, y } = S_.curD, pz = !!S_.pinch || S_.mode === 'Zoom', t = now / 1000;
    const col = pz ? '255,181,71' : '95,208,255', rr = pz ? 11 : 17;
    g.shadowColor = `rgba(${col},1)`; g.shadowBlur = 18; g.strokeStyle = `rgba(${col},.95)`; g.lineWidth = 2;
    g.beginPath(); g.arc(x, y, rr, t * 2, t * 2 + 4.4); g.stroke();
    g.beginPath(); g.arc(x, y, rr + 7, -t * 1.4, -t * 1.4 + 1.4); g.stroke();
    g.fillStyle = `rgba(${col},${pz ? .9 : .7})`; g.beginPath(); g.arc(x, y, pz ? 5 : 3, 0, 6.283); g.fill();
    g.lineWidth = 1.2; g.beginPath();
    for (const [ax, ay] of [[1,0],[-1,0],[0,1],[0,-1]]) { g.moveTo(x + ax * (rr + 3), y + ay * (rr + 3)); g.lineTo(x + ax * (rr + 11), y + ay * (rr + 11)); }
    g.stroke();
  }
  g.shadowBlur = 0;
}

const SNAPS = [];
const rgba = (hex, a) => { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16 & 255},${n >> 8 & 255},${n & 255},${a})`; };
function rrect(x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
function drawBody(now) {
  const H = A.hud(); if (!H) return;
  const t = now / 1000, k = H.k, al = Math.min(1, k / .45), W = cv.clientWidth;
  g.save();
  // Base de holograma sob o corpo: anéis girando.
  const F = H.floor.filter(p => p.ok);
  if (F.length > 24) {
    for (const [sc, dash, sp, a] of [[1, [10, 8], 30, .5], [.72, [2, 9], -45, .4]]) {
      const cx = F.reduce((s, p) => s + p.x, 0) / F.length, cy = F.reduce((s, p) => s + p.y, 0) / F.length;
      g.beginPath(); H.floor.forEach((p, j) => { const x = cx + (p.x - cx) * sc, y = cy + (p.y - cy) * sc; j ? g.lineTo(x, y) : g.moveTo(x, y); }); g.closePath();
      g.setLineDash(dash); g.lineDashOffset = -t * sp; g.strokeStyle = `rgba(95,208,255,${a * (.45 + .55 * al)})`; g.lineWidth = 1.4;
      g.shadowColor = 'rgba(95,208,255,.9)'; g.shadowBlur = 10; g.stroke();
    }
    g.setLineDash([]);
  }
  if (k < .12) { g.restore(); return; }
  const parts = A.parts(), c = H.core;
  // Feixes de energia do núcleo até cada peça.
  for (const o of parts) {
    if (!o.ok || !c.ok) continue;
    const mx = (c.x + o.x) / 2, my = (c.y + o.y) / 2 - Math.abs(o.x - c.x) * .18;
    const gr = g.createLinearGradient(c.x, c.y, o.x, o.y); gr.addColorStop(0, `rgba(95,208,255,${.5 * al})`); gr.addColorStop(1, rgba(o.color, .85 * al));
    g.strokeStyle = gr; g.lineWidth = o.held ? 2.2 : 1.3; g.shadowColor = o.color; g.shadowBlur = 8;
    g.setLineDash([6, 7]); g.lineDashOffset = -t * 40;
    g.beginPath(); g.moveTo(c.x, c.y); g.quadraticCurveTo(mx, my, o.x, o.y); g.stroke(); g.setLineDash([]);
    for (const off of [0, .5]) {   // pulsos de luz correndo pelo feixe
      const u = (t * .7 + o.i * .137 + off) % 1, x = (1 - u) ** 2 * c.x + 2 * (1 - u) * u * mx + u * u * o.x, y = (1 - u) ** 2 * c.y + 2 * (1 - u) * u * my + u * u * o.y;
      g.fillStyle = rgba(o.color, al); g.shadowBlur = 12; g.beginPath(); g.arc(x, y, 2.2, 0, 6.283); g.fill();
    }
  }
  if (c.ok) { g.shadowColor = 'rgba(95,208,255,1)'; g.shadowBlur = 18; g.strokeStyle = `rgba(95,208,255,${.8 * al})`; g.lineWidth = 1.5;
    g.beginPath(); g.arc(c.x, c.y, 9 + Math.sin(t * 3) * 2, 0, 6.283); g.stroke(); g.beginPath(); g.arc(c.x, c.y, 16, t, t + 2); g.stroke(); }
  // Cartões das peças.
  g.textBaseline = 'middle';
  for (const o of parts) {
    if (!o.ok) continue;
    const side = o.x < W / 2 ? -1 : 1, lx = o.x + side * 40, ly = o.y - 34, name = o.name.toUpperCase();
    g.font = '600 12px Sora, Inter, sans-serif'; const tw = g.measureText(name).width;
    const own = o.sub != null, sub = own ? o.sub : o.i ? `${o.n} ${o.n === 1 ? 'projeto' : 'projetos'} · ${Math.round(o.done * 100)}%` : '';
    g.font = '11px Inter, sans-serif'; const sw = sub ? g.measureText(sub).width : 0; g.font = '600 12px Sora, Inter, sans-serif';
    const bw = Math.max(tw, sw, 104) + 26, bh = sub ? (own ? 38 : 46) : 26;
    const bx = side > 0 ? lx + 14 : lx - 14 - bw, by = ly - 13, rev = Math.min(1, al * 1.2);
    g.globalAlpha = rev; g.shadowColor = o.color; g.shadowBlur = o.held ? 22 : 10;
    g.strokeStyle = rgba(o.color, o.held ? 1 : .8); g.lineWidth = o.held ? 1.8 : 1;
    g.beginPath(); g.moveTo(o.x, o.y); g.lineTo(lx, ly); g.lineTo(side > 0 ? bx : bx + bw, ly); g.stroke();
    g.fillStyle = rgba(o.color, 1); g.beginPath(); g.arc(o.x, o.y, o.held ? 6 : 3.5, 0, 6.283); g.fill();
    g.beginPath(); g.arc(o.x, o.y, (o.held ? 12 : 8) + Math.sin(t * 4 + o.i) * 1.5, 0, 6.283); g.stroke();
    g.shadowBlur = o.held ? 26 : 0; rrect(bx, by, bw * rev, bh, 6); g.fillStyle = 'rgba(4,10,22,.86)'; g.fill(); g.stroke();
    g.shadowBlur = 0; g.fillStyle = rgba(o.color, 1); g.fillRect(bx, by + 4, 3, bh - 8);
    g.save(); rrect(bx, by, bw * rev, bh, 6); g.clip();
    g.fillStyle = rgba(o.color, 1); g.fillText(name, bx + 12, by + 13);
    if (sub) {
      g.font = '11px Inter, sans-serif'; g.fillStyle = 'rgba(220,235,255,.75)'; g.fillText(sub, bx + 12, by + 29);
    }
    if (o.i && !own) {
      g.fillStyle = 'rgba(255,255,255,.1)'; g.fillRect(bx + 12, by + 38, bw - 24, 3);
      g.fillStyle = rgba(o.color, 1); g.fillRect(bx + 12, by + 38, (bw - 24) * o.done, 3);
    }
    g.restore();
  }
  g.globalAlpha = 1;
  // Onda de encaixe quando uma peça volta.
  for (let j = SNAPS.length - 1; j >= 0; j--) {
    const sn = SNAPS[j], u = Math.max(0, (now - sn.t) / 700), o = parts.find(q => q.i === sn.i);
    if (u >= 1 || !o) { SNAPS.splice(j, 1); continue; }
    g.strokeStyle = rgba(o.color, 1 - u); g.lineWidth = 2.5 * (1 - u); g.shadowColor = o.color; g.shadowBlur = 16;
    g.beginPath(); g.arc(o.x, o.y, 10 + u * 70, 0, 6.283); g.stroke();
  }
  g.restore();
}
function drawGestures(now) {
  g.save();
  // Medidor entre as palmas enquanto desmonta/monta.
  if (S_.palms) {
    const [a, b] = S_.palms, k = A.exploded(), mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
    g.strokeStyle = 'rgba(95,208,255,.8)'; g.lineWidth = 1.5; g.shadowColor = 'rgba(95,208,255,1)'; g.shadowBlur = 12;
    g.setLineDash([4, 6]); g.lineDashOffset = -now / 25; g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke(); g.setLineDash([]);
    for (const p of [a, b]) { g.beginPath(); g.arc(p.x, p.y, 10, 0, 6.283); g.stroke(); }
    g.beginPath(); g.arc(mx, my, 22, -Math.PI / 2, -Math.PI / 2 + 6.283 * Math.min(1, k / 1.4)); g.lineWidth = 3; g.stroke();
    g.font = '600 11px Sora, Inter, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = 'rgba(95,208,255,1)';
    g.fillText(Math.round(Math.min(1, k / 1.4) * 100) + '%', mx, my);
  }
  // Anel enchendo enquanto segura o punho fechado.
  if (S_.fist0 && !S_.fistDone && S_.cur) {
    const u = Math.min(1, (now - S_.fist0) / 600);
    g.strokeStyle = 'rgba(255,181,71,.95)'; g.lineWidth = 3; g.shadowColor = 'rgba(255,181,71,1)'; g.shadowBlur = 14;
    g.beginPath(); g.arc(S_.cur.x, S_.cur.y, 28, -Math.PI / 2, -Math.PI / 2 + 6.283 * u); g.stroke();
  }
  g.restore();
}

/* ---------- câmera e modelo ---------- */
// Motor de detecção: num Worker (paralelo ao desenho) quando o navegador deixa; senão na linha principal.
let pendFrame = false, engine = '', W = null, busy = false, startT = 0, liteOn = false;
// Calibração: mede a leitura na placa de vídeo e no processador e fica com a mais rápida neste aparelho.
const DKEY = 'mente.stark.delegate', HKEY = 'mente.stark.hands';
const handsWanted = () => { try { return localStorage.getItem(HKEY + '.fixo') === '1' && +localStorage.getItem(HKEY) === 1 ? 1 : 2; } catch (e) { return 2; } };
const handsFixed = () => { try { return localStorage.getItem(HKEY + '.fixo') === '1'; } catch (e) { return false; } };
const CAL = { n: 0, ms: [], tried: {}, done: false, swapping: false };
const prefDelegate = () => { try { return localStorage.getItem(DKEY) || 'GPU'; } catch (e) { return 'GPU'; } };
const DIAG = { engine: '', delegate: '', detMs: 0 };
function loadWorker(pref) {
  return new Promise((ok, no) => {
    if (!window.Worker || !window.createImageBitmap || !window.OffscreenCanvas) return no(new Error('sem worker'));
    let w;
    try { w = new Worker(WURL, { type: 'module' }); } catch (e) { return no(e); }
    const tm = setTimeout(() => { w.terminate(); no(new Error('tempo esgotado')); }, 30000);
    w.onerror = e => { clearTimeout(tm); w.terminate(); no(e); };
    w.onmessage = e => {
      const m = e.data;
      if (m.type === 'ready') { clearTimeout(tm); DIAG.delegate = m.delegate; w.onmessage = onWorker; w.onerror = null; ok(w); }
      else if (m.type === 'fail') { clearTimeout(tm); w.terminate(); no(new Error(m.error)); }
    };
    const hands = handsWanted(); DIAG.hands = hands;
    w.postMessage({ type: 'init', delegate: pref, hands });
  });
}
async function loadMain() {
  const { FilesetResolver, HandLandmarker } = await import(MP + '/vision_bundle.mjs');
  const files = await FilesetResolver.forVisionTasks(MP + '/wasm');
  const opts = d => ({ baseOptions: { modelAssetPath: MODEL, delegate: d }, runningMode: 'VIDEO', numHands: handsWanted(),
    minHandDetectionConfidence: .6, minHandPresenceConfidence: .6, minTrackingConfidence: .5 });
  try { landmarker = await HandLandmarker.createFromOptions(files, opts('GPU')); DIAG.delegate = 'GPU'; }
  catch (e) { landmarker = await HandLandmarker.createFromOptions(files, opts('CPU')); DIAG.delegate = 'CPU'; }
  DIAG.mainDelegate = DIAG.delegate; DIAG.hands = handsWanted();
}
// Motores: 'main' (placa de vídeo direto na página) ou 'worker' (em paralelo). Em alguns navegadores a placa de vídeo
// dentro do Worker é simulada e fica 5x mais lenta; a calibração mede e fica com o mais rápido.
const EKEY = 'mente.stark.engine';
const prefEngine = () => { try { return localStorage.getItem(EKEY) || 'main'; } catch (e) { return 'main'; } };
async function useEngine(kind) {
  if (kind === 'worker') { const nw = await loadWorker(prefDelegate()); if (W && W !== nw) W.terminate(); W = nw; }
  else { if (!landmarker) await loadMain(); else DIAG.delegate = DIAG.mainDelegate; if (W) { W.terminate(); W = null; } }
  engine = kind; DIAG.engine = kind; busy = false; pendFrame = false;
}
async function loadModel() {
  if (engine) return;
  const k = prefEngine();
  try { await useEngine(k); }
  catch (e) { await useEngine(k === 'main' ? 'worker' : 'main'); }
}
function onWorker(e) {
  const m = e.data; if (m.type !== 'res') return;
  busy = false;
  if (!on || m.error) return;
  const t = performance.now();
  feed(m.landmarks.map((lm, i) => ({ lm, side: m.sides[i] })), t);
  perfMark(t, m.ms);
  calibrate(m.ms);
  if (pendFrame) { pendFrame = false; lastVT = -1; detect(); }   // quadro que chegou durante a leitura
}
function calibrate(ms) {
  if (CAL.done || CAL.swapping || !engine) return;
  if (++CAL.n <= 12) return;                       // ignora o aquecimento
  CAL.ms.push(ms); if (CAL.ms.length < 25) return;
  const med = CAL.ms.slice().sort((a, b) => a - b)[12];
  CAL.tried[engine] = Math.round(med); CAL.ms = []; CAL.n = 0;
  const other = engine === 'main' ? 'worker' : 'main';
  if (med <= 40 || CAL.tried[other] !== undefined) {   // rápido o bastante, ou já comparou os dois
    const best = CAL.tried[other] !== undefined && CAL.tried[other] < med ? other : engine;
    try { localStorage.setItem(EKEY, best); } catch (e) {}
    if (best !== engine) swapTo(best, true); else CAL.done = true;
    return;
  }
  swapTo(other, false);
}
function swapTo(kind, final) {
  CAL.swapping = true;
  useEngine(kind).then(() => { CAL.swapping = false; if (final) CAL.done = true; })
    .catch(() => { CAL.swapping = false; CAL.done = true; });
}
function perfMark(t, ms) {
  if (CAL.n <= 12 && !CAL.done && DIAG.detMs > ms * 3) DIAG.detMs = ms;   // não deixa o aquecimento distorcer a média
  DIAG.detMs = DIAG.detMs ? DIAG.detMs * .9 + ms * .1 : ms;
  if (PERF.last) { const f = 1000 / Math.max(1, t - PERF.last); PERF.fps = PERF.fps ? PERF.fps * .9 + f * .1 : f; }
  PERF.last = t;
  if (!PERF.st || t - PERF.st > 1000) { PERF.st = t; PERF.shown = Math.round(PERF.fps); }
  // Se a leitura das mãos ficar lenta, alivia o desenho do cérebro enquanto o Modo Stark estiver ligado.
  // Só quando a culpa é da detecção, não da câmera (câmera lenta não melhora com menos partículas).
  if (!liteOn && startT && t - startT > 3500 && PERF.fps && PERF.fps < 24 && (DIAG.detMs > 30 || (CAM.fps && CAM.fps - PERF.fps > 5)) && A.lite) { liteOn = true; A.lite(true); }
}
function detect() {
  if (!on || !engine || video.readyState < 2 || video.currentTime === lastVT || A.screen !== 'mente') return;
  if (engine === 'worker') {
    if (busy) { pendFrame = true; return; }
    lastVT = video.currentTime; busy = true;
    createImageBitmap(video, { resizeWidth: 384, resizeHeight: 288, resizeQuality: 'low' })
      .then(bm => { if (!on) { bm.close(); busy = false; return; } W.postMessage({ type: 'frame', bitmap: bm, ts: performance.now() }, [bm]); })
      .catch(() => { busy = false; });
    return;
  }
  lastVT = video.currentTime;
  const t = performance.now();
  try {
    const res = landmarker.detectForVideo(video, t);
    feed((res.landmarks || []).map((lm, i) => ({ lm, side: res.handedness?.[i]?.[0]?.categoryName || res.handednesses?.[i]?.[0]?.categoryName || 'h' + i })), t);
  } catch (e) { return; /* quadro perdido */ }
  const dms = performance.now() - t; perfMark(t, dms); calibrate(dms);
}
const hasVFC = 'requestVideoFrameCallback' in HTMLVideoElement.prototype;
function onVideoFrame(now) {
  if (!on) { vfc = 0; return; } vfc = video.requestVideoFrameCallback(onVideoFrame);
  CAM.n++; if (!CAM.t) CAM.t = now; else if (now - CAM.t > 1500) { CAM.fps = Math.round(CAM.n * 1000 / (now - CAM.t)); CAM.n = 0; CAM.t = now;
    if (!CAM.warned && CAM.fps < 20 && startT && performance.now() - startT > 4000) { CAM.warned = true; toast('Luz baixa: a câmera está mandando poucos quadros. Acender a luz deixa tudo mais rápido.'); } }
  if (!document.hidden) detect();
}
function tick(now) {
  raf = requestAnimationFrame(tick);
  if (!on || document.hidden) return;
  if (!hasVFC) detect();
  draw(now);
}
async function start() {
  if (on) return;
  if (!navigator.mediaDevices?.getUserMedia) { toast('Este navegador não deixa usar a câmera aqui.'); return; }
  btn.classList.add('busy');
  try {
    stTxt.textContent = T_('Ligando a câmera…');
    const camP = navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 60 } }, audio: false });
    const modP = loadModel();
    modP.catch(() => {});
    stream = await camP;
    // Pede à webcam pelo menos 24 quadros por segundo (algumas reduzem com pouca luz).
    try { await stream.getVideoTracks()[0].applyConstraints({ width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { min: 24, ideal: 30 } }); } catch (e) { /* a câmera não aceita: segue como está */ }
    video.srcObject = stream; await video.play().catch(() => {});
    on = true; document.body.classList.add('stark'); btn.classList.add('on'); btn.setAttribute('aria-pressed', 'true'); hLabel();
    help.classList.remove('off'); clearTimeout(helpT); helpT = setTimeout(() => help.classList.add('off'), 12000);
    if (!raf) raf = requestAnimationFrame(tick);
    if (hasVFC && !vfc) vfc = video.requestVideoFrameCallback(onVideoFrame);
    if (!engine) stTxt.textContent = T_('Carregando a visão das mãos…');
    toast('Modo Stark ligado. A câmera é processada só neste aparelho, nenhuma imagem sai daqui.');
    await modP;
    startT = performance.now(); busy = false;
    status(0);
  } catch (e) {
    const n = e && e.name;
    stop(true);
    toast(n === 'NotAllowedError' || n === 'SecurityError' ? 'A câmera não foi liberada no navegador.'
      : n === 'NotFoundError' || n === 'OverconstrainedError' ? 'Não achei uma câmera neste aparelho.'
      : 'Não consegui carregar a visão das mãos. Confira a internet e tente de novo.');
  } finally { btn.classList.remove('busy'); }
}
function stop(quiet) {
  const was = on;
  on = false;
  if (stream) { for (const t of stream.getTracks()) t.stop(); stream = null; }
  if (vfc && hasVFC) { video.cancelVideoFrameCallback(vfc); vfc = 0; }
  Object.assign(PEND, { dx: 0, dy: 0, z: 0, e: 0 }); Object.assign(CAM, { n: 0, t: 0, fps: 0 });
  video.srcObject = null; lastVT = -1; PERF.fps = PERF.last = PERF.shown = 0; startT = 0; busy = false;
  if (liteOn) { liteOn = false; A.lite(false); }
  if (raf) { cancelAnimationFrame(raf); raf = 0; }
  if (S_.pinch) releaseNode(S_.pinch);
  Object.assign(S_, { push: null, palms: null, hands: [], cur: null, pinch: null, zoomD: 0, openD: 0, fist0: 0, fistDone: false, lost: 0, mode: '', coast: null, fx: null, fy: null });
  document.body.classList.remove('stark'); btn.classList.remove('on'); btn.setAttribute('aria-pressed', 'false');
  A.unhover();
  if (was && !quiet) toast('Modo Stark desligado.');
}
btn.addEventListener('click', () => (on ? stop() : start()));

// Para testes: alimenta pontos de mão falsos sem câmera.
window.menteStark = {
  feed: (hands, now) => { document.body.classList.add('stark'); feed(hands, now); draw(now ?? performance.now()); },
  diag: () => ({ ...DIAG, camFps: CAM.fps, cal: { ...CAL.tried, done: CAL.done }, fps: Math.round(PERF.fps), lite: liteOn }),
  camBox: () => camBox(),
  stream: () => stream,
  state: () => ({ on, mode: S_.mode, coast: !!S_.coast, cur: S_.cur && { ...S_.cur }, pinch: !!S_.pinch, hands: S_.hands.map(h => ({ pinch: h.pinch, fist: h.fist, ext: h.ext })) }),
  stop,
};
})();
