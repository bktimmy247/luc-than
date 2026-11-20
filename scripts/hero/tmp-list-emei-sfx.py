import json,sys
sys.stdout.reconfigure(encoding='utf-8')
d=json.load(open(r'C:\Users\Admin\aicoworker\openclaw\workspace-main\knowledge\kiemthe-skillpack\data\skillpack.json',encoding='utf-8'))
s=[e for e in d['sfx'] if e.get('phai')=='emei']
print('EMEI',len(s))
for e in s:
    print(e.get('ma'),e.get('file'))
