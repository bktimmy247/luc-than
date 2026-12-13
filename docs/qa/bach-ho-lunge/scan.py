import re, sys
from pathlib import Path
files = [
    r"C:\lt\wt-bach-ho-lunge\src\runtime\authored-hero.js",
    r"C:\lt\wt-bach-ho-lunge\assets\characters\bach-ho-sat-than\hero.json",
    r"C:\lt\wt-bach-ho-lunge\battle.html",
    r"C:\lt\wt-bach-ho-lunge\docs\qa\bach-ho-lunge\PROGRESS.md",
]
bad = re.compile("Ã|Â|á»|Ä|Æ|â€|â€¢|\ufffd")
ok = True
for f in files:
    b = Path(f).read_bytes()
    crlf = b.count(b"\r\n")
    txt = b.decode("utf-8")
    hits = bad.findall(txt)
    print(f"{Path(f).name}: CRLF={crlf} mojibake={len(hits)}")
    if crlf or hits:
        ok = False
print("CLEAN" if ok else "PROBLEM")