// Converte os FBX do Z-Anatomy num pacote leve para o navegador:
//   corpo.bin  = posições (Int16 quantizadas) + índices de todas as peças
//   corpo.json = lista de peças (camada, grupo, nome, onde estão no .bin)
// Uso: node convert.mjs <pasta-dos-fbx> <pasta-de-saída>
import fs from 'node:fs';
import path from 'node:path';
globalThis.self = globalThis; globalThis.window = globalThis;
globalThis.document = { createElementNS: () => ({ style: {} }), createElement: () => ({ style: {}, getContext: () => null }) };
const THREE = await import('three');
const { FBXLoader } = await import('three/examples/jsm/loaders/FBXLoader.js');
const { mergeVertices, mergeGeometries } = await import('three/examples/jsm/utils/BufferGeometryUtils.js');
const { MeshoptSimplifier } = await import('meshoptimizer');
await MeshoptSimplifier.ready;

const [, , SRC, OUT] = process.argv;
const load = f => { const b = fs.readFileSync(path.join(SRC, f + '.fbx')); const r = new FBXLoader().parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength), ''); r.updateMatrixWorld(true); return r; };
// Ignora as "linhas de etiqueta" do atlas (malhas de 12 triângulos com nome terminado em j/i) e os planos de corte.
const tri = o => (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3;
const meshesOf = root => { const m = new Map(); root.traverse(o => { if (o.isMesh && tri(o) > 16 && !/[ji]$/.test(o.name) && !/Cross_Section/.test(o.name)) m.set(o.name, o); }); return m; };

// Geometria em coordenadas do mundo, só com posição, vértices soldados.
function worldGeo(objs) {
  const gs = objs.map(o => { const g = new THREE.BufferGeometry(); g.setAttribute('position', o.geometry.attributes.position.clone()); if (o.geometry.index) g.setIndex(o.geometry.index.clone()); g.applyMatrix4(o.matrixWorld); return g.index ? g.toNonIndexed() : g; });
  const g = gs.length > 1 ? mergeGeometries(gs) : gs[0];
  return mergeVertices(g, 1e-3);
}
function simplify(g, ratio) {
  const pos = g.attributes.position.array, idx = new Uint32Array(g.index.array);
  const target = Math.max(36, Math.floor(idx.length * ratio / 3) * 3);
  if (target >= idx.length) return { pos, idx };
  let [out] = MeshoptSimplifier.simplify(idx, pos, 3, target, 0.02, []);
  if (out.length < 36) out = idx;
  // compacta os vértices usados
  const map = new Int32Array(pos.length / 3).fill(-1), np = []; const ni = new Uint32Array(out.length);
  for (let i = 0; i < out.length; i++) { const v = out[i]; if (map[v] < 0) { map[v] = np.length / 3; np.push(pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2]); } ni[i] = map[v]; }
  return { pos: new Float32Array(np), idx: ni };
}

const ORGANS = {
  coracao: { f: 'CardioVascular41', m: ['Right_atrium', 'Right_ventricle', 'Left_ventricle', 'Left_atrium'] },
  aorta: { f: 'CardioVascular41', m: ['Ascending_aorta', 'Aortic_arch', 'Thoracic_aorta', 'Abdominal_aorta'] },
  pulmao_d: { f: 'VisceralSystem100', m: ['Superior_lobe_of_right_lung', 'Middle_lobe_of_right_lung', 'Inferior_lobe_of_right_lung'] },
  pulmao_e: { f: 'VisceralSystem100', m: ['Superior_lobe_of_left_lung', 'Inferior_lobe_of_left_lung'] },
  traqueia: { f: 'VisceralSystem100', m: ['Trachea'] },
  esofago: { f: 'VisceralSystem100', m: ['Oesophagus'] },
  figado: { f: 'VisceralSystem100', m: ['Liver'] },
  vesicula: { f: 'VisceralSystem100', m: ['Gallbladder'] },
  estomago: { f: 'VisceralSystem100', m: ['Stomach'] },
  pancreas: { f: 'VisceralSystem100', m: ['Pancreas'] },
  int_delgado: { f: 'VisceralSystem100', m: ['Duodenum', 'Jejunum'] },
  int_grosso: { f: 'VisceralSystem100', m: ['Ascending_colon', 'Transverse_colon', 'Descending_colon', 'Sigmoid_colon', 'Vermiform_appendix'] },
  bexiga: { f: 'VisceralSystem100', m: ['Urinary_bladder'] },
  tireoide: { f: 'VisceralSystem100', m: ['Thyroid_gland'] },
};
// Grupos do esqueleto pela posição (cm; +x é o lado esquerdo do corpo).
function boneGroup(c) {
  const ax = Math.abs(c.x), side = c.x > 0 ? 'e' : 'd';
  if (c.y > 148) return 'cranio';
  if (c.y <= 76) return 'perna_' + side;
  if (ax > 17.5) return 'braco_' + side;
  if (ax < 4 && c.z < -1.5 && c.y > 78) return 'coluna';
  if (c.y <= 102) return 'pelve';
  return 'torax';
}
function muscleGroup(c) {
  const ax = Math.abs(c.x), side = c.x > 0 ? 'e' : 'd';
  if (c.y > 146) return 'cabeca';
  if (c.y <= 78) return 'perna_' + side;
  if (ax > 16) return 'braco_' + side;
  return 'tronco';
}

const BOX = { min: [-46, -1, -26], max: [46, 176, 26] };
const parts = [], bufs = []; let byte = 0;
function push(id, layer, group, name, pos, idx) {
  const q = new Int16Array(pos.length);
  for (let i = 0; i < pos.length; i++) { const a = i % 3, t = (pos[i] - BOX.min[a]) / (BOX.max[a] - BOX.min[a]); q[i] = Math.round(Math.min(1, Math.max(0, t)) * 65535 - 32768); }
  const vc = pos.length / 3, big = vc > 65535, I = big ? new Uint32Array(idx) : new Uint16Array(idx);
  const pad = b => { const r = (4 - (b.byteLength % 4)) % 4; return r ? Buffer.alloc(r) : null; };
  const pv = Buffer.from(q.buffer), pi = Buffer.from(I.buffer);
  const part = { id, layer, group, name, v: [byte, vc] };
  bufs.push(pv); byte += pv.length; const p1 = pad(pv); if (p1) { bufs.push(p1); byte += p1.length; }
  part.i = [byte, idx.length, big ? 1 : 0];
  bufs.push(pi); byte += pi.length; const p2 = pad(pi); if (p2) { bufs.push(p2); byte += p2.length; }
  parts.push(part);
}

const roots = {};
const R = f => (roots[f] ??= meshesOf(load(f)));
let tris = { orgaos: 0, esqueleto: 0, musculos: 0 };

// Órgãos: cada um vira uma peça.
for (const [id, o] of Object.entries(ORGANS)) {
  const ms = R(o.f), objs = o.m.map(n => ms.get(n)).filter(Boolean);
  if (!objs.length) { console.log('faltou', id); continue; }
  const g = worldGeo(objs), s = simplify(g, Math.min(1, 4200 / (g.index.count / 3)));
  push(id, 'orgaos', id, o.m.join(','), s.pos, s.idx); tris.orgaos += s.idx.length / 3;
}
// Esqueleto e músculos: ossos/músculos juntados por grupo.
for (const [layer, f, grp, budget] of [['esqueleto', 'SkeletalSystem100', boneGroup, 75000], ['musculos', 'MuscularSystem100', muscleGroup, 95000]]) {
  const ms = R(f), groups = {};
  let total = 0;
  for (const [n, o] of ms) { const b = new THREE.Box3().setFromObject(o), c = b.getCenter(new THREE.Vector3()); (groups[grp(c)] ??= []).push(o); total += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; }
  const ratio = Math.min(1, budget / total);
  for (const [gid, objs] of Object.entries(groups)) {
    // simplifica osso a osso (preserva peças pequenas) e junta
    const P = [], I = []; let vo = 0;
    for (const o of objs) {
      const g = worldGeo([o]), s = simplify(g, ratio);
      if (s.idx.length < 36) continue;
      P.push(s.pos); for (const k of s.idx) I.push(k + vo); vo += s.pos.length / 3;
    }
    const pos = new Float32Array(P.reduce((a, p) => a + p.length, 0)); let off = 0; for (const p of P) { pos.set(p, off); off += p.length; }
    push(layer + ':' + gid, layer, gid, objs.length + ' peças', pos, I); tris[layer] += I.length / 3;
  }
}
fs.mkdirSync(OUT, { recursive: true });
fs.writeFileSync(path.join(OUT, 'corpo.bin'), Buffer.concat(bufs));
fs.writeFileSync(path.join(OUT, 'corpo.json'), JSON.stringify({ box: BOX, parts }));
console.log(JSON.stringify({ tris, mb: (byte / 1e6).toFixed(2), parts: parts.length }));
