#!/usr/bin/env python3
"""Rebuild src/ui/folded/summon-reveal-v1-{head,body}.html from their sources (summon-altar.css; summon-fx.js,
summon-altar.js, summon-reveal.js). tests/progression-guidance.test.mjs checks the fragments hold the sources verbatim.
Usage: python3 scripts/ui/fold-summon-reveal.py [--check]"""
import os, sys
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
R = lambda p: open(os.path.join(ROOT, p), encoding='utf8').read()
HEAD = 'src/ui/folded/summon-reveal-v1-head.html'
BODY = 'src/ui/folded/summon-reveal-v1-body.html'
head = R(HEAD)
css_end = head.index('\n\n@font-face')  # the reveal CSS after the altar CSS stays as is
new_head = '<style id="hv-summon-reveal-css">' + R('src/ui/summon-altar.css').strip() + head[css_end:]
new_body = ('<script id="hv-summon-reveal-js">' + R('src/ui/summon-fx.js').strip() + '\n\n'
            + R('src/ui/summon-altar.js').strip() + '\n\n' + R('src/ui/summon-reveal.js').strip() + '\n</script>\n')
if '--check' in sys.argv:
    ok = R(HEAD) == new_head and R(BODY) == new_body
    print('IN SYNC' if ok else 'OUT OF SYNC'); sys.exit(0 if ok else 1)
open(os.path.join(ROOT, HEAD), 'w', encoding='utf8').write(new_head)
open(os.path.join(ROOT, BODY), 'w', encoding='utf8').write(new_body)
print('folded')
