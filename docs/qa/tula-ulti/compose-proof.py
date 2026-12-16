from pathlib import Path
from PIL import Image,ImageDraw
import numpy as np,json,subprocess,csv,hashlib
import sys
p=Path(sys.argv[1]);ff='C:/ffmpeg/bin/ffmpeg.exe';q=Path(__file__).parent
summary=json.loads((q/'qa-summary.json').read_text(encoding='utf-8'))
for speed in [1,3]:
 contacts=[]
 for side in ['before','after']:
  tag=f'mobile-{side}-{speed}x';r=json.loads((p/(tag+'-report.json')).read_text());frames=sorted((p/(tag+'-frames')).glob('*.jpg'));times=r['frameTimes'];contact=r['contact']['at']/1000;contacts.append(contact-times[0])
  rows=[]
  for f in frames:
   a=np.asarray(Image.open(f).convert('RGB'));rows.append({'frame':f.name,'highlightPercent':round(float((np.max(a,axis=2)>240).mean())*100,4)})
  with (p/(tag+'-glare.csv')).open('w',newline='') as f:
   w=csv.DictWriter(f,fieldnames=['frame','highlightPercent']);w.writeheader();w.writerows(rows)
  r['glare']={'maxHighlightPercent':max(x['highlightPercent'] for x in rows),'budget':11,'allFrames':len(rows),'pass':all(x['highlightPercent']<=11 for x in rows)}
  for dt,name in [(-750,'charge'),(0,'contact'),(150,'plus150'),(400,'plus400'),(1100,'aftermath')]:
   n=min(range(len(times)),key=lambda i:abs(times[i]-contact-dt/1000));Image.open(frames[n]).save(p/(tag+'-'+name+'.jpg'))
  r['contactVideoSeconds']=contact-times[0]
  release=next(x for x in r['phaseTrace'] if x['type']=='marker:release' and x['actionId']==r['contact']['actionId']);r['releaseToContactMs']=r['contact']['at']-release['at']
  summary['runs'].append({'tag':tag,**{k:v for k,v in r.items() if k in ['frames','errors','timing','glare','contact','releaseToContactMs','hpBefore','hpAfter']}})
  (p/(tag+'-report.json')).write_text(json.dumps(r,indent=2));print(tag,r['glare'])
 # Contact-align to 3s in both halves, retaining the 3x anticipation untouched.
 trims=[max(0,c-3) for c in contacts];pads=[max(0,3-c) for c in contacts]
 filt=';'.join(f'[{i}:v]trim=start={trims[i]:.6f},setpts=PTS-STARTPTS,tpad=start_duration={pads[i]:.6f}:start_mode=clone,scale=844:390,drawtext=text={label}:x=12:y=12:fontsize=20:fontcolor=white:box=1:boxcolor=black@0.6[{label.lower()}]' for i,label in enumerate(['BEFORE','AFTER']))+';[before][after]hstack=inputs=2'
 dest=p/f'tula-mobile-before-after-{speed}x.mp4'
 subprocess.run([ff,'-y','-v','error','-i',str(p/f'mobile-before-{speed}x.mp4'),'-i',str(p/f'mobile-after-{speed}x.mp4'),'-filter_complex',filt,'-t','7','-c:v','libx264','-crf','19','-pix_fmt','yuv420p','-movflags','+faststart',str(dest)],check=True)
 # Embed short visual proofs in the draft PR tree.
 (q/dest.name).write_bytes(dest.read_bytes())
 beats=['charge','contact','plus150','plus400','aftermath'];out=Image.new('RGB',(1266,5*322),(16,15,18));draw=ImageDraw.Draw(out)
 for y,name in enumerate(beats):
  for x,side in enumerate(['before','after']):
   im=Image.open(p/f'mobile-{side}-{speed}x-{name}.jpg').resize((633,293));out.paste(im,(x*633,y*322+29));draw.text((x*633+8,y*322+8),f'{side.upper()} {speed}x / {name}',fill='white')
 out.save(q/f'mobile-beats-{speed}x.jpg',quality=92);out.save(p/f'mobile-beats-{speed}x.jpg',quality=92)
(q/'qa-summary.json').write_text(json.dumps(summary,ensure_ascii=False,indent=2),encoding='utf-8')
print('Mobile contact-aligned proofs saved and staged-ready')
