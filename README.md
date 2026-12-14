# Corpo Holo — atlas 3D de anatomia (protótipo)

Corpo humano em 3D para aulas: músculos, órgãos e esqueleto que se separam em camadas,
órgãos que se puxam para fora e uma descrição curta de cada parte. Funciona com mouse,
toque e com as mãos pela câmera, com a imagem da câmera atrás do holograma (realidade aumentada).

**Abrir:** https://cleversonss.github.io/corpo-holo/

Material para ensino e explicação, não para diagnóstico.

## Como usar

- **Mouse:** arrastar gira; roda do mouse dá zoom; clique num órgão mostra o nome e a descrição.
  Com o corpo desmontado, arrastar um órgão o puxa para fora (ao soltar, ele volta).
- **Botões:** Músculos / Órgãos / Esqueleto mostram e escondem cada camada; "Desmontar" separa as
  camadas e depois espalha os órgãos; "Modo apresentação" deixa em tela cheia com letras grandes.
- **Mãos (botão da mão):** afastar as duas mãos abertas desmonta; pinça num órgão e puxar o tira do
  lugar; pinça e arraste gira; mão aberta perto ou longe dá zoom; punho fechado monta tudo de novo.

## Modelos e licença

Os modelos 3D vêm do **Z-Anatomy** (https://www.z-anatomy.com), derivados do **BodyParts3D**:

- "BodyParts3D - The Database Center for Life Science - CC-BY-SA 2.1 Japan"
- "Z-Anatomy - The open source atlas of anatomy - CC-BY-SA 4.0"

Eles foram simplificados para o navegador com `ferramentas/convert.mjs` (só esqueleto, músculos e
alguns órgãos; os rins ficaram de fora porque o modelo do Z-Anatomy inclui um rim com licença não
comercial). Este projeto (código, textos e `dados/`) é distribuída sob a mesma licença,
**Creative Commons Atribuição-CompartilhaIgual 4.0 Internacional** (CC BY-SA 4.0):
https://creativecommons.org/licenses/by-sa/4.0/deed.pt_BR

## Para desenvolver

- `index.html` + `anatomia.js`: o visualizador (Three.js, `vendor/three.min.js`).
- `stark.js` + `stark-worker.js`: o motor dos gestos com as mãos (MediaPipe, roda no aparelho; nenhuma imagem sai dele). Veio do app Mente.
- `dados/`: o corpo convertido; `ferramentas/convert.mjs` gera de novo a partir dos FBX do Z-Anatomy.
- `tests/corpo.py`: testes com mãos simuladas (`pip install playwright`). Rodam sozinhos no GitHub a cada envio.
- Depois de mudar um script, rode `python tools/versao.py` para o navegador pegar a versão nova.

Feito por Cleverson Sousa Silva.
