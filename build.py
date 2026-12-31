"""Bundle game and original assets as a self-contained, offline HTML file."""
import base64
import json
import os
from pathlib import Path
import subprocess
import tempfile

os.chdir(Path(__file__).resolve().parent)
modules = Path("node_modules").resolve()
three = Path(os.environ.get("THREE_DIR", modules / "three"))
esbuild = Path(os.environ.get("ESBUILD_BIN", modules / ".bin/esbuild"))
with tempfile.TemporaryDirectory() as tmp:
    out = Path(tmp) / "game.js"
    subprocess.run([str(esbuild), "src/game.js", "--minify", "--bundle",
                    f"--outfile={out}", f"--alias:three={three}"], check=True)
    script = out.read_text().replace("</script", "<\\/script")

mime = {".jpg": "image/jpeg", ".png": "image/png", ".hdr": "application/octet-stream"}
assets = {}
for path in sorted(Path("src/assets").iterdir()):
    if path.suffix in mime and path.stem not in {"ash","oak"} and not path.stem.startswith("pavement_02"):
        assets[path.stem] = f"data:{mime[path.suffix]};base64," + base64.b64encode(path.read_bytes()).decode()
for path in sorted(Path("src/models").glob("*.glb")):
    if path.stem == "clipped-hedge-straight":
        continue
    assets[path.name] = "data:model/gltf-binary;base64," + base64.b64encode(path.read_bytes()).decode()
for ext, kind in [("wasm", "application/wasm"), ("js", "text/javascript")]:
    path = three / "examples/jsm/libs/basis" / ("basis_transcoder." + ext)
    assets[path.name] = "data:" + kind + ";base64," + base64.b64encode(path.read_bytes()).decode()
licenses = (three / "LICENSE").read_text() + "\n" + Path("src/assets/EZ-Tree-LICENSE").read_text()
licenses += "\nMeshoptimizer, Copyright (c) 2016-2022 Arseny Kapoulkine, MIT (terms as above).\n"
licenses += "Basis Universal, Binomial LLC\n" + Path("src/assets/Basis-LICENSE").read_text()
html = Path("src/template.html").read_text().replace("/*CREDITS*/", licenses)
html = html.replace("/*ASSETS*/", json.dumps(assets)).replace("/*GAME*/", script)
Path("index.html").write_text(html)

# Both entry points work offline without an adjacent files directory.
drive = html.replace('<html lang="zh-CN">', '<html lang="zh-CN" data-drive>', 1)
drive = drive.replace("<title>早八之前 · First Bell", "<title>早八之前 · 驾车快览", 1)
Path("开车版.html").write_text(drive)
