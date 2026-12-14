"""Testes do Corpo Holo: carrega o corpo, mouse, camadas e gestos com mãos simuladas.
Uso:  python tests/corpo.py   (MENTE_CHROME=/caminho/do/chrome opcional)
"""
import asyncio, functools, http.server, os, pathlib, sys, threading
from playwright.async_api import async_playwright

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from maos import OPEN, PINCH, FIST, JS  # noqa: E402

ROOT = pathlib.Path(__file__).resolve().parent.parent
FAILS = []
def check(ok, msg):
    print(("  ok   " if ok else "  FALHA ") + msg)
    if not ok: FAILS.append(msg)

class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass

async def run(pg, shapes, frames):
    for f in frames:
        await pg.evaluate("([s,f]) => F(f.map(([k,x,y,side,sc]) => H(s[k], x, y, side, sc)))", [shapes, f])

async def main():
    srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Q, directory=str(ROOT)))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    base = f"http://127.0.0.1:{srv.server_port}"
    shapes = {"open": OPEN, "pinch": PINCH, "fist": FIST}
    async with async_playwright() as p:
        exe = os.environ.get("MENTE_CHROME")
        b = await p.chromium.launch(args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"], **({"executable_path": exe} if exe else {}))
        pg = await b.new_page(viewport={"width": 1300, "height": 760})
        errs = []
        pg.on("pageerror", lambda e: errs.append(str(e)))
        pg.on("console", lambda m: m.type == "error" and errs.append(m.text))
        await pg.goto(base + "/index.html")
        await pg.wait_for_function("window.corpoInfo && corpoInfo().parts > 20", timeout=30000)
        await pg.wait_for_timeout(800)
        await pg.add_script_tag(content=JS)
        await pg.evaluate("menteAPI.noSpin()")
        info = await pg.evaluate("corpoInfo()")
        check(info["parts"] >= 25, f"corpo carregado ({info['parts']} peças, {info['tris']:.0f} triângulos)")
        check(await pg.locator("#zstark").count() == 1, "botão do Modo Stark aparece")

        # Mouse: clicar no coração mostra o nome.
        c = await pg.evaluate("menteAPI.find('coracao')")
        await pg.mouse.click(c["x"], c["y"]); await pg.wait_for_timeout(300)
        v = await pg.evaluate("menteAPI.view()")
        check(v["sel"] == "coracao" and await pg.locator("#info h2").inner_text() == "Coração", f"clique no coração mostra o nome ({v['sel']})")

        # Camadas: esconder os músculos.
        await pg.click(".chip[data-layer=musculos]")
        check(await pg.evaluate("document.querySelector('.chip[data-layer=musculos]').classList.contains('off')"), "botão esconde os músculos")
        await pg.click(".chip[data-layer=musculos]")

        # Gestos: girar com pinça.
        ry0 = (await pg.evaluate("menteAPI.view()"))["ry"]
        await run(pg, shapes, [[["pinch", .5, .5, "Right"]]] + [[["pinch", .5 - i * .02, .5, "Right"]] for i in range(1, 10)])
        ry1 = (await pg.evaluate("menteAPI.view()"))["ry"]
        check(abs(ry1 - ry0) > .3, f"pinça e arraste gira o corpo ({ry0:.2f} → {ry1:.2f})")
        await run(pg, shapes, [[["open", .3, .5, "Right"]]] * 3)

        # Duas mãos abertas se afastando: desmonta.
        await run(pg, shapes, [[["open", .42 - i * .025, .5, "Right"], ["open", .58 + i * .025, .5, "Left"]] for i in range(10)])
        v = await pg.evaluate("menteAPI.view()")
        check(v["exT"] > .8, f"afastar as mãos desmonta o corpo ({v['exT']:.2f})")
        await run(pg, shapes, [[["open", .5, .5, "Right"]]] * 2)
        await pg.wait_for_timeout(1800)
        await pg.evaluate("document.querySelector('#stkHelp') && document.querySelector('#stkHelp').classList.add('off')")
        await pg.screenshot(path="/tmp/corpo-desmontado.png")

        # Pinça num órgão e puxar.
        c = await pg.evaluate("menteAPI.find('figado')")
        x, y = await pg.evaluate(f"toNorm({c['x']}, {c['y']})")
        await run(pg, shapes, [[["open", x, y, "Right"]]] * 12 + [[["pinch", x, y, "Right"]]] + [[["pinch", x - i * .012, y + i * .006, "Right"]] for i in range(1, 12)])
        v = await pg.evaluate("menteAPI.view()")
        check(v["held"] == "figado" and v["pull"] > .05, f"pinça no fígado puxa o órgão ({v['held']}, {v['pull']})")
        await pg.screenshot(path="/tmp/corpo-puxando.png")
        await run(pg, shapes, [[["open", x - .13, y + .06, "Right"]]] * 2)
        await pg.wait_for_timeout(1500)
        v = await pg.evaluate("menteAPI.view()")
        check(not v["held"], "soltar a pinça devolve o órgão")

        # Punho fechado: remonta.
        await run(pg, shapes, [[["fist", .5, .5, "Right"]]] * 26)
        v = await pg.evaluate("menteAPI.view()")
        check(v["exT"] == 0, f"punho fechado monta o corpo de novo ({v['exT']})")

        check(not errs, "sem erros de JavaScript" + (f": {errs[:3]}" if errs else ""))
        await b.close()
    srv.shutdown()
    print("\n" + ("Tudo certo." if not FAILS else f"{len(FAILS)} falha(s)."))
    sys.exit(1 if FAILS else 0)

if __name__ == "__main__":
    asyncio.run(main())
