from PIL import Image

im = Image.open('p-main.jpg').convert('RGB')
px = im.load()
print('size', im.size)
for y in range(0, 200, 5):
    dark = [x for x in range(0, 420) if (lambda r, g, b: (r * 299 + g * 587 + b * 114) / 1000 < 200)(*px[x, y])]
    print(y, (str(min(dark)) + '-' + str(max(dark)) + ' n' + str(len(dark))) if dark else 'clean')
