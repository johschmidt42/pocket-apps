"""The shared parts of the layout sketches of the painted maps (see README.md).

A chapter file (for example chapter2.py) gives the levels with their places, the drawing of the zones and the zone
names. Then it calls `main()`, which writes into the output folder:

- plain.svg: the color sketch with no text and no path, the input for Gemini.
- labeled.svg: the same sketch with the path, the numbered levels, the zone names, the bands that the screen covers
  and a legend, for the user and for Claude.
- grid.svg (only with --grid <picture.png>): a painted picture (PNG or JPEG) with a grid and the circles of the levels, to check
  that the places of the picture match the points.

Units: the field of the map is 100 wide and 56.25 high, as `MAP_PLACES` in apps/bugfight/src/ui/map-places.ts.
One unit is 16 pixels (1600 x 900). Turn an SVG into a PNG with `rsvg-convert plain.svg -o plain.png`.
"""

import base64
import math
import os
import random
import sys

S = 16
W, H = 1600, 900
# The radius of a level on the map: half the diameter in MAP_SIZES (map-places.ts).
RADIUS = {"step": 2.5, "mini": 4.0, "end": 6.5}


def p(v):
    return round(v * S, 1)


def blob(cx, cy, rx, ry, color, opacity=1.0, blur="soft"):
    """A soft colored area. blur "soft" for a thing, "wide" for a zone of light or color."""
    return (
        f'<ellipse cx="{p(cx)}" cy="{p(cy)}" rx="{p(rx)}" ry="{p(ry)}" fill="{color}" '
        f'opacity="{opacity}" filter="url(#{blur})"/>'
    )


def scatter(cx, cy, rx, ry, n, draw):
    """Calls draw(x, y) n times at random points in an ellipse."""
    parts = []
    for _ in range(n):
        a = random.uniform(0, 2 * math.pi)
        r = math.sqrt(random.random())
        parts.append(draw(cx + math.cos(a) * rx * r, cy + math.sin(a) * ry * r))
    return parts


def dot(x, y, color, r=0.35, edge=None):
    stroke = f' stroke="{edge}" stroke-width="2"' if edge else ""
    return f'<circle cx="{p(x)}" cy="{p(y)}" r="{p(r)}" fill="{color}"{stroke}/>'


def leaf(x, y, color, size=0.9):
    rot = random.uniform(0, 180)
    return (
        f'<ellipse cx="{p(x)}" cy="{p(y)}" rx="{p(size)}" ry="{p(size * 0.45)}" fill="{color}" '
        f'transform="rotate({rot:.0f} {p(x)} {p(y)})"/>'
    )


def log(x1, y1, x2, y2, width, color, edge):
    """A thick line with an outline: a trunk, a root, a handle."""
    return (
        f'<line x1="{p(x1)}" y1="{p(y1)}" x2="{p(x2)}" y2="{p(y2)}" stroke="{edge}" '
        f'stroke-width="{p(width + 0.5)}" stroke-linecap="round"/>'
        f'<line x1="{p(x1)}" y1="{p(y1)}" x2="{p(x2)}" y2="{p(y2)}" stroke="{color}" '
        f'stroke-width="{p(width)}" stroke-linecap="round"/>'
    )


def poly(points, color, edge="#2a2018", width=3):
    d = " ".join(f"{p(x)},{p(y)}" for x, y in points)
    return f'<polygon points="{d}" fill="{color}" stroke="{edge}" stroke-width="{width}" stroke-linejoin="round"/>'


def frame():
    """Dark corners and a soft dark edge, as the painted maps have them."""
    s = [blob(cx, cy, 13, 9, "#16301a", 0.95, "wide") for cx, cy in ((0, 0), (100, 0), (0, 56.25), (100, 56.25))]
    s.append(f'<rect width="{W}" height="{H}" fill="url(#edge)"/>')
    return s


def path_d(points):
    """A Catmull-Rom spline through the places, as cubic Bézier curves (about as the game draws its path)."""
    d = f"M{p(points[0][0])},{p(points[0][1])}"
    for i in range(len(points) - 1):
        p0 = points[max(i - 1, 0)]
        p1, p2 = points[i], points[i + 1]
        p3 = points[min(i + 2, len(points) - 1)]
        c1 = (p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6)
        c2 = (p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6)
        d += f" C{p(c1[0])},{p(c1[1])} {p(c2[0])},{p(c2[1])} {p(p2[0])},{p(p2[1])}"
    return d


def bands():
    """The bands that the screen covers: the limits of map-places.test.ts. No level may stand there."""
    return [
        f'<rect width="{W}" height="{p(6.5)}" fill="url(#hatch)"/>',
        f'<rect y="{p(6.5)}" width="{p(7)}" height="{p(35.5)}" fill="url(#hatch)"/>',
        f'<rect x="{p(93)}" y="{p(6.5)}" width="{p(7)}" height="{p(35.5)}" fill="url(#hatch)"/>',
        f'<rect y="{p(42)}" width="{p(43)}" height="{p(14.25)}" fill="url(#hatch)"/>',
        f'<rect x="{p(43)}" y="{p(46)}" width="{p(15)}" height="{p(10.25)}" fill="url(#hatch)"/>',
        f'<rect x="{p(58)}" y="{p(42)}" width="{p(42)}" height="{p(14.25)}" fill="url(#hatch)"/>',
        f'<text x="{W / 2}" y="{p(4.2)}" class="band">title of the chapter: no places here (painted ground is fine)</text>',
        f'<text x="{p(21.5)}" y="{p(53)}" class="band">level name</text>',
        f'<text x="{p(79)}" y="{p(53)}" class="band">Seven&#8217;s gear and start</text>',
        f'<text x="{p(50.5)}" y="{p(53)}" class="band">bar</text>',
    ]


def marks(levels, path=True):
    s = []
    if path:
        pts = [(x, y) for _, x, y, _ in levels]
        s.append(
            f'<path d="{path_d(pts)}" fill="none" stroke="#fff6d8" stroke-width="5" stroke-dasharray="14 10" opacity="0.95"/>'
        )
    for i, (_name, x, y, size) in enumerate(levels):
        ring = {"step": "#fff6d8", "mini": "#ffb347", "end": "#ff6a4d"}[size]
        s.append(
            f'<circle cx="{p(x)}" cy="{p(y)}" r="{p(RADIUS[size])}" fill="#1b2416" fill-opacity="0.85" stroke="{ring}" stroke-width="5"/>'
        )
        s.append(f'<text x="{p(x)}" y="{p(y) + 11}" class="num">{i}</text>')
    return s


def legend(levels):
    s = [f'<rect y="{H}" width="{W}" height="230" fill="#141a12"/>']
    for i, (name, _x, _y, size) in enumerate(levels):
        col, row = divmod(i, 6)
        mark = {"step": "", "mini": "  (mini boss)", "end": "  (end boss)"}[size]
        s.append(f'<text x="{30 + col * W / 3}" y="{H + 40 + row * 32}" class="legend">{i}  {name}{mark}</text>')
    return s


def grid(picture, levels):
    """The painted picture with a grid every 5 units and the circles of the levels on it."""
    # rsvg-convert loads no files outside the folder of the SVG: the picture goes into the SVG as data.
    kind = "png" if picture.lower().endswith(".png") else "jpeg"
    with open(picture, "rb") as f:
        data = base64.b64encode(f.read()).decode()
    s = [f'<image href="data:image/{kind};base64,{data}" width="{W}" height="{H}" preserveAspectRatio="none"/>']
    for x in range(0, 101, 5):
        s.append(f'<line x1="{p(x)}" y1="0" x2="{p(x)}" y2="{H}" stroke="#fff" stroke-opacity="{0.5 if x % 10 == 0 else 0.2}"/>')
        if x % 10 == 0:
            s.append(f'<text x="{p(x) + 12}" y="16" class="grid">{x}</text>')
    for y in range(0, 57, 5):
        s.append(f'<line x1="0" y1="{p(y)}" x2="{W}" y2="{p(y)}" stroke="#fff" stroke-opacity="{0.5 if y % 10 == 0 else 0.2}"/>')
        if y % 10 == 0:
            s.append(f'<text x="14" y="{p(y) - 3}" class="grid">{y}</text>')
    for i, (_name, x, y, size) in enumerate(levels):
        s.append(f'<circle cx="{p(x)}" cy="{p(y)}" r="{p(RADIUS[size])}" fill="none" stroke="#ff0" stroke-width="3"/>')
        s.append(f'<text x="{p(x)}" y="{p(y) + 7}" class="gridnum">{i}</text>')
    return s


def svg(parts, height):
    head = f"""<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{height}" viewBox="0 0 {W} {height}">
<defs>
  <filter id="soft" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="6"/></filter>
  <filter id="wide" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="40"/></filter>
  <radialGradient id="edge" cx="50%" cy="50%" r="75%">
    <stop offset="60%" stop-color="#000" stop-opacity="0"/><stop offset="100%" stop-color="#0b1a0c" stop-opacity="0.7"/>
  </radialGradient>
  <pattern id="hatch" width="18" height="18" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
    <rect width="18" height="18" fill="#000" fill-opacity="0.28"/><line x1="0" y1="0" x2="0" y2="18" stroke="#fff" stroke-opacity="0.25" stroke-width="5"/>
  </pattern>
  <style>
    text {{ font-family: Helvetica, Arial, sans-serif; text-anchor: middle; }}
    .num {{ font-size: 30px; font-weight: 800; fill: #fff6d8; }}
    .zone {{ font-size: 21px; font-weight: 700; fill: #fff; paint-order: stroke; stroke: #0e140c; stroke-width: 5px; letter-spacing: 1px; }}
    .band {{ font-size: 20px; font-style: italic; fill: #fff; fill-opacity: 0.85; paint-order: stroke; stroke: #000; stroke-width: 4px; }}
    .legend {{ font-size: 22px; fill: #e8e2cc; text-anchor: start; }}
    .grid {{ font-size: 14px; fill: #fff; }}
    .gridnum {{ font-size: 18px; font-weight: 700; fill: #ff0; }}
  </style>
</defs>
"""
    return head + "\n".join(parts) + "\n</svg>\n"


def main(levels, sketch, zones):
    """levels: (name, x, y, size) in the order of the path. sketch(): the SVG parts of the plain sketch.
    zones: (x, y, text) of the zone names in the labeled sketch."""
    args = sys.argv[1:]
    if not args:
        sys.exit("usage: python3 chapterN.py <output folder> [--grid <painted picture.png>]")
    out = args[0]
    os.makedirs(out, exist_ok=True)
    if "--grid" in args:
        picture = args[args.index("--grid") + 1]
        with open(f"{out}/grid.svg", "w") as f:
            f.write(svg(grid(picture, levels), H))
        return
    base = sketch()
    names = [f'<text x="{p(x)}" y="{p(y)}" class="zone">{text}</text>' for x, y, text in zones]
    with open(f"{out}/plain.svg", "w") as f:
        f.write(svg(base, H))
    with open(f"{out}/labeled.svg", "w") as f:
        f.write(svg(base + bands() + marks(levels) + names + legend(levels), H + 230))
