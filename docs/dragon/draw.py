"""Our own dragon, drawn with a pen that is made of code: every line swells and fades like a real one. No picture of anybody was used.
python3 draw.py  ->  pen.avif (red: the pen, green: body, blue: wings), paint.avif (red: horns and belly, green: the moon, blue: fire), look.png (how it looks)"""
import numpy as np, cv2, sys
from scipy.interpolate import splprep, splev
W, H, S = 1000, 1160, 3
rng = np.random.default_rng(1632)
ink, light, part = (np.zeros((H * S, W * S), np.float32) for _ in range(3))
SKY, WING, BODY, BELLY, FIRE = 0.0, 0.30, 0.55, 0.75, 1.0

def curve(p, n=240, closed=False):
    p = np.asarray(p, float); k = min(3, len(p) - 1)
    if closed: p = np.vstack([p, p[:1]])
    t, _ = splprep(p.T, s=0, k=k, per=closed)
    return np.array(splev(np.linspace(0, 1, n), t)).T
def wobble(n, much, smooth=18):
    v = rng.normal(0, 1, n + 2 * smooth); k = np.hanning(smooth * 2 + 1); v = np.convolve(v, k / np.sqrt((k**2).sum()), 'same')[smooth:-smooth]
    return v * much
def normals(p):
    d = np.gradient(p, axis=0); d /= np.maximum(np.hypot(*d.T), 1e-6)[:, None]
    return d, np.stack([-d[:, 1], d[:, 0]], 1)
def poly(layer, p, v, mode='set'):
    q = np.round(np.asarray(p) * S * 16).astype(np.int32)
    if mode == 'set': cv2.fillPoly(layer, [q], float(v), cv2.LINE_AA, 4)
    else:
        x0, y0 = np.floor(np.min(p, 0) * S).astype(int) - 3; x1, y1 = np.ceil(np.max(p, 0) * S).astype(int) + 4; x0, y0, x1, y1 = max(0, x0), max(0, y0), min(W * S, x1), min(H * S, y1)
        if x1 <= x0 or y1 <= y0: return
        m = np.zeros((y1 - y0, x1 - x0), np.float32); cv2.fillPoly(m, [q - np.array([x0, y0]) * 16], 1.0, cv2.LINE_AA, 4)
        a = layer[y0:y1, x0:x1]; np.maximum(a, m * v, out=a)
# one stroke of the pen: thin, thick, thin
def pen(p, w=3.0, a=0.25, b=0.15, v=1.0, shake=0.5, dense=None, press=0.35):
    p = np.asarray(p, float); p = curve(p, dense or 80) if len(p) < 40 else p
    n = len(p); t = np.linspace(0, 1, n); _, nn = normals(p); p = p + nn * wobble(n, shake)[:, None]
    ends = np.clip(t / max(a, 1e-3), 0, 1) ** 0.8 * np.clip((1 - t) / max(b, 1e-3), 0, 1) ** 0.8
    r = w / 2 * (0.18 + 0.82 * ends) * (1 + wobble(n, press * 0.35, 26)); r = np.maximum(r, 0.35)
    poly(ink, np.vstack([p + nn * r[:, None], (p - nn * r[:, None])[::-1]]), v, 'max')
def region(p, which, l=0.5, keep=False):
    q = np.round(np.asarray(p) * S * 16).astype(np.int32)
    if not keep: cv2.fillPoly(ink, [q], 0.0, cv2.LINE_AA, 4)
    cv2.fillPoly(light, [q], float(l), cv2.LINE_AA, 4); cv2.fillPoly(part, [q], float(which), cv2.LINE_8, 4)
def shade(p, fn):
    """light inside of a region: fn(x, y) -> 0..1"""
    p = np.asarray(p); x0, y0 = np.maximum(0, np.floor(p.min(0) * S).astype(int)); x1, y1 = np.minimum([W * S, H * S], np.ceil(p.max(0) * S).astype(int) + 1)
    m = np.zeros((y1 - y0, x1 - x0), np.uint8); cv2.fillPoly(m, [np.round((p * S - [x0, y0])).astype(np.int32)], 1)
    yy, xx = np.mgrid[y0:y1, x0:x1] / S; v = fn(xx, yy); a = light[y0:y1, x0:x1]; a[m > 0] = v[m > 0]

# ---------------------------------------------------------------- a body: a tube along a line, with scales on its back and plates on its belly
def tube(points, widths, which=BODY, plates=True, spikes=0.6, scales=1.0, t0=0.0, t1=1.0, outline=4.2, belly=0.36, n=900, cap=0.0, edge=0.0):
    c = curve(points, n); u = np.linspace(0, 1, n); r = np.interp(u, np.linspace(0, 1, len(widths)), widths); r = np.convolve(np.pad(r, 40, 'edge'), np.ones(81) / 81, 'valid')
    if cap: r = r * np.sqrt(np.clip(1 - (1 - np.minimum(u / cap, 1)) ** 2, 0.0004, 1))
    whole = r.max() if cap else 0
    d, nn = normals(c); far = np.concatenate([[0], np.cumsum(np.hypot(*np.diff(c, axis=0).T))]); i0, i1 = int(t0 * (n - 1)), int(t1 * (n - 1))
    at = lambda i, v: c[i] + nn[i] * (r[i] * v)[..., None] if np.ndim(i) else c[i] + nn[i] * r[i] * v
    idx = np.arange(i0, i1 + 1); region(np.vstack([at(idx, np.full(len(idx), -1.0)), at(idx, np.full(len(idx), 1.0))[::-1]]), which, 0.5)
    vs = np.linspace(-1, 1, 23)
    for k in range(i0, i1, 2):
        k2 = min(k + 2, i1)
        for a, b in zip(vs[:-1], vs[1:]):
            m = (a + b) / 2; z = np.sqrt(max(0, 1 - m * m)); nx, ny = nn[k] * m; l = np.clip(0.16 + 0.84 * max(0, nx * -0.52 + ny * -0.62 + z * 0.58), 0, 1)
            q = np.round(np.array([at(k, a), at(k2, a), at(k2, b), at(k, b)]) * S).astype(np.int32); cv2.fillConvexPoly(light, q, float(l)); 
            if plates and m > belly: cv2.fillConvexPoly(part, q, BELLY)
    # spikes along the back
    if spikes:
        s = far[i0] + 14
        while s < far[i1] - 10:
            k = int(np.searchsorted(far, s)); k = min(k, n - 2); L = r[k] * spikes * rng.uniform(0.85, 1.15); b = max(5.0, r[k] * 0.24); base = at(k, -0.97); tip = base - nn[k] * L + d[k] * L * 0.75
            p = np.vstack([curve([base - d[k] * b, base - d[k] * b * 0.2 - nn[k] * L * 0.55, tip], 14), curve([tip, base + d[k] * b * 0.9 - nn[k] * L * 0.3, base + d[k] * b], 14)])
            region(p, which, 0.62); pen(p[:14], 3.0, 0.1, 0.5); pen(p[14:], 2.0, 0.5, 0.1); pen([base - nn[k] * L * 0.1, base - nn[k] * L * 0.42 + d[k] * L * 0.3], 1.2, dense=12, v=0.7); s += b * 2.1
    # scales: little arcs in rows, smaller towards the edges
    if scales:
        s, row = far[i0] + 6, 0
        while s < far[i1] - 4:
            k = min(int(np.searchsorted(far, s)), n - 2); size = max(4.6, max(r[k], 0.62 * whole * (u[k] < 0.5)) * 0.2) * scales; count = max(3, int(round(2.5 * r[k] / size)))
            for j in range(count):
                a = -np.pi / 2 + np.pi * (j + 0.5 * (row % 2)) / count; v = np.sin(a)
                if plates and v > belly - 0.03 or abs(v) > 0.97: continue
                w = size * 0.62 * np.cos(a) + 0.4; m = at(k, v); l = size * 0.72; g = np.linspace(-1, 1, 9); arc = m + nn[k] * (g * w)[:, None] + d[k] * (l * np.sqrt(np.maximum(0, 1 - g**2)))[:, None]
                bright = 0.55 + 0.45 * np.clip(-v * 1.2 + 0.4, 0, 1); pen(arc, 1.75 if r[k] > 40 else 1.35, 0.3, 0.3, v=bright * rng.uniform(0.75, 1), shake=0.12, press=0.2)
            s += size * 0.8; row += 1
    if plates:
        s = far[i0] + 6
        while s < far[i1] - 4:
            k = min(int(np.searchsorted(far, s)), n - 2); g = np.linspace(belly, 0.985, 14); p = np.array([at(k, v) for v in g]) + d[k] * (r[k] * 0.16 * np.sin((g - belly) / (1 - belly) * np.pi))[:, None]
            pen(p, 2.1, 0.2, 0.2, v=0.85, shake=0.3); s += max(7.0, r[k] * 0.24)
        pen(np.array([at(k, belly) for k in range(i0, i1, 6)]), 2.0, 0.05, 0.05, v=0.8)
    e = idx[int(edge * len(idx)):]
    pen(at(e, np.full(len(e), -1.0)), outline, 0.12 if edge else 0.03, 0.04, shake=0.9); pen(at(e, np.full(len(e), 1.0)), outline * 0.85, 0.12 if edge else 0.03, 0.04, shake=0.9)
    # shadow: short hatches on the dark side
    s = far[i0] + 10
    while s < far[i1] - 8:
        k = min(int(np.searchsorted(far, s)), n - 2); side = 1 if nn[k] @ [0.52, 0.62] > 0 else -1; deep = abs(nn[k] @ [0.52, 0.62])
        if deep > 0.25: pen([at(k, side * 0.98), at(k, side * (0.98 - 0.34 * deep)) + d[k] * 3], 1.3, 0.02, 0.8, v=0.6, dense=12)
        s += 5.2
    return c, nn, r, d

# ---------------------------------------------------------------- a wing: an arm, four fingers, and skin between them
def wing(sh, el, wr, tips, end, fade=1.0, l0=0.5):
    sh, el, wr, end = map(np.array, (sh, el, wr, end)); tips = [np.array(t, float) for t in tips]
    fingers = [curve([wr, wr + (t - wr) * 0.5 + np.array([(t - wr)[1], -(t - wr)[0]]) * b, t], 90) for t, b in zip(tips, (0.10, 0.13, 0.12, 0.06))]
    edges = []
    for a, b, deep in zip(tips, tips[1:] + [end], (0.24, 0.26, 0.24, 0.2)):
        m = (a + b) / 2; edges.append(curve([a, a + (m - a) * 0.55 + (wr - m) * deep * 0.72, m + (wr - m) * deep, b + (m - b) * 0.55 + (wr - m) * deep * 0.72, b], 70))
    lead = curve([sh, (sh + el) / 2 + [8, -6], el, (el + wr) / 2 + [-10, -4], wr], 90)
    skin = np.vstack([lead, fingers[0], *edges, curve([end, (end + sh) / 2 + [10, 10], sh], 30)])
    region(skin, WING, l0)
    longest = max(np.hypot(*(t - wr)) for t in tips)
    shade(skin, lambda x, y: np.clip(l0 * (0.42 + 0.95 * np.hypot(x - wr[0], y - wr[1]) / longest) * fade, 0, 1))
    allf = fingers + [curve([el, (el + end) / 2 + [26, 6], end], 90)]
    # veins and shadows in the skin: fine lines that fan out between two fingers
    for i in range(4):
        a, b, e = allf[i], allf[i + 1] if i < 3 else allf[4], edges[i]
        for g in np.linspace(0.1, 0.9, 9):
            to = e[int(g * 69)]; start = 0.16 + 0.3 * abs(g - 0.5) + rng.uniform(0, 0.12); mid = a[45] * (1 - g) + b[45] * g; p = curve([wr if i < 3 else (wr * (1 - g) + el * g), mid + rng.normal(0, 3, 2), to], 70); cut = p[int(start * 69):int((0.80 + 0.17 * rng.random()) * 69)]
            if len(cut) > 6: pen(cut, 1.5, 0.35, 0.5, v=0.62 * fade, shake=0.5)
        for f, sgn in ((a, 1), (b, -1)): # hatches that hang on the bones
            d, nn = normals(f)
            for k in range(14, 86, 3):
                L = 17 * np.sin(k / 90 * np.pi) + 6; q = f[k] + (nn[k] * -sgn + d[k] * 0.7) * L * (1 if i < 3 or sgn > 0 else 0.6)
                if cv2.pointPolygonTest(skin.astype(np.float32), (float(q[0]), float(q[1])), True) > 3: pen([f[k], (f[k] + q) / 2 + d[k], q], 1.15, 0.02, 0.85, v=0.5 * fade, dense=10, shake=0.1)
    for e in edges: pen(e, 3.0 * fade + 0.4, 0.08, 0.08, v=fade)
    for f, w in zip(allf, (8, 7.2, 6.6, 6, 4)): bone(f, w, fade)
    pen(curve([end, (end + sh) / 2 + [10, 10], sh], 40), 2.4, v=fade)
    bone(lead, 17, fade, taper=0.55)
    claw = curve([wr + [-3, 4], wr + [-16, -26], wr + [2, -54]], 20); region(np.vstack([claw, curve([wr + [2, -54], wr + [2, -22], wr + [12, 0]], 20)]), BELLY, 0.85); pen(claw, 2.8, 0.1, 0.4, v=fade); pen(curve([wr + [2, -54], wr + [2, -22], wr + [12, 0]], 20), 2.2, 0.4, 0.1, v=fade)
def bone(p, w, fade=1.0, taper=0.2):
    n = len(p); _, nn = normals(p); r = w / 2 * np.linspace(1, taper, n) * (1 + 0.16 * np.cos(np.linspace(0, 2 * np.pi, n)))
    a, b = p + nn * r[:, None], p - nn * r[:, None]; region(np.vstack([a, b[::-1]]), BODY, 0.75 * fade); pen(a, 2.2, 0.03, 0.1, v=fade, shake=0.3); pen(b, 2.7, 0.03, 0.1, v=fade, shake=0.3)
def claws(at, ang, size, n=4, spread=0.42):
    for k in range(n):
        a = ang + (k - (n - 1) / 2) * spread; d = np.array([np.cos(a), np.sin(a)]); q = np.array([-d[1], d[0]]); p0 = np.array(at) + d * size * 0.25
        toe = curve([p0 - q * size * 0.14, p0 + d * size * 0.45 - q * size * 0.2, p0 + d * size * 0.8 - q * 0.1 * size], 12); toe2 = curve([p0 + q * size * 0.14, p0 + d * size * 0.45 + q * size * 0.12, p0 + d * size * 0.8 + q * 0.1 * size], 12)
        region(np.vstack([toe, toe2[::-1]]), BODY, 0.6); pen(toe, 2.3, v=1); pen(toe2, 2.0, v=0.9)
        tip = p0 + d * size * 1.35 + np.array([0, size * 0.28]); base = p0 + d * size * 0.78; h1, h2 = curve([base - q * size * 0.1, base + d * size * 0.35 - q * size * 0.12, tip], 12), curve([base + q * size * 0.1, base + d * size * 0.28 + q * size * 0.05, tip], 12)
        region(np.vstack([h1, h2[::-1]]), BELLY, 0.95); pen(h1, 2.4, 0.1, 0.3); pen(h2, 1.8, 0.1, 0.3)

def picture():
    # ---- the moon behind the head
    m, R = np.array([318, 330]), 212; a = np.linspace(0, 2 * np.pi, 400); ring = m + R * np.stack([np.cos(a), np.sin(a)], 1)
    region(ring, SKY, 0.62); shade(ring, lambda x, y: np.clip(0.80 - 0.30 * np.hypot(x - m[0] + 60, y - m[1] + 70) / R, 0.2, 1))
    pen(ring + 0.0, 2.6, 0.02, 0.02, shake=0.8)
    for y in np.arange(-R + 9, R - 6, 8.5): # the lines of the moon, like in an old engraving
        w = np.sqrt(R * R - y * y); x = w
        while x > -w * rng.uniform(0.2, 0.7) and x > w - 175 * (1 - abs(y) / R) - 25:
            L = rng.uniform(26, 60); pen([m + [x - 5, y], m + [x - 5 - L / 2, y + rng.normal(0, 0.7)], m + [max(-w, x - 5 - L), y]], 1.5, 0.2, 0.6, v=0.5, dense=16, shake=0.3); x -= L + rng.uniform(4, 14)
    for _ in range(26):
        p = rng.uniform([30, 30], [W - 30, 640]);
        if np.hypot(*(p - m)) > R + 26: s = rng.uniform(2.2, 6.4); [pen([p - d * s, p, p + d * s], 1.9 if s > 4 else 1.4, 0.5, 0.5, v=0.85, dense=9, shake=0) for d in (np.array([1, 0]), np.array([0, 1]))]
    # ---- the wing behind, then the tail, then everything in front of it
    wing((452, 560), (548, 372), (628, 142), [(884, 118), (938, 300), (892, 470), (770, 588)], (600, 640), 0.62, 0.42)
    # ground
    for y in np.arange(968, 1090, 9): 
        w = 420 * np.sqrt(max(0, 1 - ((y - 968) / 128) ** 2)); x = 510 - w * rng.uniform(0.8, 1)
        while x < 510 + w * 0.95: L = rng.uniform(30, 110); pen([[x, y + rng.normal(0, 1.5)], [x + L / 2, y + rng.normal(0, 2)], [x + L, y + rng.normal(0, 1.5)]], 1.7, 0.3, 0.5, v=0.55, dense=18); x += L + rng.uniform(10, 50)
    spine = [(338, 316), (418, 250), (508, 292), (520, 400), (456, 510), (424, 632), (486, 742), (612, 776), (736, 742), (842, 790), (838, 902), (716, 968), (548, 984), (372, 974), (214, 926), (146, 826), (196, 742)]
    width = [30, 34, 39, 46, 62, 90, 104, 96, 70, 52, 43, 36, 31, 26, 20, 13, 6]
    # hind leg (far one), only a hint
    tube([(560, 800), (520, 880), (552, 930)], [40, 24, 15], spikes=0, plates=False, outline=3.2); claws((548, 934), 2.9, 34, 3)
    tube(spine, width, t0=0.44, t1=0.60, spikes=0.5)                       # hips
    wing((520, 584), (626, 420), (712, 196), [(956, 214), (972, 404), (914, 566), (792, 668)], (640, 706), 1.0, 0.62)
    tube(spine, width, t0=0.0, t1=0.47, spikes=0.62)                      # neck and chest
    # the legs in front: they flow out of the body like drops
    tube([(676, 690), (642, 762), (596, 836), (556, 884), (546, 926), (560, 950)], [74, 88, 78, 46, 26, 17, 15], spikes=0, plates=False, outline=4.0, cap=0.30, edge=0.24); claws((560, 948), 2.85, 40, 4)
    tube([(486, 590), (436, 672), (392, 768), (414, 866), (398, 928)], [50, 62, 48, 30, 20, 17], spikes=0, plates=False, outline=4.0, cap=0.26, edge=0.22); claws((396, 930), 2.7, 40, 4)
    tube(spine, width, t0=0.52, t1=1.0, spikes=0.55, belly=0.42)         # the tail, in front of the feet
    c = curve(spine, 900); tip, d = c[-1], c[-1] - c[-10]; d /= np.hypot(*d); q = np.array([-d[1], d[0]])
    side = lambda v: np.vstack([curve([tip - d * 8 + q * 5 * v, tip - d * 6 + q * 16 * v, tip - d * 10 + q * 34 * v], 14)[:-1], curve([tip - d * 10 + q * 34 * v, tip + d * 14 + q * 27 * v, tip + d * 44 + q * 11 * v, tip + d * 88], 30)]); a1, a2 = side(-1), side(1)
    region(np.vstack([a1, a2[::-1]]), WING, 0.8)
    for v, a in ((-1, a1), (1, a2)): pen(a[:14], 3.0, 0.1, 0.1); pen(a[13:], 3.4, 0.05, 0.3); [pen([tip + d * g, tip + d * (g - 4) + q * v * (24 - g * 0.36)], 1.4, 0.1, 0.6, v=0.7, dense=10) for g in range(4, 60, 9)]
    pen([tip - d * 8, tip + d * 34, tip + d * 72], 2.2, 0.1, 0.5, dense=30)
    head((338, 318), -0.10, 1.0)

def head(at, ang, k):
    c, s = np.cos(ang), np.sin(ang); T = lambda p: np.asarray(at) + (np.asarray(p, float) * k) @ np.array([[c, s], [-s, c]])
    def shape(up, down, which, l): region(np.vstack([T(curve(up, 60)), T(curve(down, 60))[::-1]]), which, l)
    # fire out of the mouth
    for (a, b), w in zip([(((-176, 26), (-216, 22), (-250, 44), (-292, 26)), ((-176, 38), (-214, 44), (-246, 60), (-292, 26))), (((-170, 34), (-208, 48), (-228, 78), (-268, 86)), ((-166, 42), (-196, 64), (-224, 94), (-268, 86)))], (3, 2.6)): shape(a, b, FIRE, 0.95); pen(T(curve(a, 50)), w, 0.2, 0.4); pen(T(curve(b, 50)), w, 0.2, 0.4)
    # horns: the one behind, then the frill, then the skull, then the horn in front
    def horn(p, w, l):
        p = T(curve(p, 80)); _, nn = normals(p); r = w / 2 * (1 - np.linspace(0, 1, 80)) ** 0.8 + 0.6; region(np.vstack([p + nn * r[:, None], (p - nn * r[:, None])[::-1]]), BELLY, l); pen(p + nn * r[:, None], 2.6, 0.03, 0.15); pen(p - nn * r[:, None], 3.2, 0.03, 0.15)
        for i in range(6, 70, 6): pen([p[i] + nn[i] * r[i] * 0.95, p[i + 2], p[i] - nn[i] * r[i] * 0.95], 1.6, 0.2, 0.2, v=0.8, dense=10, shake=0.1)
    horn([(8, -26), (52, -72), (112, -92), (176, -70)], 22, 0.55)
    jaw_o, jaw_i = [(4, 40), (-52, 60), (-112, 70), (-152, 62), (-172, 44)], [(-14, 22), (-60, 32), (-110, 42), (-150, 42), (-172, 44)]
    shape(jaw_o, jaw_i, BODY, 0.42)
    mouth = np.vstack([T(curve([(-22, 22), (-70, 20), (-120, 16), (-178, 12)], 40)), T(curve(jaw_i, 40))[::-1]]); region(mouth, FIRE, 0.30)
    for x in np.arange(-158, -60, 17): y = 42 - 7 * ((x + 110) / 60) ** 2; t = [(x - 5, y), (x - 1, y - 15), (x + 5, y)]; region(T(t), BELLY, 1.0); pen(T([t[0], t[1]]), 1.8, dense=8); pen(T([t[1], t[2]]), 1.8, dense=8)
    pen(T(curve(jaw_o, 60)), 4.0, 0.05, 0.1); pen(T(curve(jaw_i, 60)), 2.4, 0.1, 0.1)
    for x, L in ((-60, 22), (-92, 26), (-124, 20)): y = 62 + 0.09 * (-x - 60); pen(T(curve([(x, y), (x + 4, y + L * 0.6), (x + 16, y + L)], 20)), 3.0, 0.05, 0.7)
    top = [(38, 8), (28, -20), (0, -44), (-34, -54), (-66, -50), (-92, -30), (-128, -24), (-156, -36), (-184, -30), (-200, -8), (-192, 10)]
    low = [(38, 8), (26, 34), (0, 40), (-22, 26), (-46, 20), (-80, 24), (-116, 16), (-150, 20), (-176, 12), (-192, 10)]
    shape(top, low, BODY, 0.7); sk = np.vstack([T(curve(top, 60)), T(curve(low, 60))[::-1]]); o = T((-70, -46)); shade(sk, lambda x, y: np.clip(1.0 - np.hypot(x - o[0], (y - o[1]) * 1.4) / 150, 0.22, 1))
    for x in np.arange(-176, -52, 18): t = [(x - 6, 15), (x + 1, 34), (x + 6, 16)]; region(T(t), BELLY, 1.0); pen(T([t[0], t[1]]), 2.0, dense=8); pen(T([t[1], t[2]]), 2.0, dense=8)
    pen(T(curve(top, 90)), 4.4, 0.05, 0.05); pen(T(curve(low, 90)), 3.4, 0.05, 0.05)
    # brow, eye, nostril, wrinkles
    region(T(curve([(-96, -14), (-78, -30), (-54, -24), (-46, -12), (-68, -6)], 40, True)), FIRE, 1.0); pen(T(curve([(-98, -14), (-78, -31), (-52, -25), (-42, -10)], 40)), 3.8, 0.2, 0.2); pen(T(curve([(-98, -14), (-72, -5), (-44, -10)], 30)), 2.6); pen(T([(-71, -28), (-73, -17), (-70, -7)]), 5.0, 0.3, 0.3, dense=14)
    pen(T(curve([(-112, -30), (-86, -46), (-52, -44), (-24, -28)], 40)), 4.2, 0.2, 0.3); pen(T(curve([(-180, -16), (-172, -24), (-162, -18), (-166, -10)], 24)), 3.4, 0.2, 0.3)
    for p in ([(-150, -14), (-128, -8), (-104, -12)], [(-146, -4), (-122, 2), (-96, -2)], [(-36, -6), (-20, 4), (-18, 18)], [(-24, -14), (-6, 0), (-4, 18)], [(-12, -24), (8, -8), (10, 12)]): pen(T(curve(p, 24)), 2.0, 0.3, 0.4, v=0.85)
    for x, y in [(x, y) for x in range(-44, 24, 12) for y in range(-40, 26, 11)]:
        if rng.random() < 0.75 and cv2.pointPolygonTest(sk.astype(np.float32), tuple(map(float, T((x, y)))), True) > 7: g = np.linspace(-1, 1, 7); pen(T(np.stack([x + 4.6 * np.sqrt(1 - g**2), y + g * 4.4], 1)), 1.4, 0.3, 0.3, v=0.6, shake=0.05)
    for a, b, w in (((14, -4), (92, 4), 15), ((14, 14), (88, 44), 15), ((6, 28), (62, 78), 14)): a, b = np.array(a, float), np.array(b, float); d = b - a; q = np.array([-d[1], d[0]]) / np.hypot(*d) * w; shape([a - q, a + d * 0.5 - q * 0.9, b], [a + q, a + d * 0.45 + q * 0.3, b], WING, 0.6); pen(T(curve([a - q, a + d * 0.5 - q * 0.9, b], 40)), 2.8, 0.1, 0.3); pen(T(curve([a + q, a + d * 0.45 + q * 0.3, b], 40)), 2.4, 0.1, 0.3); pen(T(curve([a, a + d * 0.5 - q * 0.2, a + d * 0.86], 30)), 1.4, v=0.7)
    horn([(-16, -40), (18, -92), (78, -128), (156, -124)], 30, 0.95)

if __name__ == '__main__':
    from PIL import Image
    picture()
    big = (W * 3 // 2, H * 3 // 2)
    small = lambda a: np.clip(cv2.resize(a.astype(np.float32), big, interpolation=cv2.INTER_AREA), 0, 1)
    tone, of = np.clip(light, 0, 1) ** 1.3, lambda c: np.abs(part - c) < 0.02
    ink_, body, wing_, gold, moon, fire = map(small, (np.clip(ink, 0, 1), tone * of(BODY), tone * of(WING), tone * of(BELLY), tone * of(SKY), tone * of(FIRE)))
    for name, layers in (('pen', (ink_, body, wing_)), ('paint', (gold, moon, fire))):
        img = Image.fromarray((np.dstack(layers) * 255 + 0.5).astype(np.uint8)); img.save(name + '.avif', quality=82, subsampling='4:4:4', speed=4); img.save(name + '.webp', quality=92, method=6)
    # how it looks, only for us
    base, g = np.array([0.045, 0.058, 0.055]), np.array([0.96, 0.78, 0.42]); every = sum((body, wing_, gold, moon, fire))
    img = base + sum(l[..., None] * np.array(c) for l, c in ((body, (0.13, 0.24, 0.17)), (wing_, (0.40, 0.13, 0.07)), (gold, (0.52, 0.38, 0.17)), (moon, (0.42, 0.33, 0.15)), (fire, (0.95, 0.48, 0.12))))
    i = ink_[..., None]; img = img * (1 - 0.8 * i) + g * i * (0.55 + 0.45 * np.clip(every * 1.7, 0, 1))[..., None]
    cv2.imwrite('look.png', (img[..., ::-1].clip(0, 1) * 255).astype(np.uint8)); print('drawn', img.shape)
