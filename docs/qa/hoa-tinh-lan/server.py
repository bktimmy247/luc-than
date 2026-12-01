import http.server, sys, os
from urllib.parse import urlsplit, unquote
DIST = r'C:\lt\luc-than-main\dist'
WT = r'C:\lt\wt-hoa-tinh-lan'
os.chdir(DIST)
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
    def translate_path(self, path):
        p = unquote(urlsplit(path).path)
        if p == '/battle.html': return WT + r'\.qa\battle-overlay.html'
        for pre in ('/assets/characters/hoa-tinh-lan/', '/assets/audio/sfx/hoa-tinh-lan/'):
            if p.startswith(pre): return os.path.join(WT, p.lstrip('/').replace('/', os.sep))
        return super().translate_path(path)
http.server.ThreadingHTTPServer(('127.0.0.1', int(sys.argv[1])), H).serve_forever()
