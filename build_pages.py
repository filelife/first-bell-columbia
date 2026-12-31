"""Export the verified offline build as two Pages entries with shared assets."""
from pathlib import Path
import base64
import hashlib
import json
import re

root = Path(__file__).resolve().parent
site = root / 'docs'
media = site / 'media'
media.mkdir(parents=True, exist_ok=True)
extensions = {'image/jpeg': '.jpg', 'image/png': '.png',
              'application/octet-stream': '.hdr', 'model/gltf-binary': '.glb',
              'application/wasm': '.wasm', 'text/javascript': '.js'}
urls = {}
for source, target in [('index.html','index.html'), ('开车版.html','drive.html')]:
    prefix, payload = (root/source).read_text(encoding='utf-8').split('const ASSETS=',1)
    data, suffix = payload.split(';</script>',1)
    assets = json.loads(data)
    if urls and urls.keys() != assets.keys():
        raise ValueError("Different asset sets in the two offline builds")
    for key, uri in assets.items():
        if not re.fullmatch(r'[a-zA-Z0-9_-]+(?:\.(?:glb|js|wasm))?', key):
            raise ValueError(key)
        mime, encoded = uri[5:].split(';base64,',1)
        raw = base64.b64decode(encoded, validate=True)
        ext = extensions[mime]
        name = key if key.endswith(ext) else key + ext
        path = media / name
        url = 'media/' + name + '?v=' + hashlib.sha256(raw).hexdigest()[:12]
        if key in urls:
            if urls[key] != url or path.read_bytes() != raw:
                raise ValueError('Asset mismatch for ' + key)
        else:
            path.write_bytes(raw)
            urls[key] = url
    body = prefix + 'const ASSETS=' + json.dumps(urls) + ';</script>' + suffix
    (site/target).write_text(body,encoding='utf-8')
    print(target, len(body.encode()), 'bytes')
(site/'.nojekyll').touch()
print(len(urls),'verified shared resources')
