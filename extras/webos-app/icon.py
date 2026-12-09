# Erzeugt icon.png (80 px) und largeIcon.png (130 px) ohne Abhängigkeiten.
# Motiv: oranger Kiesel (Pebble) auf dunklem Grund, darin ein Haus mit kleinem Schaltungsbaum (Smart Home).
# Aufruf: python3 icon.py [vorschau-groesse]   – mit Zahl zusätzlich vorschau.png in dieser Größe
import zlib, struct, math, sys

BG_OBEN, BG_UNTEN = (13, 14, 19), (24, 26, 36)
KIESEL_HELL, KIESEL_DUNKEL = (255, 184, 70), (255, 132, 0)
ZEICHEN = (28, 18, 6)

def seg(px, py, ax, ay, bx, by):
    """Abstand eines Punkts zur Strecke a–b."""
    dx, dy = bx - ax, by - ay
    t = max(0, min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy)))
    return math.hypot(px - ax - t * dx, py - ay - t * dy)

HAUS = [(0.315, 0.505), (0.5, 0.335), (0.685, 0.505), (0.685, 0.715), (0.315, 0.715)]
STAMM = [((0.5, 0.715), (0.5, 0.505)), ((0.5, 0.635), (0.415, 0.565)), ((0.5, 0.6), (0.585, 0.53))]
KNOTEN = [(0.5, 0.505), (0.415, 0.565), (0.585, 0.53)]

def farbe(u, v):
    # Hintergrund: leichter Verlauf von oben nach unten
    c = [BG_OBEN[i] + (BG_UNTEN[i] - BG_OBEN[i]) * v for i in range(3)]
    # Weicher Schatten unter dem Kiesel
    sx, sy = u - 0.5, v - 0.56
    s = (abs(sx / 0.42)) ** 4 + (abs(sy / 0.38)) ** 4
    if s < 1.6:
        k = 0.45 * max(0, 1 - s / 1.6)
        c = [x * (1 - k) for x in c]
    # Kiesel: Superellipse, leicht gedreht
    dx, dy = u - 0.5, v - 0.525
    a = math.radians(-7)
    px, py = dx * math.cos(a) - dy * math.sin(a), dx * math.sin(a) + dy * math.cos(a)
    d = (abs(px / 0.395)) ** 3.2 + (abs(py / 0.355)) ** 3.2
    if d >= 1:
        return c
    # Verlauf im Kiesel plus Glanz oben links
    t = min(1, max(0, (py + 0.355) / 0.71))
    k = [KIESEL_HELL[i] + (KIESEL_DUNKEL[i] - KIESEL_HELL[i]) * t for i in range(3)]
    g = math.hypot(u - 0.36, v - 0.3)
    if g < 0.2:
        k = [x + (255 - x) * 0.22 * (1 - g / 0.2) for x in k]
    # Zeichen: Hausumriss, Schaltungsbaum, Knoten
    w = 0.026
    dist = min(seg(u, v, *HAUS[i], *HAUS[(i + 1) % len(HAUS)]) for i in range(len(HAUS))) - w
    dist = min(dist, min(seg(u, v, *a_, *b_) for a_, b_ in STAMM) - 0.017)
    dist = min(dist, min(math.hypot(u - x, v - y) for x, y in KNOTEN) - 0.034)
    if dist < 0:
        k = list(ZEICHEN)
    return k

def png(n, pfad, ss=4):
    rows = []
    for y in range(n):
        r = bytearray([0])
        for x in range(n):
            acc = [0.0, 0.0, 0.0]
            for j in range(ss):
                for i in range(ss):
                    f = farbe((x + (i + 0.5) / ss) / n, (y + (j + 0.5) / ss) / n)
                    acc = [acc[q] + f[q] for q in range(3)]
            r += bytes(int(max(0, min(255, a / (ss * ss)))) for a in acc)
        rows.append(bytes(r))
    raw = zlib.compress(b"".join(rows), 9)
    def chunk(t, d): return struct.pack(">I", len(d)) + t + d + struct.pack(">I", zlib.crc32(t + d) & 0xffffffff)
    open(pfad, "wb").write(b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", struct.pack(">IIBBBBB", n, n, 8, 2, 0, 0, 0)) + chunk(b"IDAT", raw) + chunk(b"IEND", b""))

png(80, "icon.png"); png(130, "largeIcon.png")
if len(sys.argv) > 1:
    png(int(sys.argv[1]), "vorschau.png", ss=2)
