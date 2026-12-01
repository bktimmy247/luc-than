"""Evidence sheets for the 2026-12-01 size/avatar pass.

1. avatars: before row vs after row, Tiểu Linh included in both, drawn as the roster draws
   them (cover-crop into a 100x128 card, anchored center 15%).
2. size: per corrected hero, [idle | state BEFORE | state AFTER] at the battle draw scale,
   with the hero's foot line aligned so a height difference is visible.
"""
import glob, json, os
import numpy as np
from PIL import Image, ImageDraw

ROOT = "."
TMP = r"C:\Users\Admin\aicoworker\openclaw\workspace-main\tmp\size-avatar-1201"
W, H = 569, 446
CARD = (100, 128)


def cover(im, box, anchor=0.15):
    bw, bh = box
    s = max(bw / im.width, bh / im.height)
    im = im.resize((max(1, round(im.width * s)), max(1, round(im.height * s))), Image.LANCZOS)
    left = (im.width - bw) // 2
    top = int((im.height - bh) * anchor)
    return im.crop((left, top, left + bw, top + bh))


def sheet_avatars(before_dir, out):
    slugs = sorted(os.path.basename(p)[:-5] for p in glob.glob(os.path.join(before_dir, "*.webp")))
    cols = 8
    rows = (len(slugs) + cols - 1) // cols
    pad, label_h, header = 6, 14, 26
    cw, ch = CARD[0] + pad, CARD[1] + label_h + pad
    canvas = Image.new("RGBA", (cols * cw + pad, header * 2 + rows * ch * 2), (24, 26, 32, 255))
    d = ImageDraw.Draw(canvas)
    d.text((6, 6), "BEFORE (trimmed natural ratio)", fill=(255, 220, 160, 255))
    d.text((6, header + rows * ch + 4), "AFTER (Tieu Linh frame 569x446, body 403)", fill=(255, 220, 160, 255))
    for i, slug in enumerate(slugs):
        col, row = i % cols, i // cols
        x = pad + col * cw
        y = header + row * ch
        try:
            b = Image.open(os.path.join(before_dir, slug + ".webp")).convert("RGBA")
        except FileNotFoundError:
            continue
        a_path = glob.glob(os.path.join(ROOT, "assets/characters", slug, "portrait-*.webp"))
        a = Image.open(a_path[0]).convert("RGBA") if a_path else b
        for img, yy in ((b, y), (a, header + rows * ch + row * ch + header // 2)):
            tile = Image.new("RGBA", CARD, (58, 44, 30, 255))
            tile.alpha_composite(cover(img, CARD))
            canvas.alpha_composite(tile, (x, yy))
            d.text((x + 2, yy + CARD[1] + 1), slug[:16], fill=(200, 205, 215, 255))
    canvas.convert("RGB").save(out, quality=92)
    print("avatars", out, canvas.size, len(slugs))


def frames(d, clip):
    cw, ch = int(clip["cellW"]), int(clip["cellH"])
    pages = clip.get("pages") or [{"file": clip["file"], "frames": clip["frames"], "cols": clip["cols"]}]
    for p in pages:
        path = os.path.join(d, os.path.basename(p["file"]))
        img = Image.open(path).convert("RGBA")
        cols = int(p.get("cols") or clip["cols"])
        n = int(p.get("frames") or clip.get("pageFrames") or clip["frames"])
        for i in range(n):
            yield img.crop(((i % cols) * cw, (i // cols) * ch, (i % cols) * cw + cw, (i // cols) * ch + ch))


def trim(im):
    a = np.asarray(im)[:, :, 3]
    ys, xs = np.where(a > 8)
    if not len(ys) or not len(xs):
        return im
    return im.crop((int(xs.min()), int(ys.min()), int(xs.max()) + 1, int(ys.max()) + 1))


def best_frame(d, clip):
    best, area = None, -1
    for i, f in enumerate(frames(d, clip)):
        a = int((np.asarray(f)[:, :, 3] > 8).sum())
        if a > area:
            best, area = f, a
        if i >= 11:
            break
    return trim(best)


def sheet_size(plan_path, raw_path, out):
    plan = json.load(open(plan_path, encoding="utf-8"))
    raw = {r["slug"]: r for r in json.load(open(raw_path, encoding="utf-8"))}
    rows = [(p["slug"], e) for p in plan for e in p["edits"] if e["kind"] in ("scaleFix", "bodyHeight")]
    rows = [r for r in rows if r[0] in raw]
    cols = 3
    cell = 200
    pad, label = 8, 16
    canvas = Image.new("RGBA", (cols * (cell + pad) + pad, len(rows) * (cell + label + pad) + 30), (26, 28, 34, 255))
    d = ImageDraw.Draw(canvas)
    d.text((8, 8), "idle            | state BEFORE        | state AFTER", fill=(255, 220, 160, 255))
    for r, (slug, e) in enumerate(rows):
        print("ROW", slug)
        d0 = os.path.join(ROOT, "assets/characters", slug)
        meta = json.load(open(os.path.join(d0, "runtime-meta.json"), encoding="utf-8"))
        idle_clip = meta["clips"]["idle"]
        act_clip = meta["clips"].get(e["clip"], idle_clip)
        idle = best_frame(d0, idle_clip)
        act = best_frame(d0, act_clip)
        scale = 1.0
        idle = idle.resize((round(idle.width * 150 / idle.height), 150), Image.LANCZOS)
        before = act.resize((round(act.width * 150 / act.height), 150), Image.LANCZOS)
        factor = e["new"] / e["old"] if e["kind"] == "scaleFix" else e["old"] / e["new"]
        after = act.resize((max(1, round(before.width * factor)), max(1, round(before.height * factor))), Image.LANCZOS)
        y = 30 + r * (cell + label + pad)
        for c, im in enumerate((idle, before, after)):
            x = pad + c * (cell + pad)
            canvas.alpha_composite(im, (x + (cell - im.width) // 2, y + (cell - im.height)))
        d.text((pad, y + cell + 2), f"{slug} {e['state']} x{factor:.3f}", fill=(205, 210, 220, 255))
    canvas.convert("RGB").save(out, quality=92)
    print("size", out, canvas.size, len(rows))


if __name__ == "__main__":
    sheet_avatars(os.path.join(TMP, "portraits-before"), os.path.join(TMP, "avatar-compare.jpg"))
    sheet_size(os.path.join(TMP, "size-plan.json"), os.path.join(TMP, "idle-measure-raw.json"), os.path.join(TMP, "size-compare.jpg"))
