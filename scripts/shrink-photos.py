# Makes the big photos smaller for weak phones (Marco, 2026-12-23): same
# pixels, so every tap area and mask still fits, only stronger compression.
# Photos that are already small enough are left alone, so running it again
# after new pictures came in does not wear down the old ones.
#
#   pip install pillow && python3 scripts/shrink-photos.py
import glob, io, os
from PIL import Image

SHOTS = ('morning', 'day', 'evening', 'night')
files = [f for f in glob.glob('public/stube/**/*.webp', recursive=True) if os.path.basename(f)[:-5] in SHOTS]
files += [f for f in glob.glob('public/gaming/guide/*.webp') if '-thumb' not in f]
files += ['public/gaming/arcade-entrance.webp', 'public/gaming/arcade-innen.webp']

before = after = 0
for f in sorted(files):
    size = os.path.getsize(f)
    im = Image.open(f)
    if im.mode != 'RGB':  # cut-outs with transparency (lamp, post)
        continue
    # Bytes per pixel above which a photo counts as too big; night photos have
    # soft dark gradients and keep more quality.
    night = f.endswith('night.webp')
    before += size
    if size / (im.width * im.height) > (0.05 if night else 0.08):
        out = io.BytesIO()
        im.save(out, 'WEBP', quality=72 if night else 65, method=6)
        if len(out.getvalue()) < size * 0.85:
            open(f, 'wb').write(out.getvalue())
    after += os.path.getsize(f)
print(f'{before // 1024} KB -> {after // 1024} KB')
