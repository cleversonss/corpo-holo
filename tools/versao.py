"""Atualiza o ?v= dos scripts no index.html para o navegador baixar a versão nova depois de cada mudança."""
import hashlib, pathlib, re
root = pathlib.Path(__file__).resolve().parent.parent
v = hashlib.sha1(b"".join((root / p).read_bytes() for p in ["anatomia.js", "stark.js", "stark-worker.js", "dados/corpo.json"])).hexdigest()[:8]
h = root / "index.html"
t = re.sub(r'src="(anatomia\.js|stark\.js)(?:\?v=[0-9a-f]+)?"', rf'src="\1?v={v}"', h.read_text(encoding="utf-8"))
h.write_text(t, encoding="utf-8")
print("versão", v)
