"""The layout sketch of the map of chapter 3, the picnic (painted in 81.0). See README.md.

The nest in the sketch lies on the ground. In Gemini, the user let it hang from a low branch in a round of changes,
and Gemini added wine glasses.
The user also painted a second grill at the right edge for the harvestman, in the place of the tall grass. The points of the levels follow the painted picture, as MAP_PLACES has them.

Run: python3 chapter3.py <output folder> [--grid <painted picture.png>]
"""

import math
import random

from kit import H, W, blob, dot, main, p, poly, scatter

random.seed(11)

# The levels of chapter 3 in their order, with their places from MAP_PLACES (map-places.ts).
LEVELS = [
    ("Fork (workshop)", 83, 38, "step"),
    ("On the Lawn", 72, 39, "step"),
    ("Picnic Blanket", 54, 38.5, "step"),
    ("Fly Swatter", 45, 37, "step"),
    ("Cream Cake", 26, 38, "step"),
    ("Lord of the Flies", 11.5, 34, "mini"),
    ("Workshop", 27, 14.5, "step"),
    ("Melon", 41, 13.5, "step"),
    ("At the Grill", 56.5, 17, "step"),
    ("Popcorn!", 76.5, 15, "step"),
    ("Harvestman", 85, 27, "mini"),
    ("Workshop", 75.5, 28.5, "step"),
    ("Jam Jars", 68, 25.5, "step"),
    ("Bottle Run", 60.5, 28.5, "step"),
    ("Paper Nest", 51.5, 25, "step"),
    ("Workshop", 45.5, 28.5, "step"),
    ("Wasp Queen", 25, 26.5, "end"),
]

def sketch():
    s = []
    # The lawn of a garden in the warm afternoon sun, with mowing stripes.
    s.append(f'<rect width="{W}" height="{H}" fill="#6fa83c"/>')
    for i in range(-4, 14):
        x = i * 9
        s.append(f'<polygon points="{p(x)},0 {p(x + 4.5)},0 {p(x + 12)},{p(56.25)} {p(x + 7.5)},{p(56.25)}" fill="#86bf48" opacity="0.35"/>')
    s.append(blob(80, 42, 20, 12, "#93c94f", 0.8, "wide"))

    # 0–1 The lawn at the bottom right: daisies, clover, dandelion clocks; a closed wicker basket.
    s += scatter(76, 38, 14, 8, 40, lambda x, y: dot(x, y, random.choice(["#ffffff", "#ffffff", "#f4d23c"]), 0.32))
    for x, y in ((72, 33), (66, 40.5), (79, 33.5)):
        s.append(dot(x, y, "#f3f1ea", 0.9, "#c9c4b4"))
    s.append(f'<rect x="{p(78.5)}" y="{p(34.5)}" width="{p(9)}" height="{p(6.5)}" rx="{p(1)}" fill="#c08a4a" stroke="#5a3a1c" stroke-width="4"/>')
    for k in range(1, 6):
        s.append(f'<line x1="{p(78.5 + k * 1.5)}" y1="{p(34.5)}" x2="{p(78.5 + k * 1.5)}" y2="{p(41)}" stroke="#8e6232" stroke-width="3"/>')
    s.append(f'<path d="M{p(80.5)},{p(34.5)} q{p(2.5)},{p(-3.5)} {p(5)},0" fill="none" stroke="#5a3a1c" stroke-width="{p(0.5)}"/>')

    # 2–5 Two cloths on the lawn: a patchwork quilt (the picnic blanket, the fly swatter on it) and a violet gray
    # tablecloth with the cream cake on lace paper and, at its corner, the plates and crumbs of the Lord of the Flies.
    quilt = [(33, 32.5), (62, 33.5), (61, 46), (31, 45)]
    s.append(poly(quilt, "#e8d9b8", "#7a6a50", 4))
    colors = ["#d9705a", "#5d8fc4", "#e8c25a", "#7cb36a", "#c98fb0", "#f0e8d6"]
    for i in range(6):
        for j in range(3):
            x0, y0 = 33 + i * 4.8, 33 + j * 4.1
            s.append(
                f'<rect x="{p(x0 + 0.2)}" y="{p(y0 + 0.2)}" width="{p(4.4)}" height="{p(3.7)}" fill="{random.choice(colors)}" opacity="0.85"/>'
            )
    # The fly swatter: a flat net on a long handle.
    s.append(f'<line x1="{p(42)}" y1="{p(37)}" x2="{p(50)}" y2="{p(43)}" stroke="#2f6fb0" stroke-width="{p(0.6)}" stroke-linecap="round"/>')
    s.append(f'<rect x="{p(36.5)}" y="{p(33.8)}" width="{p(5.5)}" height="{p(4.4)}" rx="{p(0.6)}" fill="#3d84c8" stroke="#1d4b7a" stroke-width="3" transform="rotate(37 {p(39)} {p(36)})"/>')
    # Biscuits, a pretzel and a plate on the quilt.
    s.append(dot(56, 36, "#f6f3ec", 2.0, "#9a948a"))
    s += [dot(56 + dx, 36 + dy, "#c98a42", 0.5, "#6a4420") for dx, dy in ((-0.6, -0.4), (0.7, 0.2), (0, 0.9))]
    s.append(dot(52, 41.5, "#b86e2a", 0.9, "#5a3410"))

    cloth = [(4, 27), (33, 31), (32, 47), (3, 46)]
    s.append(poly(cloth, "#8d86a0", "#4a4458", 4))
    # The cream cake on lace paper.
    s.append(dot(25.5, 37.5, "#f7f2ea", 6.2, "#c9c0b0"))
    for i in range(24):
        a = i / 24 * 2 * math.pi
        s.append(dot(25.5 + math.cos(a) * 6.2, 37.5 + math.sin(a) * 6.2, "#f7f2ea", 0.6))
    s.append(dot(25.5, 37.5, "#fbf3e2", 4.6, "#b89a78"))
    for i in range(8):
        a = i / 8 * 2 * math.pi
        s.append(dot(25.5 + math.cos(a) * 3.4, 37.5 + math.sin(a) * 3.4, "#c0182a", 0.55, "#6a0a12"))
    s += scatter(25.5, 37.5, 2.2, 2.2, 10, lambda x, y: dot(x, y, "#3b4ea8", 0.3))
    s += scatter(25.5, 37.5, 3.5, 3.5, 14, lambda x, y: dot(x, y, "#4a2a18", 0.18))
    # The corner of the Lord of the Flies: two plates with crumbs and a fork.
    s.append(dot(11, 30.5, "#f6f3ec", 2.4, "#9a948a"))
    s.append(dot(15.5, 33, "#f6f3ec", 1.6, "#9a948a"))
    s += scatter(11, 30.5, 1.8, 1.8, 12, lambda x, y: dot(x, y, "#c99a5a", 0.25))
    s.append(f'<line x1="{p(7)}" y1="{p(34)}" x2="{p(10)}" y2="{p(36.5)}" stroke="#b8bcc4" stroke-width="{p(0.4)}" stroke-linecap="round"/>')

    # 7 The melon: a half watermelon and slices on a dark wooden board, cut oranges, grapes.
    s.append(f'<rect x="{p(34.5)}" y="{p(10.5)}" width="{p(13)}" height="{p(8.5)}" rx="{p(1.2)}" fill="#5a3a22" stroke="#2a1a0e" stroke-width="4"/>')
    s.append(dot(40, 14.8, "#2f7a2a", 3.0, "#1a4a16"))
    s.append(dot(40, 14.8, "#e23a4a", 2.4))
    s += scatter(40, 14.8, 1.8, 1.8, 10, lambda x, y: dot(x, y, "#1a1210", 0.15))
    s.append(f'<path d="M{p(43.5)},{p(12)} a{p(2.5)},{p(2.5)} 0 0 0 {p(3.5)},{p(3)} z" fill="#e23a4a" stroke="#2f7a2a" stroke-width="5"/>')
    s.append(dot(45, 17.2, "#f39a2a", 1.0, "#c06a10"))
    s += [dot(36.5 + dx, 17 + dy, "#7a3a8a", 0.45, "#3a1a44") for dx, dy in ((0, 0), (0.8, 0.2), (0.4, -0.6), (1.1, -0.5))]

    # 8–9 The grill at the top: a round grill with embers under the grate, sausages and corn; a pan of popcorn on
    # its right side. Scorched grass around it. 10 The harvestman: tall shady grass at the right edge.
    s.append(blob(62, 17, 11, 8.5, "#4a5a2a", 0.7, "soft"))
    s.append(dot(61, 16.5, "#2a2a2c", 7.2, "#111"))
    s.append(dot(61, 16.5, "#e8622a", 6.0))
    s += scatter(61, 16.5, 5.2, 5.2, 30, lambda x, y: dot(x, y, random.choice(["#ffb04a", "#b8321a", "#ffd06a"]), 0.4))
    for k in range(-5, 6):
        s.append(
            f'<line x1="{p(61 + k)}" y1="{p(16.5 - math.sqrt(max(36 - k * k, 0)))}" x2="{p(61 + k)}" y2="{p(16.5 + math.sqrt(max(36 - k * k, 0)))}" stroke="#55555a" stroke-width="3"/>'
        )
    for x, y in ((58, 14.5), (59, 17.5), (57.8, 19.6)):
        s.append(f'<rect x="{p(x - 1.8)}" y="{p(y - 0.45)}" width="{p(3.6)}" height="{p(0.9)}" rx="{p(0.45)}" fill="#a0482a" stroke="#4a1a0c" stroke-width="2"/>')
    s.append(f'<rect x="{p(61.5)}" y="{p(12.5)}" width="{p(1.2)}" height="{p(4)}" rx="{p(0.6)}" fill="#f0c83a" stroke="#8a6a10" stroke-width="2"/>')
    s.append(dot(72, 15, "#3a3a3e", 3.0, "#111"))
    s += scatter(72, 15, 2.3, 2.3, 22, lambda x, y: dot(x, y, "#fbf4dc", 0.42, "#c9b88a"))
    s.append(f'<line x1="{p(74.8)}" y1="{p(16.2)}" x2="{p(79)}" y2="{p(18.3)}" stroke="#2a2a2e" stroke-width="{p(0.7)}" stroke-linecap="round"/>')
    s += scatter(76, 13, 5, 3, 8, lambda x, y: dot(x, y, "#fbf4dc", 0.38, "#c9b88a"))
    s.append(blob(88, 27, 7, 9, "#2f4a24", 0.9, "soft"))
    for k in range(12):
        x = 84 + random.uniform(-2, 7)
        s.append(f'<line x1="{p(x)}" y1="{p(33)}" x2="{p(x + random.uniform(-3, 3))}" y2="{p(21 + random.uniform(-2, 2))}" stroke="#4f7a32" stroke-width="3"/>')

    # 12–13 The jam jars and the bottles in the middle at the right: jars with checked lids, an open jar with a spoon,
    # tall glass bottles, one lying.
    for x, y, c in ((66, 24.5, "#b0182a"), (69.5, 26.5, "#e8822a"), (67.5, 28.3, "#6a1a5a")):
        s.append(dot(x, y, c, 1.5, "#3a1010"))
        s.append(dot(x, y, "#ffffff", 1.0, "#c02a2a"))
    s.append(dot(71, 23.5, "#b0182a", 1.4, "#3a1010"))
    s.append(f'<line x1="{p(71)}" y1="{p(23.5)}" x2="{p(73.5)}" y2="{p(21.5)}" stroke="#c8ccd4" stroke-width="{p(0.4)}" stroke-linecap="round"/>')
    for x, y, c in ((59, 27, "#5aa86a"), (61.5, 29.8, "#7ab8c8"), (62.5, 26.3, "#a8783a")):
        s.append(dot(x, y, c, 1.2, "#1a3a2a"))
        s.append(dot(x, y, "#e8f4f0", 0.45))
    s.append(f'<line x1="{p(56)}" y1="{p(30.5)}" x2="{p(59.5)}" y2="{p(31.8)}" stroke="#5aa86a" stroke-width="{p(1.6)}" stroke-linecap="round" opacity="0.9"/>')

    # 14–16 The landmark: a big wasp nest of gray, beige and brown paper in the grass, as round shells that lie over
    # each other as tiles. At its left end it is torn open: the combs show. Its round entrance at the right.
    s.append(f'<ellipse cx="{p(41)}" cy="{p(27)}" rx="{p(10.5)}" ry="{p(6.8)}" fill="#3a3a2a" opacity="0.5" filter="url(#soft)"/>')
    s.append(f'<ellipse cx="{p(41)}" cy="{p(26.5)}" rx="{p(10)}" ry="{p(6.2)}" fill="#b8ad98" stroke="#4a4234" stroke-width="4"/>')
    for i in range(7):
        r = 9 - i * 1.2
        c = ["#a89a82", "#c8bca4", "#9a8a72", "#bcae94", "#8e8068", "#c4b8a0", "#a0927a"][i]
        s.append(
            f'<path d="M{p(41 - r)},{p(26.5)} a{p(r)},{p(r * 0.6)} 0 0 1 {p(2 * r)},0" fill="none" stroke="{c}" stroke-width="{p(0.9)}"/>'
        )
    s.append(f'<ellipse cx="{p(33.5)}" cy="{p(27)}" rx="{p(4)}" ry="{p(3.8)}" fill="#e8dcc0" stroke="#4a4234" stroke-width="3"/>')
    for i in range(-2, 3):
        for j in range(-2, 3):
            x, y = 33.5 + i * 1.3 + (j % 2) * 0.65, 27 + j * 1.15
            if (x - 33.5) ** 2 + (y - 27) ** 2 < 11:
                s.append(
                    f'<polygon points="{" ".join(f"{p(x + 0.6 * math.cos(a))},{p(y + 0.6 * math.sin(a))}" for a in [k * math.pi / 3 for k in range(6)])}" fill="#f4ead0" stroke="#a8946a" stroke-width="2"/>'
                )
    s.append(dot(50, 25.5, "#1a1610", 1.0))

    # The frame: darker leaves, a hedge and clover at the corners and the edges; the shade of a tree at the top left.
    s.append(blob(12, 10, 16, 10, "#355a26", 0.7, "wide"))
    for cx, cy in ((0, 0), (100, 0), (0, 56.25), (100, 56.25)):
        s.append(blob(cx, cy, 13, 9, "#16301a", 0.95, "wide"))
    s.append(f'<rect width="{W}" height="{H}" fill="url(#edge)"/>')
    return s



ZONES = [
    (80, 45.5, "LAWN · wicker basket"),
    (47, 47.6, "PATCHWORK QUILT · fly swatter"),
    (17, 49.5, "TABLECLOTH · cream cake"),
    (12, 25.2, "PLATES, CRUMBS"),
    (41, 9.2, "MELON ON A BOARD"),
    (58.5, 33.6, "BOTTLES"),
    (66, 9.0, "ROUND GRILL · popcorn pan"),
    (88, 18.6, "TALL SHADY GRASS"),
    (69, 31.8, "JAM JARS"),
    (43.5, 21.4, "WASP NEST · combs at the left"),
]

main(LEVELS, sketch, ZONES)
