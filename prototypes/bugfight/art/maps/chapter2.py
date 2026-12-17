"""The layout sketch of the map of chapter 2, the forest floor (painted in 79.0). See README.md.

Run: python3 chapter2.py <output folder> [--grid <painted picture.png>]
"""

import math
import random

from kit import H, W, blob, dot, leaf, log, main, p, scatter

random.seed(7)

# The levels of chapter 2 in their order, with their places from MAP_PLACES (map-places.ts).
LEVELS = [
    ("Fork (workshop)", 14, 38, "step"),
    ("Forest Edge", 28.5, 36, "step"),
    ("Dead Wood", 43, 38.5, "step"),
    ("Puffballs", 57.5, 36, "step"),
    ("Leaf Road", 70.5, 38.8, "step"),
    ("Giant Leafcutter", 85, 28, "mini"),
    ("Workshop", 72, 17, "step"),
    ("Mushroom Glade", 56, 15, "step"),
    ("Egg Thieves", 40.5, 17, "step"),
    ("Spider Thicket", 25, 15, "step"),
    ("Giant Centipede", 12, 27, "mini"),
    ("Workshop", 21.5, 28.5, "step"),
    ("Old Leaves", 29, 25.5, "step"),
    ("Ball Rollers", 36.5, 28.5, "step"),
    ("Old Oak", 44, 25.5, "step"),
    ("Workshop", 51.5, 28.5, "step"),
    ("Stag Beetle", 64.5, 27, "end"),
]

def sketch():
    s = []
    # The forest floor, a little brighter at the sunny edge at the bottom left.
    s.append(f'<rect width="{W}" height="{H}" fill="#5f7c3a"/>')
    s.append(blob(8, 44, 30, 22, "#9ccf4e", 0.9, "wide"))
    s.append(blob(64, 27, 19, 15, "#6fae3c", 0.9, "wide"))  # the clearing around the stump
    s.append(blob(32, 15, 17, 9, "#2e5a52", 0.85, "wide"))  # the thicket in the shade
    s.append(blob(28, 27, 13, 5.5, "#6b4e3a", 0.85, "wide"))  # the leaf litter
    s.append(blob(42, 38.5, 9, 6, "#6e5a3e", 0.8, "wide"))  # the dead wood

    # 0–1 The forest edge: a sunny meadow with white and blue flowers, a fallen birch.
    s += scatter(18, 39, 14, 9, 70, lambda x, y: dot(x, y, random.choice(["#ffffff", "#ffffff", "#6f9fe8"])))
    s.append(log(19, 31.5, 31, 34.5, 1.6, "#eeeadf", "#3a3a34"))
    for t in (0.2, 0.4, 0.6, 0.8):
        x, y = 19 + 12 * t, 31.5 + 3 * t
        s.append(f'<rect x="{p(x - 0.25)}" y="{p(y - 0.6)}" width="{p(0.5)}" height="{p(1.2)}" fill="#2b2b28"/>')

    # 2 The dead wood: rotten trunks across the floor, bracket fungi.
    s.append(log(36, 35, 48, 40, 2.0, "#7d5a3a", "#3b2a1c"))
    s.append(log(38, 41.5, 47, 36.5, 1.4, "#6e4e33", "#3b2a1c"))
    for x, y in ((40, 36.4), (44, 38.1), (46.5, 39.2), (41.5, 39.3)):
        s.append(f'<ellipse cx="{p(x)}" cy="{p(y)}" rx="{p(0.9)}" ry="{p(0.5)}" fill="#c9874a" stroke="#5a3a20" stroke-width="2"/>')

    # 4–6 The leaf road: a pale road of the leafcutter ants. From the clearing along the bottom to her nest at the
    # right edge, and from the nest back up to the top of the clearing.
    road = f"M{p(59)},{p(39)} C{p(66)},{p(41)} {p(78)},{p(41)} {p(84)},{p(33)} " f"C{p(88)},{p(24)} {p(80)},{p(15)} {p(64)},{p(14)}"
    s.append(f'<path d="{road}" fill="none" stroke="#3d3220" stroke-width="{p(2.6)}" stroke-linecap="round" opacity="0.5"/>')
    s.append(f'<path d="{road}" fill="none" stroke="#d9c79c" stroke-width="{p(2.0)}" stroke-linecap="round"/>')
    for t in range(40):
        u = t / 40
        if u < 0.5:
            v = u * 2
            x = (1 - v) ** 3 * 59 + 3 * (1 - v) ** 2 * v * 66 + 3 * (1 - v) * v**2 * 78 + v**3 * 84
            y = (1 - v) ** 3 * 39 + 3 * (1 - v) ** 2 * v * 41 + 3 * (1 - v) * v**2 * 41 + v**3 * 33
        else:
            v = (u - 0.5) * 2
            x = (1 - v) ** 3 * 84 + 3 * (1 - v) ** 2 * v * 88 + 3 * (1 - v) * v**2 * 80 + v**3 * 64
            y = (1 - v) ** 3 * 33 + 3 * (1 - v) ** 2 * v * 24 + 3 * (1 - v) * v**2 * 15 + v**3 * 14
        s.append(leaf(x + random.uniform(-0.5, 0.5), y + random.uniform(-0.5, 0.5), "#78c03a", 0.5))
    # 5 The nest of the giant leafcutter at the right edge: a big mound of cut leaves.
    s.append(blob(88.5, 28, 7, 6.5, "#8a6a42", 1, "soft"))
    s += scatter(88.5, 28, 5.5, 5, 45, lambda x, y: leaf(x, y, random.choice(["#7cc03c", "#5e9e32", "#a3c24a"]), 0.7))
    s.append(f'<ellipse cx="{p(86)}" cy="{p(29.5)}" rx="{p(1.3)}" ry="{p(0.9)}" fill="#1e140c"/>')

    # 16 The landmark: the huge stump of a cut old oak, with sap, in the middle of a mossy clearing.
    # 14–15 Its huge roots reach to the left (the old oak), with acorns and oak leaves.
    for x2, y2, w in (
        (45, 24.5, 2.0),
        (48, 31.5, 1.7),
        (57, 35.5, 1.4),
        (58, 19, 1.4),
        (71, 35, 1.3),
        (73, 20, 1.2),
    ):
        s.append(log(65, 27, x2, y2, w, "#6a4428", "#2f1d10"))
    s += scatter(48, 27, 5, 4, 10, lambda x, y: f'<ellipse cx="{p(x)}" cy="{p(y)}" rx="{p(0.55)}" ry="{p(0.7)}" fill="#a06a2e" stroke="#4a2c12" stroke-width="2"/>')
    s += scatter(48, 27, 6, 5, 14, lambda x, y: leaf(x, y, "#4f8a2e", 0.8))
    s.append(f'<circle cx="{p(65)}" cy="{p(27)}" r="{p(6.6)}" fill="#4a2f1b"/>')
    s.append(f'<ellipse cx="{p(65)}" cy="{p(26.2)}" rx="{p(5.6)}" ry="{p(5.0)}" fill="#c08452"/>')
    for r in (4.4, 3.3, 2.2, 1.1):
        s.append(
            f'<ellipse cx="{p(65)}" cy="{p(26.2)}" rx="{p(r * 1.12)}" ry="{p(r)}" fill="none" stroke="#8d5a33" stroke-width="3"/>'
        )
    s.append(f'<path d="M{p(68.5)},{p(28.5)} q{p(1)},{p(2)} {p(0.3)},{p(4.5)}" stroke="#9c3d18" stroke-width="{p(0.9)}" fill="none" stroke-linecap="round"/>')
    s.append(f'<ellipse cx="{p(63)}" cy="{p(25)}" rx="{p(1.2)}" ry="{p(0.7)}" fill="#a8461f" opacity="0.85"/>')

    # 3 The puffballs: round white mushrooms on the moss at the bottom of the clearing.
    for x, y, r in ((55, 36.5, 1.3), (57.5, 38.5, 1.0), (59.5, 36.3, 1.5), (56.8, 34.2, 0.8), (53.6, 38.5, 0.7)):
        s.append(f'<circle cx="{p(x)}" cy="{p(y)}" r="{p(r)}" fill="#ece3cb" stroke="#7a6a4c" stroke-width="2"/>')

    # 7 The mushroom glade: a fairy ring of mushrooms on deep green moss at the top of the clearing.
    s.append(blob(56, 15, 5.5, 3.6, "#3f8f3a", 1, "soft"))
    for i in range(16):
        a = i / 16 * 2 * math.pi
        x, y = 56 + math.cos(a) * 4.2, 15 + math.sin(a) * 2.6
        s.append(f'<circle cx="{p(x)}" cy="{p(y)}" r="{p(0.55)}" fill="#e9dcc0" stroke="#7a5a3a" stroke-width="2"/>')

    # 8–9 The spider thicket: thorny brambles and webs with dew, in blue-green shade. Clutches of eggs on leaves.
    s += scatter(32, 15, 14, 6.5, 26, lambda x, y: blob(x, y, random.uniform(1.4, 2.4), random.uniform(1.0, 1.8), "#24493f", 0.9, "soft"))
    for x, y, r in ((24, 13.5, 2.0), (31, 17.5, 1.6), (37, 13, 1.7)):
        for k in (1, 0.66, 0.33):
            s.append(f'<circle cx="{p(x)}" cy="{p(y)}" r="{p(r * k)}" fill="none" stroke="#e8f4f2" stroke-width="1.5" opacity="0.8"/>')
        for i in range(8):
            a = i / 8 * 2 * math.pi
            s.append(
                f'<line x1="{p(x)}" y1="{p(y)}" x2="{p(x + math.cos(a) * r)}" y2="{p(y + math.sin(a) * r)}" stroke="#e8f4f2" stroke-width="1.2" opacity="0.8"/>'
            )
    for x, y in ((41, 18.5), (44, 16.5), (39.5, 15.5)):
        s.append(leaf(x, y, "#5a9e3a", 1.3))
        s += [dot(x + dx, y + dy, "#f2e6a8", 0.22) for dx, dy in ((-0.3, 0), (0, -0.2), (0.3, 0), (0, 0.2))]
    s += scatter(30, 15, 13, 6, 12, lambda x, y: dot(x, y, "#5fe0c8", 0.3))  # weak teal fungi

    # 10 The giant centipede: a big flat stone, a little lifted, with a dark gap under it.
    s.append(f'<ellipse cx="{p(12)}" cy="{p(27.6)}" rx="{p(5.4)}" ry="{p(3.6)}" fill="#141210"/>')
    s.append(f'<ellipse cx="{p(12.4)}" cy="{p(26.2)}" rx="{p(5.2)}" ry="{p(3.4)}" fill="#8c8e86" stroke="#3e3f3a" stroke-width="3"/>')
    s.append(f'<ellipse cx="{p(11.4)}" cy="{p(25.4)}" rx="{p(2.6)}" ry="{p(1.4)}" fill="#a7a99f"/>')

    # 11–13 The deep leaf litter: old brown, plum and gray leaves, beech nuts, snail shells, a feather.
    # The ball rollers have their balls of earth and old leaves here.
    s += scatter(29, 27, 11, 4.5, 90, lambda x, y: leaf(x, y, random.choice(["#8a5a3a", "#6e4a5a", "#7d7a72", "#9a6a42"]), 1.0))
    for x, y, r in ((35.5, 29.5, 1.1), (38, 27.3, 0.8), (33.5, 27.8, 0.6)):
        s.append(f'<circle cx="{p(x)}" cy="{p(y)}" r="{p(r)}" fill="#5a4030" stroke="#2a1c12" stroke-width="2"/>')
    s.append(f'<path d="M{p(24)},{p(24.5)} q{p(2)},{p(-1.2)} {p(4)},{p(-0.4)}" stroke="#d8d4c8" stroke-width="{p(0.5)}" fill="none" stroke-linecap="round"/>')
    for x, y in ((26, 29.5), (31.5, 24.8)):
        s.append(f'<circle cx="{p(x)}" cy="{p(y)}" r="{p(0.6)}" fill="#c9b58a" stroke="#6a5534" stroke-width="2"/>')

    # The frame: dark ferns and leaves at the corners and the edges.
    for cx, cy in ((0, 0), (100, 0), (0, 56.25), (100, 56.25)):
        s.append(blob(cx, cy, 13, 9, "#16301a", 0.95, "wide"))
    s.append(f'<rect width="{W}" height="{H}" fill="url(#edge)"/>')
    return s



ZONES = [
    (17, 45.5, "FOREST EDGE · sunny meadow, fallen birch"),
    (43, 44.6, "DEAD WOOD"),
    (55, 41.3, "PUFFBALLS"),
    (74, 43.6, "LEAF ROAD"),
    (88.5, 36.3, "LEAFCUTTER NEST"),
    (56, 10.3, "FAIRY RING"),
    (31, 10.3, "SPIDER THICKET · brambles, webs"),
    (12, 32.6, "FLAT STONE"),
    (29, 21.6, "DEEP LEAF LITTER"),
    (45, 32.4, "OAK ROOTS"),
    (65, 19.6, "OLD OAK STUMP · sap"),
]

main(LEVELS, sketch, ZONES)
