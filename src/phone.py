"""Temporary, read-only LAN player. Expose only the game and its bundled assets."""
import base64
import ipaddress
import json
from pathlib import Path
import secrets
import subprocess
import tempfile
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlsplit

HERE = Path(__file__).resolve().parent
PRIVATE = tuple(map(ipaddress.ip_network, ('10.0.0.0/8', '172.16.0.0/12', '192.168.0.0/16')))


def address():
    for port in ('en0', 'en1', 'en2', 'en3', 'en4', 'en5'):
        info = subprocess.run(['/usr/sbin/ipconfig', 'getifaddr', port], capture_output=True, text=True)
        if not info.returncode and info.stdout.strip():
            ip = ipaddress.ip_address(info.stdout.strip())
            if any(ip in network for network in PRIVATE):
                return str(ip)
    raise SystemExit('没有找到局域网地址。请把 Mac 和手机连接到同一个家庭 Wi-Fi 后再次双击。')


def bundle(path):
    # Removing the 60 MB inline data block from the phone HTML reduces peak parse memory.
    page = path.read_text(encoding='utf-8')
    prefix, payload = page.split('const ASSETS=', 1)
    data, suffix = payload.split(';</script>', 1)
    urls, files = {}, {}
    for key, uri in json.loads(data).items():
        name = 'media/' + key
        fmt, raw = uri.split(',', 1)
        files[name] = (fmt[5:].split(';')[0], base64.b64decode(raw))
        urls[key] = name
    body = prefix + 'const ASSETS=' + json.dumps(urls) + ';</script>' + suffix
    files[''] = ('text/html; charset=utf-8', body.encode())
    return files


def qr(url):
    result = subprocess.run(['/usr/bin/osascript', '-l', 'JavaScript', str(HERE/'phone_qr.js'), url],
                            capture_output=True, text=True)
    return result.stdout.strip() if result.returncode == 0 else ''


def serve(ip, game):
    files = bundle(game)
    prefix = '/' + secrets.token_urlsafe(18) + '/'

    class Player(BaseHTTPRequestHandler):
        def log_message(self, *args):
            pass

        def do_GET(self):
            path = urlsplit(self.path).path
            if not path.startswith(prefix) or path[len(prefix):] not in files:
                self.send_error(404)
                return
            mime, data = files[path[len(prefix):]]
            self.send_response(200)
            self.send_header('Content-Type', mime)
            self.send_header('Content-Length', str(len(data)))
            self.send_header('Cache-Control', 'private, max-age=7200')
            self.send_header('Referrer-Policy', 'no-referrer')
            self.send_header('Cross-Origin-Resource-Policy', 'same-origin')
            self.send_header('X-Content-Type-Options', 'nosniff')
            self.end_headers()
            try:
                self.wfile.write(data)
            except (BrokenPipeError, ConnectionResetError):
                pass

    server = ThreadingHTTPServer((ip, 0), Player)
    return server, 'http://' + ip + ':' + str(server.server_port) + prefix


def main():
    server, url = serve(address(), HERE.parent/'index.html')
    print('早八之前 · 手机畅玩\n连接同一 Wi-Fi 后，扫描二维码或在手机浏览器打开\n' + url +
          '\n保持此窗口打开。结束时按 Control + C，或关闭此窗口。', flush=True)
    code = qr(url)
    with server, tempfile.TemporaryDirectory() as directory:
        if code:
            page = Path(directory)/'手机扫码.html'
            page.write_text(f"""<!DOCTYPE html><html lang="zh"><meta charset="utf-8"><title>早八之前 · 手机畅玩</title>
<style>body{{background:#102333;color:#fff;font:16px/1.6 system-ui;text-align:center;margin:7vh auto}}h1{{margin:.3em 0}}
small,a{{color:#ffda83}}img{{display:block;width:min(42vh,340px);padding:40px;background:#fff;image-rendering:pixelated;margin:25px auto;border-radius:18px}}p{{color:#cbdce7}}</style>
<small>FIRST BELL　 /　 COLUMBIA, SC</small><h1>用手机相机扫码开始</h1>手机与这台 Mac 连接同一 Wi-Fi
<img alt="手机游戏链接" src="data:image/png;base64,{code}"><a href="{url}">{url}</a>
<p>进入后选择步行或驾车。保持 Mac 唤醒与终端窗口打开。<br>关闭终端或按 Control + C 即可停止分享。</p></html>""", encoding='utf-8')
            subprocess.run(['/usr/bin/open', str(page)], check=False)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            print('已关闭游戏分享。')


if __name__ == '__main__':
    main()
