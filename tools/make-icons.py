"""Vẽ biểu tượng PNG của Bíp (giống icons/icon.svg) mà không cần thư viện ngoài.
Chạy: python tools/make-icons.py
"""
import struct, zlib, math, os

def hexc(h):
    h = h.lstrip('#'); return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))

def rrect(x, y, w, h, r):
    def f(px, py):
        cx = min(max(px, x + r), x + w - r); cy = min(max(py, y + r), y + h - r)
        return (px - cx) ** 2 + (py - cy) ** 2 <= r * r and x <= px <= x + w and y <= py <= y + h
    return f

def ellipse(cx, cy, rx, ry):
    return lambda px, py: ((px - cx) / rx) ** 2 + ((py - cy) / ry) ** 2 <= 1

def capsule(ax, ay, bx, by, w):
    def f(px, py):
        dx, dy = bx - ax, by - ay
        t = max(0, min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy)))
        return (px - ax - t * dx) ** 2 + (py - ay - t * dy) ** 2 <= (w / 2) ** 2
    return f

def curve(p0, p1, p2, w, n=12):
    pts = [((1 - t) ** 2 * p0[0] + 2 * (1 - t) * t * p1[0] + t * t * p2[0],
            (1 - t) ** 2 * p0[1] + 2 * (1 - t) * t * p1[1] + t * t * p2[1]) for t in [i / n for i in range(n + 1)]]
    segs = [capsule(*pts[i], *pts[i + 1], w) for i in range(n)]
    return lambda px, py: any(s(px, py) for s in segs)

def layers(maskable):
    bg = (lambda px, py: True) if maskable else rrect(0, 0, 100, 100, 22)
    return [
        (bg, '#4cc3f5'),
        (ellipse(50, 88, 40, 8), '#ffe3a3'),
        (capsule(50, 24, 50, 13, 4), '#23324a'),
        (ellipse(50, 12, 6, 6), '#ff6b6b'),
        (rrect(18, 22, 64, 54, 19), '#23324a'),
        (rrect(22, 26, 56, 46, 15), '#4ecdc4'),
        (rrect(29, 33, 42, 28, 10), '#1e2a3a'),
        (ellipse(41, 46, 5, 6.5), '#7cf7ff'),
        (ellipse(59, 46, 5, 6.5), '#7cf7ff'),
        (curve((44, 55), (50, 59), (56, 55), 2.5), '#7cf7ff'),
    ]

def render(size, maskable=False, ss=3):
    ls = [(f, hexc(c)) for f, c in layers(maskable)]
    scale = 0.78 if maskable else 1.0   # vùng an toàn cho icon "maskable" của Android
    off = (1 - scale) * 50
    rows = []
    for y in range(size):
        row = bytearray([0])
        for x in range(size):
            acc = [0, 0, 0, 0]
            for sy in range(ss):
                for sx in range(ss):
                    px = (x + (sx + .5) / ss) / size * 100; py = (y + (sy + .5) / ss) / size * 100
                    col, a = None, 0
                    for i, (f, c) in enumerate(ls):
                        if i == 0:
                            if f(px, py): col, a = c, 255
                            continue
                        if f((px - off) / scale, (py - off) / scale): col, a = c, 255
                    if col:
                        acc[0] += col[0]; acc[1] += col[1]; acc[2] += col[2]; acc[3] += a
            n = ss * ss
            cov = acc[3] / 255
            if cov:
                row += bytes([round(acc[0] / cov), round(acc[1] / cov), round(acc[2] / cov), round(acc[3] / n)])
            else:
                row += bytes(4)
        rows.append(bytes(row))
    raw = b''.join(rows)
    chunk = lambda t, d: struct.pack('>I', len(d)) + t + d + struct.pack('>I', zlib.crc32(t + d) & 0xffffffff)
    return (b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', struct.pack('>IIBBBBB', size, size, 8, 6, 0, 0, 0))
            + chunk(b'IDAT', zlib.compress(raw, 9)) + chunk(b'IEND', b''))

here = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'icons')
for name, size, mask in [('icon-180.png', 180, True), ('icon-192.png', 192, False),
                         ('icon-512.png', 512, False), ('icon-maskable-512.png', 512, True)]:
    with open(os.path.join(here, name), 'wb') as fh:
        fh.write(render(size, mask))
    print('OK', name)
