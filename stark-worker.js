/* Detecção das mãos do Modo Stark fora da linha principal do navegador.
   Recebe quadros da câmera (ImageBitmap) e devolve os 21 pontos de cada mão.
   Assim o desenho do cérebro e a detecção rodam em paralelo. */
const MP = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.2.3';
const MODEL = 'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task';
let lm = null, delegate = '';

async function init(pref, hands) {
  const { FilesetResolver, HandLandmarker } = await import(MP + '/vision_bundle.mjs');
  const files = await FilesetResolver.forVisionTasks(MP + '/wasm', true);   // versão módulo, própria para worker
  const opts = d => ({ baseOptions: { modelAssetPath: MODEL, delegate: d }, runningMode: 'VIDEO', numHands: hands === 1 ? 1 : 2,
    minHandDetectionConfidence: .6, minHandPresenceConfidence: .6, minTrackingConfidence: .5 });
  const other = pref === 'CPU' ? 'GPU' : 'CPU';
  try { lm = await HandLandmarker.createFromOptions(files, opts(pref)); delegate = pref; }
  catch (e) { lm = await HandLandmarker.createFromOptions(files, opts(other)); delegate = other; }
}

self.onmessage = async e => {
  const m = e.data;
  if (m.type === 'init') {
    try { await init(m.delegate === 'CPU' ? 'CPU' : 'GPU', m.hands); self.postMessage({ type: 'ready', delegate }); }
    catch (err) { self.postMessage({ type: 'fail', error: String(err && err.message || err) }); }
    return;
  }
  if (m.type === 'frame') {
    const t0 = performance.now();
    let out = { type: 'res', landmarks: [], sides: [], ms: 0, ts: m.ts };
    try {
      const r = lm.detectForVideo(m.bitmap, m.ts);
      out.landmarks = (r.landmarks || []).map(h => h.map(p => ({ x: p.x, y: p.y, z: p.z })));
      out.sides = out.landmarks.map((_, i) => r.handedness?.[i]?.[0]?.categoryName || r.handednesses?.[i]?.[0]?.categoryName || 'h' + i);
    } catch (err) { out.error = String(err && err.message || err); }
    m.bitmap.close();
    out.ms = performance.now() - t0;
    self.postMessage(out);
  }
};
