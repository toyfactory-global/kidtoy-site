from PIL import Image
import os

im = Image.open('p-main.jpg').convert('RGB')
px = im.load()
for y in range(0, 131):
    for x in range(0, 322):
        px[x, y] = (255, 255, 255)
im.save('p-main-clean.png')

chk = Image.open('p-main-clean.png').convert('RGB').load()
bad = [(x, y) for y in range(0, 131) for x in range(0, 322)
       if (lambda r, g, b: (r * 299 + g * 587 + b * 114) / 1000 < 200)(*chk[x, y])]
print('residual:', len(bad))

OUT = os.path.abspath('../../public/images')
jobs = [
    ('p-main-clean.png', '216302.webp'),
    ('p-modes.jpg', '216302-1.webp'),
    ('p-details.jpg', '216302-2.webp'),
    ('p-material.jpg', '216302-3.webp'),
    ('p-dims-cm.jpg', '216302-4.webp'),
]
for src, dst in jobs:
    img = Image.open(src).convert('RGB')
    w, h = img.size
    s = 800 / max(w, h)
    img = img.resize((round(w * s), round(h * s)), Image.LANCZOS)
    p = os.path.join(OUT, dst)
    q = 82
    img.save(p, 'WEBP', quality=q, method=6)
    while os.path.getsize(p) > 340 * 1024 and q > 55:
        q -= 6
        img.save(p, 'WEBP', quality=q, method=6)
    print(dst, img.size, round(os.path.getsize(p) / 1024, 1), 'KB')
