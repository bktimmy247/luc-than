import subprocess, sys
from pathlib import Path
p=Path(r"C:\lt\wt-30heroes-720qa\src\domain\hero\roster-portrait.mjs")
s=p.read_text(encoding="utf-8")
anchor="  'assets/characters/bach-nhan-dong-nhan/portrait-*.webp':[56,24,18], // Authored gold face shield; centre of the shield.\n"
entry="  'assets/characters/bich-diep-thuyen-phu/portrait-*.webp':[66,19,15], // Eye centre from authored portrait grid.\n"
if entry not in s:
    if anchor not in s: raise SystemExit('anchor missing; stopped without editing')
    s=s.replace(anchor,anchor+entry,1)
    p.write_text(s,encoding='utf-8',newline='\n')
print('set landmark bich-diep-thuyen-phu [66,19,15] from visible grid: eyes centred near x66,y19; face width ~15%')
r=subprocess.run(['node',r'C:\lt\wt-30heroes-720qa\scripts\hero\portrait-landmark-check.mjs','bich-diep-thuyen-phu'],cwd=r'C:\lt\wt-30heroes-720qa',capture_output=True,text=True)
print(r.stdout+r.stderr)
sys.exit(r.returncode)
