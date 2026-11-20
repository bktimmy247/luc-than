import zipfile, wave, struct, math, shutil
from pathlib import Path

zip_path=Path(r"C:\Users\Admin\Downloads\FULL_KIEMTHECHUAN\KIEMTHE-VFX-SFX-FULL-20261017.zip")
out=Path(r"C:\lt\packs\_qa\kinhho-sfx-preview")
out.mkdir(parents=True,exist_ok=True)
# Candidate cast cues for Emei (brief element Thuy maps to Emei); source SFX suffix `_c`.
codes=['cy_fjcx_c','em_chpd_c','em_fxsy_c','em_jdfg_c','em_jyfg_c','em_pxcy_c','em_sxtg_c','em_yqxc_c','em_yyzq_c']
with zipfile.ZipFile(zip_path) as z:
  names=set(z.namelist())
  for code in codes:
    entry=f'SKILLPACK/sfx/emei/{code}.wav'
    if entry not in names:
      print('MISSING',entry);continue
    p=out/f'{code}.wav'; p.write_bytes(z.read(entry))
    with wave.open(str(p),'rb') as w:
      n=w.getnframes(); sr=w.getframerate(); ch=w.getnchannels(); sw=w.getsampwidth(); raw=w.readframes(n)
      if sw==2:
        vals=struct.unpack('<'+'h'*(len(raw)//2),raw)
        peak=max(abs(x) for x in vals)/32768
        rms=math.sqrt(sum(x*x for x in vals)/max(1,len(vals)))/32768
      else: peak=rms=0
      print(f'{code}\t{n/sr:.3f}s\t{sr}Hz\t{ch}ch\tpeak={peak:.3f}\trms={rms:.3f}\t{p}')
# Copy the currently integrated two action cues for direct owner comparison.
for role in ['basic','ultimate','ultimate-vfx']:
  src=Path(r'C:\lt\wt-30heroes-720qa\assets\audio\sfx\kinh-ho-yeu')/f'{role}.wav'
  if src.exists():
    dst=out/f'current-{role}.wav';shutil.copy2(src,dst)
    with wave.open(str(dst),'rb') as w:
      print(f'current-{role}\t{w.getnframes()/w.getframerate():.3f}s\t{w.getframerate()}Hz\t{w.getnchannels()}ch\t{dst}')
