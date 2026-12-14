"""Mãos simuladas (os 21 pontos que o MediaPipe entrega) para testar os gestos sem câmera."""

# Mão aberta, em unidades da palma (pulso na origem, dedos para cima).
OPEN = [(0, 0), (-.3, -.15), (-.5, -.3), (-.65, -.45), (-.75, -.6),
        (-.2, -.9), (-.22, -1.25), (-.23, -1.45), (-.24, -1.65),
        (0, -1.0), (0, -1.4), (0, -1.62), (0, -1.85),
        (.2, -.92), (.22, -1.28), (.23, -1.48), (.24, -1.66),
        (.38, -.8), (.42, -1.05), (.44, -1.2), (.46, -1.35)]
PINCH = list(OPEN); PINCH[4] = (-.27, -1.6)
FIST = list(OPEN)
for t, p in ((8, (-.2, -.55)), (12, (0, -.6)), (16, (.18, -.58)), (20, (.33, -.55)), (4, (-.3, -.6))):
    FIST[t] = p

JS = """
window.H = (shape, cx, cy, side, sc) => {
  const S = sc || 0.15, A = 4/3, mx = cx, my = cy + 0.11;   // (cx,cy) = ponto entre polegar e indicador
  const lm = shape.map(([x, y]) => ({ x: mx + x * S / A, y: my + y * S, z: 0 }));
  const mid = { x: (lm[4].x + lm[8].x) / 2, y: (lm[4].y + lm[8].y) / 2 };
  const dx = cx - mid.x, dy = cy - mid.y;
  return { side, lm: lm.map(p => ({ x: p.x + dx, y: p.y + dy, z: 0 })) };
};
window.toNorm = (x, y) => { const r = menteAPI.area(), M = .12;
  return [1 - ((x / r.width) * (1 - 2 * M) + M), (y / r.height) * (1 - 2 * M) + M]; };
window.clk = 0;
window.F = (hands) => { window.clk += 33; menteStark.feed(hands, window.clk); };
"""
