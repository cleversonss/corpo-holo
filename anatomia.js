/* Corpo Holo: atlas 3D de anatomia que se desmonta em camadas.
   Modelos: Z-Anatomy (CC BY-SA 4.0), derivados de BodyParts3D (CC BY-SA 2.1 Japan).
   Funciona com mouse, toque e com as mãos (Modo Stark, ../stark.js), que usa a ponte window.menteAPI daqui. */
(() => {
'use strict';
const $ = s => document.querySelector(s);
const VER = ((document.currentScript && document.currentScript.src.match(/v=([0-9a-f]+)/)) || [])[1] || '1';
const stage = $('#stage');

/* ---------- textos ---------- */
const INFO = {
  coracao: ['Coração', 'Bomba muscular que impulsiona o sangue pelo corpo. Tem quatro câmaras: dois átrios, que recebem o sangue, e dois ventrículos, que o bombeiam.'],
  aorta: ['Aorta', 'A maior artéria do corpo. Leva o sangue rico em oxigênio do ventrículo esquerdo para todo o organismo.'],
  pulmao_d: ['Pulmão direito', 'Faz as trocas gasosas: o oxigênio entra no sangue e o gás carbônico sai. Tem três lobos: superior, médio e inferior.'],
  pulmao_e: ['Pulmão esquerdo', 'Tem dois lobos e é um pouco menor que o direito, para dar espaço ao coração.'],
  traqueia: ['Traqueia', 'Tubo reforçado por anéis de cartilagem que leva o ar da laringe até os brônquios.'],
  esofago: ['Esôfago', 'Tubo muscular que leva o alimento da faringe até o estômago, com movimentos chamados peristálticos.'],
  figado: ['Fígado', 'A maior glândula do corpo. Produz a bile, armazena energia e processa substâncias que chegam pelo sangue.'],
  vesicula: ['Vesícula biliar', 'Armazena e concentra a bile produzida pelo fígado e a libera no intestino para digerir gorduras.'],
  estomago: ['Estômago', 'Recebe o alimento e o mistura com ácido e enzimas, começando a digestão das proteínas.'],
  pancreas: ['Pâncreas', 'Produz enzimas que ajudam na digestão e hormônios como a insulina e o glucagon, que controlam o açúcar no sangue.'],
  int_delgado: ['Intestino delgado', 'Onde acontece a maior parte da digestão e da absorção dos nutrientes. Começa no duodeno, logo depois do estômago.'],
  int_grosso: ['Intestino grosso', 'Absorve água e sais e forma as fezes. Inclui o cólon e o apêndice.'],
  bexiga: ['Bexiga urinária', 'Bolsa muscular que armazena a urina produzida pelos rins até ela ser eliminada.'],
  tireoide: ['Tireoide', 'Glândula do pescoço que produz hormônios que regulam o metabolismo.'],
  'esqueleto:cranio': ['Crânio', 'Protege o encéfalo e forma a estrutura do rosto, incluindo a mandíbula.'],
  'esqueleto:coluna': ['Coluna vertebral', 'Vértebras empilhadas que sustentam o tronco e protegem a medula espinal.'],
  'esqueleto:torax': ['Caixa torácica e ombros', 'Costelas, esterno, clavículas e escápulas. Protegem o coração e os pulmões e apoiam os braços.'],
  'esqueleto:pelve': ['Pelve', 'Liga a coluna às pernas, sustenta os órgãos da parte baixa do abdome e transmite o peso do corpo.'],
  'esqueleto:braco_d': ['Braço direito', 'Úmero, rádio, ulna e os ossos da mão.'],
  'esqueleto:braco_e': ['Braço esquerdo', 'Úmero, rádio, ulna e os ossos da mão.'],
  'esqueleto:perna_d': ['Perna direita', 'Fêmur, patela, tíbia, fíbula e os ossos do pé.'],
  'esqueleto:perna_e': ['Perna esquerda', 'Fêmur, patela, tíbia, fíbula e os ossos do pé.'],
  'musculos:cabeca': ['Músculos da cabeça e do pescoço', 'Movem a mandíbula, o rosto (expressões) e a cabeça.'],
  'musculos:tronco': ['Músculos do tronco', 'Peitorais, abdominais, músculos das costas e o diafragma: postura, respiração e movimento do tronco.'],
  'musculos:braco_d': ['Músculos do braço direito', 'Ombro, braço, antebraço e mão: deltoide, bíceps, tríceps e os músculos que movem os dedos.'],
  'musculos:braco_e': ['Músculos do braço esquerdo', 'Ombro, braço, antebraço e mão: deltoide, bíceps, tríceps e os músculos que movem os dedos.'],
  'musculos:perna_d': ['Músculos da perna direita', 'Glúteos, quadríceps, posteriores da coxa e panturrilha: sustentam o corpo e permitem andar.'],
  'musculos:perna_e': ['Músculos da perna esquerda', 'Glúteos, quadríceps, posteriores da coxa e panturrilha: sustentam o corpo e permitem andar.'],
};
const LAYERS = {
  musculos: { name: 'Músculos', color: '#ff5d7a', side: -1 },
  orgaos: { name: 'Órgãos', color: '#ffb26b', side: 0 },
  esqueleto: { name: 'Esqueleto', color: '#cfe6ff', side: 1 },
};
const ORGAN_C = { coracao: '#ff4d6d', aorta: '#ff7a59', pulmao_d: '#7fd3ff', pulmao_e: '#7fd3ff', traqueia: '#a8e6ff', esofago: '#f3a6c8', figado: '#ff9a5c', vesicula: '#8be37a', estomago: '#ffb26b', pancreas: '#ffd36e', int_delgado: '#f7a8d0', int_grosso: '#d9a6ff', bexiga: '#ffe680', tireoide: '#6ef0c2' };

/* ---------- cena ---------- */
const R = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
let PR = Math.min(devicePixelRatio || 1, 1.6);
R.setPixelRatio(PR); R.setClearColor(0x04070e, 1);
stage.appendChild(R.domElement);

/* ---------- realidade aumentada: a imagem da câmera atrás do holograma ---------- */
const AR = { on: false, want: true };
const bg = document.createElement('video'); bg.id = 'bgcam'; bg.muted = true; bg.playsInline = true; bg.autoplay = true;
const shade = document.createElement('div'); shade.id = 'bgshade';
stage.prepend(shade); stage.prepend(bg);
const arChip = document.createElement('span'); arChip.className = 'chip'; arChip.id = 'archip'; arChip.style.setProperty('--c', '#5fd0ff');
arChip.innerHTML = '<i></i>Ver a câmera'; arChip.title = 'Mostra a imagem da câmera atrás do corpo, como realidade aumentada';
document.querySelector('#apres').before(arChip);
arChip.onclick = () => { AR.want = !AR.want; };
const clearA = () => AR.on ? 0 : 1;
function stepAR() {
  const st = window.menteStark && document.body.classList.contains('stark') && menteStark.stream && menteStark.stream();
  const on = !!(st && AR.want);
  arChip.style.display = st ? '' : 'none'; arChip.classList.toggle('off', !AR.want);
  if (on !== AR.on) {
    AR.on = on; document.body.classList.toggle('ar', on); R.setClearColor(0x04070e, clearA());
    if (on) { bg.srcObject = st; bg.play().catch(() => {}); } else bg.srcObject = null;
  }
  if (on) { const b = menteStark.camBox(); Object.assign(bg.style, { width: b.w + 'px', height: b.h + 'px', left: b.left + 'px', top: b.top + 'px' }); }
}
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(36, 1, .05, 50);
const G = new THREE.Group(); scene.add(G);            // gira com o usuário
const pickScene = new THREE.Scene(), pickG = new THREE.Group(); pickScene.add(pickG);
const V = { ry: 0, ryT: 0, rx: .05, rxT: .05, d: 3.35, dT: 3.35, ty: 0, tyT: 0 };
const HOME = 3.35;

const VS = `varying vec3 vN;varying vec3 vV;varying vec3 vW;
void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vN=normalize(mat3(modelMatrix)*normal);vV=normalize(cameraPosition-w.xyz);gl_Position=projectionMatrix*viewMatrix*w;}`;
const FS = `uniform vec3 uC;uniform float uA;uniform float uSolid;uniform float uHi;uniform float uT;varying vec3 vN;varying vec3 vV;varying vec3 vW;
void main(){vec3 n=normalize(vN);if(!gl_FrontFacing)n=-n;float f=pow(1.-abs(dot(n,vV)),2.);
float l=.35+.65*max(dot(n,normalize(vec3(.4,.8,.6))),0.);
float scan=.92+.08*sin(vW.y*220.-uT*3.);
vec3 c=uC*mix(.25+f*1.4,l*1.05+f*.6,uSolid)*scan+uHi*vec3(.35,.45,.55)*(.4+f);
float a=mix(uA*(.18+f*.9),uA,uSolid);gl_FragColor=vec4(c,clamp(a+uHi*.25,0.,1.));}`;
function mat(color, solid, alpha) {
  return new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, transparent: alpha < 1 || !solid, depthWrite: !!solid,
    blending: solid ? THREE.NormalBlending : THREE.AdditiveBlending, side: THREE.DoubleSide,
    uniforms: { uC: { value: new THREE.Color(color) }, uA: { value: alpha }, uSolid: { value: solid ? 1 : 0 }, uHi: { value: 0 }, uT: { value: 0 } } });
}

// Base de holograma (anéis no chão).
const ringMat = new THREE.LineBasicMaterial({ color: 0x5fd0ff, transparent: true, opacity: .45, blending: THREE.AdditiveBlending });
const ring = new THREE.Group(); scene.add(ring);
for (const [r, seg] of [[.55, 96], [.72, 96]]) {
  const pts = []; for (let i = 0; i <= seg; i++) { const a = i / seg * Math.PI * 2; if ((i >> 2) % 2 === 0 || r < .6) pts.push(new THREE.Vector3(Math.cos(a) * r, 0, Math.sin(a) * r)); else pts.push(new THREE.Vector3(Math.cos(a) * r, 0, Math.sin(a) * r)); }
  ring.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), ringMat));
}

/* ---------- peças ---------- */
const PARTS = [];                    // {id, layer, group, mesh, pick, center(local), color, name, desc}
const LG = {};                       // grupo three.js de cada camada
for (const k in LAYERS) { LG[k] = new THREE.Group(); G.add(LG[k]); LG[k].userData.pick = new THREE.Group(); pickG.add(LG[k].userData.pick); }
const VIS = { musculos: true, orgaos: true, esqueleto: true };
const BODY_Y = .88;                  // centro do corpo (m) — o grupo é deslocado para girar em torno dele

async function load() {
  const [man, bin] = await Promise.all([fetch('dados/corpo.json?v=' + VER).then(r => r.json()), fetch('dados/corpo.bin?v=' + VER).then(r => r.arrayBuffer())]);
  const B = man.box, sx = (B.max[0] - B.min[0]) / 65535, sy = (B.max[1] - B.min[1]) / 65535, sz = (B.max[2] - B.min[2]) / 65535;
  let id = 1;
  for (const p of man.parts) {
    const q = new Int16Array(bin, p.v[0], p.v[1] * 3), pos = new Float32Array(q.length);
    for (let i = 0; i < q.length; i += 3) {
      pos[i] = ((q[i] + 32768) * sx + B.min[0]) / 100;
      pos[i + 1] = ((q[i + 1] + 32768) * sy + B.min[1]) / 100 - BODY_Y;
      pos[i + 2] = ((q[i + 2] + 32768) * sz + B.min[2]) / 100;
    }
    const idx = p.i[2] ? new Uint32Array(bin, p.i[0], p.i[1]) : new Uint16Array(bin, p.i[0], p.i[1]);
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setIndex(new THREE.BufferAttribute(idx, 1));
    geo.computeVertexNormals(); geo.computeBoundingBox(); geo.computeBoundingSphere();
    const L = p.layer, color = L === 'orgaos' ? ORGAN_C[p.id] || LAYERS[L].color : LAYERS[L].color;
    const m = L === 'orgaos' ? mat(color, true, 1) : L === 'esqueleto' ? mat(color, true, 1) : mat(color, false, .55);
    const mesh = new THREE.Mesh(geo, m); mesh.renderOrder = L === 'musculos' ? 2 : 1;
    const pm = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: new THREE.Color().setHex(id), side: THREE.DoubleSide }));
    LG[L].add(mesh); LG[L].userData.pick.add(pm);
    const c = geo.boundingBox.getCenter(new THREE.Vector3());
    const info = INFO[p.id] || [p.id, ''];
    PARTS.push({ n: id, id: p.id, layer: L, mesh, pick: pm, center: c, color, name: info[0], desc: info[1], pull: new THREE.Vector3(), spread: new THREE.Vector3() });
    id++;
  }
  // Direção de espalhar cada órgão: a partir do centro do tronco.
  const torso = new THREE.Vector3(0, 1.15 - BODY_Y, .02);
  for (const P of PARTS) if (P.layer === 'orgaos') { P.dir = P.center.clone().sub(torso); P.dir.z += .05; P.dir.normalize(); }
  setTimeout(() => $('#load').classList.add('off'), 150);
}

/* ---------- estado da vista explodida ---------- */
const EX = { k: 0, kT: 0, hold: null };
const LAYER_GAP = .56;               // distância entre as camadas lado a lado, em metros
function layout(dt) {
  EX.k += (EX.kT - EX.k) * (1 - Math.pow(.02, dt)); if (Math.abs(EX.k - EX.kT) < .001) EX.k = EX.kT;
  const k1 = Math.min(1, EX.k), k2 = Math.max(0, EX.k - 1) / .4;
  for (const L in LAYERS) { LG[L].position.x = LAYERS[L].side * LAYER_GAP * k1; LG[L].userData.pick.position.copy(LG[L].position); }
  for (const P of PARTS) {
    if (P.layer === 'orgaos') P.spread.copy(P.dir).multiplyScalar(k2 * .22); else P.spread.set(0, 0, 0);
    if (P !== EX.hold) { P.pull.multiplyScalar(Math.pow(.004, dt)); if (P.pull.lengthSq() < 1e-7) P.pull.set(0, 0, 0); }
    P.mesh.position.copy(P.spread).add(P.pull); P.pick.position.copy(P.mesh.position);
  }
  const sl = $('#explode input'); if (document.activeElement !== sl) sl.value = Math.round(EX.kT * 100);
}
function setVisible(L, on) {
  VIS[L] = on; LG[L].visible = on; LG[L].userData.pick.visible = on;
  document.querySelector(`.chip[data-layer=${L}]`).classList.toggle('off', !on);
}

/* ---------- câmera, desenho e escolha por cor ---------- */
let W = 1, H = 1;
function resize() { W = stage.clientWidth; H = stage.clientHeight; R.setSize(W, H, false); cam.aspect = W / H; cam.updateProjectionMatrix(); }
addEventListener('resize', resize); resize();
const pickRT = new THREE.WebGLRenderTarget(1, 1), px = new Uint8Array(4);
function pickAt(x, y, layers) {
  if (!PARTS.length) return null;
  // Corpo montado: os órgãos ficam dentro das costelas e dos músculos, então têm prioridade.
  if (!layers && EX.k < .3 && VIS.orgaos) { const o = pickAt(x, y, ['orgaos']); if (o) return o; layers = ['esqueleto', 'musculos']; }
  const vis = {}; for (const L in LAYERS) { vis[L] = LG[L].userData.pick.visible; LG[L].userData.pick.visible = VIS[L] && (!layers || layers.includes(L)); }
  // músculos translúcidos (corpo montado) não bloqueiam a escolha dos órgãos
  if (EX.k < .3 && VIS.orgaos && (!layers || layers.includes('orgaos'))) LG.musculos.userData.pick.visible = false;
  cam.setViewOffset(W, H, Math.round(x), Math.round(y), 1, 1);
  R.setRenderTarget(pickRT); R.setClearColor(0, 1); R.clear(); R.render(pickScene, cam); R.readRenderTargetPixels(pickRT, 0, 0, 1, 1, px);
  R.setRenderTarget(null); R.setClearColor(0x04070e, clearA()); cam.clearViewOffset();
  for (const L in vis) LG[L].userData.pick.visible = vis[L];
  const n = px[0] << 16 | px[1] << 8 | px[2];
  return n ? PARTS[n - 1] : null;
}
const v3 = new THREE.Vector3();
const LBL = {};
for (const L in LAYERS) { const d = document.createElement('div'); d.className = 'lbl'; d.textContent = LAYERS[L].name; d.style.setProperty('--c', LAYERS[L].color); document.body.appendChild(d); LBL[L] = d; }
function labels() {
  const a = Math.min(1, Math.max(0, (EX.k - .35) / .4));
  for (const L in LAYERS) {
    const d = LBL[L]; if (!VIS[L] || a <= 0 || document.body.classList.contains('stark')) { d.style.opacity = 0; continue; }
    v3.set(0, -BODY_Y - .06, 0).applyMatrix4(LG[L].matrixWorld); v3.project(cam);
    d.style.opacity = a; d.style.transform = `translate(${(v3.x + 1) / 2 * W}px,${(1 - v3.y) / 2 * H}px) translate(-50%,0)`;
  }
}
let last = performance.now(), T = 0, hold = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(.05, (now - last) / 1000); last = now; T += dt;
  if (T > hold && !drag && Math.abs(V.ryT - V.ry) < .01 && EX.k < .05) V.ryT += dt * .12;   // gira devagar sozinho
  const e = 1 - Math.pow(.0009, dt);
  V.ry += (V.ryT - V.ry) * e; V.rx += (V.rxT - V.rx) * e; V.d += (V.dT - V.d) * e; V.ty += (V.tyT - V.ty) * e;
  layout(dt);
  G.rotation.set(V.rx, V.ry, 0); pickG.rotation.copy(G.rotation);
  const span = 1 + Math.min(1, EX.k) * 1.15;                       // abre a câmera quando as camadas se separam
  cam.position.set(0, V.ty, V.d * Math.max(1, span * .66)); cam.lookAt(0, V.ty, 0);
  ring.position.y = -BODY_Y - .01; ring.rotation.y = T * .25; ring.scale.setScalar(1 + Math.min(1, EX.k) * 1.7);
  for (const P of PARTS) { P.mesh.material.uniforms.uT.value = T; const h = P === hovP || P === selP || P === EX.hold ? 1 : 0; P.mesh.material.uniforms.uHi.value += (h - P.mesh.material.uniforms.uHi.value) * .2; }
  G.updateMatrixWorld(); pickG.updateMatrixWorld();
  stepAR();
  R.render(scene, cam);
  labels();
}

/* ---------- interação: mouse e toque ---------- */
let drag = null, hovP = null, selP = null, lastPick = 0;
const tip = $('#tip');
function showTip(P, x, y) { if (!P) { tip.style.display = 'none'; return; } tip.textContent = P.name; tip.style.display = 'block'; tip.style.left = x + 'px'; tip.style.top = y + 'px'; tip.style.borderColor = P.color; }
function select(P) {
  selP = P; const box = $('#info');
  if (!P) { box.classList.add('off'); return; }
  box.style.setProperty('--c', P.color); box.querySelector('h2').textContent = P.name; box.querySelector('p').textContent = P.desc;
  box.querySelector('.ly').textContent = LAYERS[P.layer].name; box.classList.remove('off');
}
$('#info .x').onclick = () => select(null);
const ptrs = new Map(); let pinch0 = 0;
stage.addEventListener('pointerdown', e => {
  stage.setPointerCapture(e.pointerId); ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; pinch0 = Math.hypot(a.x - b.x, a.y - b.y); drag = null; return; }
  const r = stage.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
  const P = EX.k > .25 ? pickAt(x, y) : null;
  drag = { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, moved: 0, part: P && P.layer === 'orgaos' ? P : null };
  if (drag.part) EX.hold = drag.part;
  stage.classList.add('drag');
});
stage.addEventListener('pointermove', e => {
  const r = stage.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
  if (ptrs.has(e.pointerId)) ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (ptrs.size === 2) { const [a, b] = [...ptrs.values()], d = Math.hypot(a.x - b.x, a.y - b.y); if (pinch0) API.zoom(d / pinch0); pinch0 = d; return; }
  if (drag) {
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY; drag.moved += Math.abs(dx) + Math.abs(dy);
    if (drag.part) API.dragPartBy(drag.part, dx, dy); else API.drag(dx, dy);
    return;
  }
  const now = performance.now(); if (now - lastPick < 50) return; lastPick = now;
  const P = pickAt(x, y); hovP = P; stage.classList.toggle('hov', !!P); showTip(P, e.clientX, e.clientY);
});
const up = e => {
  ptrs.delete(e.pointerId); if (ptrs.size < 2) pinch0 = 0;
  if (!drag) return;
  const r = stage.getBoundingClientRect();
  if (drag.moved < 6) { const P = pickAt(e.clientX - r.left, e.clientY - r.top); select(P); }
  if (drag.part) EX.hold = null;
  drag = null; stage.classList.remove('drag');
};
stage.addEventListener('pointerup', up); stage.addEventListener('pointercancel', up);
stage.addEventListener('pointerleave', () => { if (!drag) { hovP = null; showTip(null); } });
stage.addEventListener('wheel', e => { e.preventDefault(); API.zoom(Math.exp(-e.deltaY * .0012)); }, { passive: false });
$('#zi').onclick = () => API.zoom(1.2); $('#zo').onclick = () => API.zoom(1 / 1.2); $('#zr').onclick = () => API.overview();
$('#explode input').addEventListener('input', e => { EX.kT = e.target.value / 100; hold = T + 6; });
document.querySelectorAll('.chip[data-layer]').forEach(c => c.onclick = () => setVisible(c.dataset.layer, !VIS[c.dataset.layer]));
$('#apres').onclick = () => {
  const on = !document.body.classList.contains('apres'); document.body.classList.toggle('apres', on);
  if (on && document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(() => {});
  if (!on && document.fullscreenElement) document.exitFullscreen().catch(() => {});
};
let toastT = 0;
function toast(m) { const t = $('#toast'); t.textContent = API.tr(m); t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 3200); }

/* ---------- ponte para os gestos (mesma interface da Mente) ---------- */
function scr(P) {
  v3.copy(P.center).add(P.mesh.position).applyMatrix4(P.mesh.parent.matrixWorld); v3.project(cam);
  return { x: (v3.x + 1) / 2 * W, y: (1 - v3.y) / 2 * H, ok: v3.z < 1 };
}
const API = {
  addText() {}, tr: s => s, toast,
  screen: 'mente', mode: 'corpo',
  get sel() { return selP; },
  get coverMap() { return AR.on; },
  area: () => stage.getBoundingClientRect(),
  ready: () => PARTS.length > 0,
  hover(x, y) { const P = pickAt(x, y); hovP = P; },
  unhover() { hovP = null; },
  click(x, y) { select(pickAt(x, y)); },
  grab: () => null, release() {},
  drag(dx, dy) { V.ryT += dx * .008; V.rxT = Math.max(-1.2, Math.min(1.2, V.rxT + dy * .006)); hold = T + 5; return 'Girando'; },
  zoom(f) { V.dT = Math.min(9, Math.max(1.4, V.dT / f)); hold = T + 5; },
  overview() { const was = EX.kT > 0; EX.kT = 0; select(null); V.ryT = Math.round(V.ryT / 6.2832) * 6.2832; V.rxT = .05; V.dT = HOME; V.tyT = 0; return was; },
  body: () => PARTS.length > 0,
  exploded: () => EX.k,
  explode(d) { EX.kT = Math.max(0, Math.min(1.4, EX.kT + d)); if (EX.kT > 0) { V.ryT = Math.round(V.ryT / 6.2832) * 6.2832; V.rxT = .05; } hold = T + 6; return EX.kT; },
  // Cartões do HUD: as camadas (quando separadas) e o órgão segurado ou apontado.
  parts() {
    if (!PARTS.length) return [];
    const out = [];
    if (EX.k > .3) for (const L in LAYERS) {
      if (!VIS[L]) continue;
      v3.set(0, .25, 0).applyMatrix4(LG[L].matrixWorld); v3.project(cam);
      out.push({ i: 100 + Object.keys(LAYERS).indexOf(L), x: (v3.x + 1) / 2 * W, y: (1 - v3.y) / 2 * H, ok: v3.z < 1, name: LAYERS[L].name, color: LAYERS[L].color, sub: '', held: false });
    }
    for (const P of new Set([EX.hold, selP, hovP])) if (P) { const s = scr(P); out.push({ i: P.n, ...s, name: P.name, color: P.color, sub: LAYERS[P.layer].name, held: P === EX.hold }); }
    return out;
  },
  grabPart(x, y) { if (EX.k < .25) return -1; const P = pickAt(x, y, ['orgaos']); EX.hold = P; return P ? P.n : -1; },
  dragPart(dx, dy) { if (EX.hold) this.dragPartBy(EX.hold, dx, dy); return 'Puxando o órgão'; },
  dragPartBy(P, dx, dy) {
    const rt = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 0), upv = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 1), q = new THREE.Quaternion();
    P.mesh.parent.getWorldQuaternion(q).invert(); rt.applyQuaternion(q); upv.applyQuaternion(q);
    const c = P.center.clone().add(P.mesh.position).applyMatrix4(P.mesh.parent.matrixWorld);
    const sc = 2 * cam.position.distanceTo(c) * Math.tan(cam.fov * Math.PI / 360) / H;
    P.pull.addScaledVector(rt, dx * sc).addScaledVector(upv, -dy * sc); hold = T + 5;
  },
  releasePart() { const P = EX.hold; EX.hold = null; return P ? P.n : -1; },
  hud() {
    if (!PARTS.length) return null;
    const P = p => { v3.copy(p).project(cam); return { x: (v3.x + 1) / 2 * W, y: (1 - v3.y) / 2 * H, ok: v3.z < 1 }; };
    const core = P(new THREE.Vector3(0, .25, 0).applyMatrix4(LG.orgaos.matrixWorld));
    return { k: EX.k, core, floor: [] };     // a base do holograma já é desenhada em 3D
  },
  lite(on) { PR = on ? 1 : Math.min(devicePixelRatio || 1, 1.6); R.setPixelRatio(PR); resize(); },
  noSpin() { hold = 1e9; },
  view: () => ({ ex: EX.k, exT: EX.kT, ry: V.ryT, d: V.dT, sel: selP && selP.id, hov: hovP && hovP.id, parts: PARTS.length, held: EX.hold && EX.hold.id, pull: EX.hold ? +EX.hold.pull.length().toFixed(3) : 0 }),
  find(id) { const P = PARTS.find(p => p.id === id); return P ? scr(P) : null; },
};
window.menteAPI = API;
window.corpoInfo = () => ({ parts: PARTS.length, tris: PARTS.reduce((a, p) => a + p.mesh.geometry.index.count / 3, 0), pr: PR });
load().then(() => requestAnimationFrame(frame)).catch(e => { $('#load').textContent = 'Não consegui carregar o corpo. Confira a internet e recarregue.'; console.error(e); });
})();
