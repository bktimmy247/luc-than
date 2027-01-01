"""Tiếng chiêu cắt thẳng từ tiếng của clip quay tướng (không trộn, không tự tổng hợp).

  python3 scripts/hero/clip-sfx.py [slug ...]

Nguồn: asset-sources/clip-audio/<slug>/<clip>.aac (rãnh tiếng gốc của clip). Mỗi dòng bên dưới:
  vai: (clip, mốc chạm trong clip (s), lấy trước mốc bao lâu, lấy sau mốc bao lâu, độ to 100 ms lớn nhất (dB), đỉnh)
"lấy trước" bằng đúng quãng từ lúc cue phát tới lúc chạm trong trận, nên cú chạm trong tiếng rơi trúng cú chạm trên hình.
"""
import hashlib, json, re, subprocess, sys, wave
from pathlib import Path

import numpy as np

SR = 44100
ROOT = Path(__file__).resolve().parents[2]
CUTS = {
    'lan-vu': {
        'basic': ('atk', 1.172, .41, .0, -16.7, .55),          # lông và vải quất gió, lân há miệng
        'basic-hit': ('atk', 1.172, .006, 1.0, -10.5, .85),    # hàm gỗ sập
        'ultimate': ('ulti', 1.056, .72, .0, -22, .4),         # thụp lấy đà rồi bật
        'ultimate-hop-1': ('ulti', 1.056, .008, .34, -13.5, .75),
        'ultimate-hop-2': ('ulti', 1.606, .008, .29, -13.5, .75),
        'ultimate-hop-3': ('ulti', 1.904, .008, .44, -13.5, .75),
        'ultimate-rise': ('ulti', 2.856, .66, .0, -15, .6),    # nâng đầu lân, hàm khép sát trước cú giáng
        'ultimate-hit': ('ulti', 2.856, .006, .75, -9, .92),   # giáng cả đầu lân xuống
    },
    'kim-tien': {
        'basic': ('atk', 1.306, .39, .0, -17.1, .55),          # hất kéo khỏi vai
        'basic-hit': ('atk', 1.306, .006, .75, -11.2, .85),    # hai lưỡi sập, thép ngân
        'ultimate': ('ulti', 1.356, .77, .0, -15.5, .7),       # xoay kéo, mở lưỡi
        'ultimate-snap-1': ('ulti', 1.356, .01, .36, -11.1, .85),
        'ultimate-snap-2': ('atk', 1.306, .01, .5, -10.3, .88),  # clip tuyệt kỹ chỉ có một nhát sập, nhát hai lấy nhát sập ở clip đòn đánh
        'ultimate-turn': ('ulti', 2.21, .49, .0, -19, .4),     # quay lưng, vải quệt gió
        'ultimate-chop': ('ulti', 3.0, .49, .0, -13.5, .75),   # xoay người bổ
        'ultimate-hit': ('ulti', 3.0, .006, 1.0, -9, .92),     # kéo cắm xuống đất, ngân dài
    },
    'vong-trieu': {
        'basic': ('atk', 1.17, .22, .0, -17, .55),             # cần tre quất vút
        'basic-hit': ('atk', 1.17, .006, .8, -11.5, .85),      # lưỡi câu cắm, nước toé
        'giat': ('atk', 1.0, .03, .16, -15, .7),               # dây câu giật tách
        'ultimate': ('tuyet-ky', .84, .34, .0, -17, .55),       # vung cần, dây rít
        'ultimate-moc': ('tuyet-ky', .84, .01, .9, -14, .8),     # lưỡi câu móc vào mặt trăng, dây căng, trăng nứt
        'ultimate-giat': ('tuyet-ky', 2.3, .09, .5, -13, .75),   # giật cần, trăng đứt khỏi trời
        'ultimate-hit': ('tuyet-ky', 2.8, .006, 1.2, -9, .92),   # mặt trăng nện xuống nước, vỡ tung
        'hit': ('hit', .6, .01, .32, -15, .7),
    },
    'lim-nuong': {
        'basic': ('atk', 1.05, .36, .0, -19, .5),              # vung cánh cổng
        'basic-hit': ('atk', 1.05, .006, 1.0, -10.5, .88),     # gỗ lim nện vào giáp
        'ultimate': ('tuyet-ky', 1.77, 1.1, .0, -15.5, .6),      # cổng kẹt mở, gió hút vào
        'ultimate-khep': ('tuyet-ky', 1.77, .01, .86, -10.5, .9), # cổng đóng sầm, bên trong húc thình thình
        'ultimate-hit': ('tuyet-ky', 2.96, .04, 1.05, -8.5, .93), # cửa bung tung, bụi và ngói rơi
        'hit': ('hit', .56, .01, .34, -15, .7),
    },
    'luu-ly': {
        'basic': ('atk', 1.21, .25, .0, -18, .5),              # vung ống thổi
        'basic-hit': ('atk', 1.21, .006, .5, -11.5, .85),      # đầu thuỷ tinh đập vỡ
        'hut': ('ulti', .5, .02, .4, -19, .5),                 # hơi hút vào bình
        'va-binh': ('hit', .54, .01, .42, -13.5, .8),       # bình vỡ
        'ultimate': ('tuyet-ky', 2.02, .9, .0, -17, .55),        # thổi quả cầu phồng lên, nâng lên trời
        'ultimate-no': ('tuyet-ky', 2.02, .006, 1.0, -11, .85),  # quả cầu nổ, thuỷ tinh lỏng rơi
        'ultimate-nut': ('vo-kinh', 2.7, .47, .0, -20, .5),      # kính nứt tách tách
        'ultimate-hit': ('vo-kinh', 2.7, .02, 1.1, -10, .9),     # vỏ kính vỡ tung
        'hit': ('hit', 1.0, .05, .3, -15, .7),
    },
    'xuyen-son': {
        'basic': ('atk', .89, .47, .26, -17, .6),              # cắm vuốt, chui xuống đất
        'basic-hit': ('atk', 1.59, .24, .95, -11, .88),        # đất nứt, trồi lên, vuốt quét
        'ultimate': ('ulti', 1.75, 1.33, -.40, -14.5, .7),     # bật lên, cuộn tròn khoan xuống
        'ultimate-sut': ('ho', .69, .01, 1.0, -13.5, .75),     # nền nứt rồi sụp
        'ultimate-vuot-1': ('atk', 1.60, .11, .27, -13, .78),  # trồi lên vuốt một nhát
        'ultimate-vuot-2': ('atk', 1.86, .11, .30, -13, .78),
        'ultimate-vuot-3': ('ulti', 1.86, .11, .28, -13, .78),
        'ultimate-len': ('ulti', 1.10, .06, .34, -14, .72),    # phá đất vọt lên
        'ultimate-hit': ('ulti', 2.42, .11, 1.3, -9, .93),     # giáng vuốt
        'ultimate-no': ('ho', 2.60, .03, 1.1, -12.5, .8),      # sáu miệng hố nổ tung
        'hit': ('hit', .60, .01, .34, -15, .7),
    },
    'dong-co': {
        'basic-hit': ('atk', .92, .05, 1.25, -11, .88),        # quyền tung, ba vòng đồng ngân rồi vỡ
        'ultimate': ('vfx', .70, .02, .5, -15, .7),            # mặt trống trải ra
        'ultimate-nhip-1': ('ulti', 1.33, .04, .55, -11, .85), # giậm nhịp một
        'ultimate-nhip-2': ('vfx', 1.20, .04, .6, -10, .88),   # giậm nhịp hai
        'ultimate-hit': ('ulti', 2.60, .04, 1.2, -8.5, .93),   # hai nắm đấm nện mặt trống
        'ultimate-long': ('vfx', 2.40, .0, 1.2, -12.5, .8),    # vòng lông đồng dựng lên
        'hit': ('hit', .62, .02, .4, -15, .7),
    },
    'bach-tu': {
        'basic-hit': ('atk', .97, .12, .9, -11, .88),          # lưỡi sứ quạt và vỡ
        'ultimate': ('ulti', .92, .04, 1.0, -12, .85),         # thân nứt vỡ, mảnh xoáy
        'ultimate-loc': ('vfx', 1.5, .0, 1.15, -14.5, .75),    # lốc bát sứ cuốn qua
        'ultimate-rap': ('ulti', 2.58, .2, .35, -17, .6),      # mảnh ráp lại
        'ultimate-hit': ('vfx', 2.72, .04, 1.25, -8.5, .93),   # hoa sứ nở tung
        'hit': ('hit', .52, .02, .35, -15, .7),
    },
    'anh-dang': {
        'basic': ('atk', .82, .30, .25, -17, .6),              # chìm vào bóng
        'basic-hit': ('atk', 1.68, .17, .7, -12, .85),         # lưỡi lửa quét vòng
        'ultimate': ('ulti', .95, .3, .6, -17, .6),            # xoay đèn
        'ultimate-ngua': ('vfx', 1.0, .0, 1.35, -15, .75),     # kỵ binh chạy vòng
        'ultimate-rut': ('ulti', 2.5, .25, .35, -15, .65),     # rút hai kiếm
        'ultimate-chem': ('ulti', 2.92, .05, .35, -13, .75),   # hai nhát chéo
        'ultimate-hit': ('vfx', 2.80, .04, 1.2, -8, .94),      # cả cây đèn nổ
        'hit': ('hit', .58, .03, .35, -15, .7),
    },
}
NGAY = {'vong-trieu': '30/12/2026', 'lim-nuong': '30/12/2026', 'luu-ly': '30/12/2026', 'xuyen-son': '01/01/2027', 'dong-co': '01/01/2027', 'bach-tu': '01/01/2027', 'anh-dang': '01/01/2027'}


def pcm(path):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(path), '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    x = np.frombuffer(raw, np.float32).astype(float)
    f = np.fft.rfft(x)                      # bỏ ù nền dưới 45 Hz của clip
    hz = np.fft.rfftfreq(len(x), 1 / SR)
    return np.fft.irfft(f * np.clip((hz - 25) / 20, 0, 1), len(x))


def loud(x):
    n = SR // 10
    c = np.concatenate([[0], np.cumsum(x * x)])
    return np.sqrt((c[n:] - c[:-n]).max() / n) if len(x) > n else np.sqrt((x * x).mean())


def limit(x, peak):
    knee = peak * .7                        # dưới ngưỡng giữ nguyên, trên ngưỡng bo tròn
    a = np.abs(x)
    return np.where(a <= knee, x, np.sign(x) * (knee + (peak - knee) * np.tanh((a - knee) / (peak - knee))))


def cut(x, at, before, after, db, peak):
    i, j = round((at - before) * SR), round((at + after) * SR)
    y = x[i:j].copy()
    a, b = min(len(y), int(.003 * SR if before < .02 else .03 * SR)), int(.012 * SR if after <= 0 else min(.22, after * .5) * SR)
    y[:a] *= np.linspace(0, 1, a)
    y[-b:] *= np.cos(np.linspace(0, np.pi / 2, b)) ** 2
    g = 10 ** (db / 20) / loud(y)
    for _ in range(12):                     # bù phần bị bo đỉnh
        z = limit(y * g, peak)
        g *= min(1.25, 10 ** (db / 20) / loud(z))
    return z, 20 * np.log10(g)


if __name__ == '__main__':
    for slug in sys.argv[1:] or CUTS:
        prov = ROOT / f'assets/vfx/{slug}/provenance.json'
        raw = prov.read_text('utf8')
        P = json.loads(raw)
        src = {}
        for role, (clip, at, before, after, db, peak) in CUTS[slug].items():
            path = ROOT / f'asset-sources/clip-audio/{slug}/{clip}.aac'
            if clip not in src:
                src[clip] = pcm(path)
            y, g = cut(src[clip], at, before, after, db, peak)
            data = (y * 32767).astype('<i2').tobytes()
            # tên tệp mang mã nội dung: máy người chơi giữ tệp cũ cả năm, trùng tên thì vẫn nghe tiếng cũ
            name = f'{slug}/{role}-{hashlib.sha256(data).hexdigest()[:8]}.wav'
            out = ROOT / 'assets/audio/sfx' / name
            for old in out.parent.glob(f'{role}*.wav'):
                if re.fullmatch(re.escape(role) + r'(-[0-9a-f]{8})?', old.stem):
                    old.unlink()
            with wave.open(str(out), 'wb') as w:
                w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
                w.writeframes(data)
            for ref in (ROOT / f'assets/characters/{slug}/hero.json', ROOT / 'src/ui/folded/mobile-render-sfx-head.html'):
                old = ref.read_text('utf8')
                new, n = re.subn(rf'("{slug}-{role}":\s*)"[^"]+"', rf'\1"{name}"', old)
                assert n == 1, (ref, role, n)
                ref.write_text(new, 'utf8')
            print(f'{slug} {role}: {len(y) / SR:.2f}s, tăng {g:+.1f} dB, 100 ms {20 * np.log10(loud(y)):.1f} dB, đỉnh {abs(y).max():.2f}')
            P['sfx'][f'{slug}-{role}'] = dict(file=name, source=f'asset-sources/clip-audio/{slug}/{clip}.aac', trim=[round(at - before, 3), round(before + after, 3)],
                                              sha256=hashlib.sha256(out.read_bytes()).hexdigest(), durationMs=round(len(y) / SR * 1000), sampleRate=SR, channels=1,
                                              provenance=f'tiếng gốc của clip quay tướng (Google Flow, {NGAY.get(slug, "28/12/2026")}), cắt và chỉnh độ to bằng scripts/hero/clip-sfx.py, không trộn thêm')
        if slug not in NGAY:
            P['source']['sfx'] = 'đòn đánh và tuyệt kỹ: tiếng gốc của clip quay tướng (scripts/hero/clip-sfx.py); còn lại trộn bằng scripts/hero/act-sfx.py'
        ind = len(raw.split('\n')[1]) - len(raw.split('\n')[1].lstrip()) if '\n' in raw.strip() else None
        prov.write_text(json.dumps(P, ensure_ascii=False, indent=ind) + ('\n' if raw.endswith('\n') else ''), 'utf8')
