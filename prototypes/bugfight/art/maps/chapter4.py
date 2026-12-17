"""The layout sketch of the map of chapter 4, the pond (painted: apps/bugfight/src/ui/maps/chapter4.webp). See README.md.

The sketch has a pale moon in the mirror pool of the giant mosquito. Gemini painted it as a black hole with a glowing
moon. Two area edits in Gemini took the moon out and changed the black sticks around the pool into loose clumps of
reeds. The painted pool is only dark, still water.

Each point stands on free water next to its thing, so that the opaque circle of the level does not hide the thing.

Run: python3 chapter4.py <output folder> [--grid <painted picture.png>]
"""

import math
import random

from kit import H, W, blob, dot, frame, leaf, log, main, p, scatter

random.seed(4)

# The levels of chapter 4 in their order, with their places from MAP_PLACES (map-places.ts).
LEVELS = [
    ("Fork (workshop)", 83, 15.5, "step"),
    ("Misty Shore", 68.5, 17.5, "step"),
    ("In the Reeds", 54, 15, "step"),
    ("Don't Move! (frog)", 39.5, 17.5, "step"),
    ("Water Lilies", 26, 15.5, "step"),
    ("Emperor Dragonfly", 12, 25.5, "mini"),
    ("Workshop", 24, 38.5, "step"),
    ("Before the Storm", 41, 38.5, "step"),
    ("Thunderstorm", 56.5, 36.5, "step"),
    ("Wild Brook", 72, 38.5, "step"),
    ("Master Builder", 85, 26.5, "mini"),
    ("Workshop", 76, 23, "step"),
    ("Dance of a Day", 72, 29.5, "step"),
    ("Water Pearl", 60.5, 25, "step"),
    ("Black Water", 53, 28, "step"),
    ("Workshop", 45.5, 25, "step"),
    ("Giant Mosquito", 26.5, 27.5, "end"),
]


def pad(x, y, r, color="#4f9a3a"):
    """A lily pad with its slit."""
    a = random.uniform(0, 2 * math.pi)
    return (
        f'<circle cx="{p(x)}" cy="{p(y)}" r="{p(r)}" fill="{color}" stroke="#24521e" stroke-width="3"/>'
        f'<line x1="{p(x)}" y1="{p(y)}" x2="{p(x + math.cos(a) * r)}" y2="{p(y + math.sin(a) * r)}" stroke="#1d5a6a" stroke-width="5"/>'
    )


def cattail(x, y, h=3.5, broken=False):
    """A cattail from above at a slant: a stem and its brown head."""
    top = (x + random.uniform(-0.6, 0.6), y - h)
    if broken:
        top = (x + h * 0.8, y - h * 0.3)
    return log(x, y, top[0], top[1], 0.2, "#5e8a3a", "#2a4a1a") + log(
        top[0], top[1], top[0] + (top[0] - x) * 0.25, top[1] - 1.1, 0.55, "#6a4428", "#2a1a0e"
    )


def sketch():
    s = []
    # The water of the pond: deep turquoise, lighter in the sun.
    s.append(f'<rect width="{W}" height="{H}" fill="#2f8a8a"/>')
    s.append(blob(55, 26, 35, 16, "#3fa3a0", 0.8, "wide"))

    # The banks: grass at the top (with mist at the right), at the left edge and at the bottom.
    s.append(f'<path d="M0,0 H{W} V{p(9)} C{p(80)},{p(11)} {p(60)},{p(7)} {p(40)},{p(9.5)} C{p(25)},{p(11)} {p(8)},{p(8)} {p(5)},{p(14)} '
             f'C{p(3)},{p(25)} {p(5)},{p(38)} {p(3)},{p(46)} C{p(20)},{p(44)} {p(40)},{p(47)} {p(62)},{p(45)} L{p(70)},{p(44)} '
             f'L{p(100)},{p(43)} V{p(56.25)} H0 Z" fill="#5e9a3a"/>')
    s.append(f'<path d="M{p(5)},{p(14)} C{p(3)},{p(25)} {p(5)},{p(38)} {p(3)},{p(46)}" fill="none" stroke="#7a6a48" stroke-width="{p(0.8)}"/>')
    s.append(f'<path d="M{p(100)},{p(9)} C{p(80)},{p(11)} {p(60)},{p(7)} {p(40)},{p(9.5)} C{p(25)},{p(11)} {p(8)},{p(8)} {p(5)},{p(14)}" fill="none" stroke="#7a6a48" stroke-width="{p(0.8)}"/>')

    # 0–1 The misty shore at the top right: wet stones and roots at the waterline, webs with dew, banks of mist.
    # A raft of sticks and bark is moored there: the fork workshop.
    for x, y, r in ((66, 11.5, 1.6), (70, 12.6, 1.1), (73.5, 11.2, 1.4), (63, 12.8, 0.9), (76.5, 12.4, 0.8)):
        s.append(dot(x, y, "#8c8e86", r, "#3e3f3a"))
    for x1, x2 in ((61, 64), (74, 77)):
        s.append(log(x1, 9.5, x2, 13.5, 0.4, "#6a4a2e", "#2a1a0e"))
    s.append(f'<circle cx="{p(71.5)}" cy="{p(13.5)}" r="{p(1.1)}" fill="none" stroke="#e8f4f2" stroke-width="1.5" opacity="0.8"/>')
    for k in range(7):
        s.append(f'<rect x="{p(86 + k * 0.9)}" y="{p(17)}" width="{p(0.8)}" height="{p(5)}" rx="{p(0.3)}" fill="#8a6a42" stroke="#3a2a14" stroke-width="2"/>')
    s.append(f'<rect x="{p(86.5)}" y="{p(18.2)}" width="{p(5.4)}" height="{p(2.6)}" fill="#b89a6a" opacity="0.9"/>')
    s += [blob(x, y, 9, 2.5, "#f0f4f2", 0.55, "wide") for x, y in ((70, 13), (86, 12), (78, 19))]

    # 2 In the reeds: a channel through reeds and cattails at the top in the middle.
    for k in range(22):
        x = random.uniform(48, 61)
        y = random.uniform(9.5, 13)
        s.append(cattail(x, y, random.uniform(2.5, 4)) if k % 3 == 0 else log(x, y, x + random.uniform(-0.8, 0.8), y - random.uniform(2, 4), 0.15, "#6a9a3a", "#2a4a1a"))

    # 3 Don't move!: a big frog sits on a large lily pad near the top shore.
    s.append(pad(44.5, 13.5, 3.2))
    s.append(f'<ellipse cx="{p(44.5)}" cy="{p(13)}" rx="{p(1.8)}" ry="{p(2.2)}" fill="#6a9a2a" stroke="#2a4a10" stroke-width="3"/>')
    s += [dot(44.5 + dx, 11.4, "#e8c040", 0.4, "#2a2a10") for dx in (-0.8, 0.8)]

    # 4–6 The water lilies at the top left: large pads, white and pale violet flowers. 5 The Emperor Dragonfly at the
    # left edge: a tall reed stem with the empty skin of its larva on it.
    for _ in range(16):
        x, y = random.uniform(13, 35), random.uniform(11, 21)
        s.append(pad(x, y, random.uniform(1.2, 2.2)))
    for x, y, c in ((18, 13, "#ffffff"), (23, 18.5, "#d8c8f0"), (31, 13.5, "#ffffff"), (34, 19.5, "#ffffff"), (16, 19, "#d8c8f0")):
        s.append(dot(x, y, c, 0.8, "#8a8090"))
        s.append(dot(x, y, "#c8a860", 0.25))
    s.append(log(6, 33, 6.8, 17.5, 0.3, "#6a9a3a", "#2a4a1a"))
    s.append(f'<ellipse cx="{p(6.7)}" cy="{p(20.5)}" rx="{p(0.6)}" ry="{p(1.3)}" fill="#a8946a" stroke="#4a3a1a" stroke-width="2"/>')
    s += [pad(x, y, r) for x, y, r in ((7.5, 34, 1.6), (17.5, 33.5, 1.4), (20, 40, 1.8), (29.5, 40.5, 1.3))]

    # 7–8 The storm: a stand of tall cattails in choppy steel-blue water, some broken, foam and torn leaves.
    s.append(blob(48, 40.5, 8.5, 4.5, "#3a6a86", 0.9, "soft"))
    for k in range(5):
        s.append(f'<path d="M{p(41.5)},{p(37.5 + k * 1.5)} q{p(3)},{p(-1)} {p(6)},0 t{p(6)},0 t{p(3)},0" fill="none" stroke="#dfeef4" stroke-width="2" opacity="0.6"/>')
    for k in range(9):
        s.append(cattail(44.5 + random.uniform(0, 6.5), 44 - random.uniform(0, 3.5), 4, broken=k % 4 == 0))
    s += scatter(48, 41, 6, 3, 6, lambda x, y: leaf(x, y, "#7a8a3a", 0.6))

    # 9–11 The wild brook comes in from the right edge at the bottom: amber gravel, round stones with foam. On the gravel
    # at the brook: the case of the Master Builder, a tube of small stones, shells and sticks.
    s.append(f'<path d="M{p(100)},{p(31)} C{p(92)},{p(33)} {p(86)},{p(37)} {p(78)},{p(38.5)} C{p(74)},{p(39)} {p(70)},{p(41)} {p(66)},{p(42)}" '
             f'fill="none" stroke="#c8944a" stroke-width="{p(5)}" stroke-linecap="round"/>')
    s.append(f'<path d="M{p(100)},{p(31)} C{p(92)},{p(33)} {p(86)},{p(37)} {p(78)},{p(38.5)} C{p(74)},{p(39)} {p(70)},{p(41)} {p(66)},{p(42)}" '
             f'fill="none" stroke="#5ab0b8" stroke-width="{p(2.4)}" stroke-linecap="round" opacity="0.85"/>')
    for x, y, r in ((95, 32, 1.2), (90, 35.5, 0.9), (82, 37.4, 1.1), (76, 40.5, 0.8), (92, 31, 0.7)):
        s.append(dot(x, y, "#9a9a90", r, "#3e3f3a"))
        s.append(f'<circle cx="{p(x)}" cy="{p(y)}" r="{p(r + 0.4)}" fill="none" stroke="#ffffff" stroke-width="2" opacity="0.7"/>')
    s.append(log(86.5, 32.8, 91.5, 31.5, 1.4, "#9a8462", "#3a2a14"))
    s += [dot(86.5 + k * 0.8, 32.8 - k * 0.2, random.choice(["#c8c0b0", "#7a6a52", "#e8e0d0"]), 0.35) for k in range(7)]

    # 12–13 Lotus leaves at dusk in the middle at the right: big round leaves above the water, seed pods, black reeds.
    # A big water pearl shines on one leaf.
    for x, y, r in ((61.5, 30, 2.6), (66.5, 32.5, 2.0), (70.5, 30.5, 1.6), (64.5, 35.5, 1.3)):
        s.append(f'<circle cx="{p(x)}" cy="{p(y)}" r="{p(r)}" fill="#3e8a4a" stroke="#1e4a24" stroke-width="3"/>')
        s.append(f'<circle cx="{p(x)}" cy="{p(y)}" r="{p(r * 0.55)}" fill="none" stroke="#5aa860" stroke-width="2"/>')
    s.append(dot(61.5, 29.6, "#bfe6f0", 0.9, "#5a8a9a"))
    s.append(dot(61.2, 29.2, "#ffffff", 0.3))
    s.append(dot(69, 33.6, "#7a8a5a", 0.7, "#2a3a1a"))
    s += [log(x, 34, x + 0.4, 30.5, 0.15, "#1a1a14", "#000") for x in (72.5, 73.2, 73.8)]

    # 14–16 The landmark: an old dead tree on a small island of roots, with bare gray branches over the water. To its
    # right, carpets of duckweed and pale mushrooms on a sunken branch (the black water). To its left, the water is
    # very still and black and mirrors a huge pale moon; black reeds stand around it (the arena of the giant mosquito).
    s.append(blob(53.5, 32, 4.5, 2.5, "#6aa83a", 0.95, "soft"))
    s += scatter(53.5, 32, 4, 2.2, 60, lambda x, y: dot(x, y, "#8ac84a", 0.22))
    s.append(log(49.5, 33.5, 57, 31, 0.7, "#5a5048", "#1a1410"))
    s += [dot(51 + k * 1.5, 32.6 - k * 0.5, "#dfe8d8", 0.35, "#6a7a6a") for k in range(4)]
    s.append(f'<ellipse cx="{p(42)}" cy="{p(31)}" rx="{p(4)}" ry="{p(2.6)}" fill="#5a4a32" stroke="#2a1e10" stroke-width="3"/>')
    for x2, y2, w in ((36, 22.5, 0.9), (48, 21.5, 0.8), (51, 28, 0.6), (38, 34, 0.6), (44, 19.5, 0.7)):
        s.append(log(42, 30.5, x2, y2, w, "#8a8a84", "#3a3a36"))
    s.append(log(42, 30.5, 42, 27.5, 1.4, "#7a7a74", "#3a3a36"))
    s.append(f'<ellipse cx="{p(27.5)}" cy="{p(27)}" rx="{p(11)}" ry="{p(7.2)}" fill="#0c2430" opacity="0.95" filter="url(#soft)"/>')
    # The huge pale moon in the mirror, left of the circle of the boss, so that it shows beside it.
    s.append(dot(21, 27.5, "#dfe6ea", 3.0, "#8a9aa4"))
    s += [dot(21 + dx, 27.5 + dy, "#c4ccd2", r) for dx, dy, r in ((-1, -0.8, 0.6), (0.9, 0.6, 0.45), (-0.3, 1.2, 0.35))]
    s.append(blob(21, 27.5, 4.5, 4.5, "#e8f0f4", 0.35, "soft"))
    for k in range(22):
        a = math.pi * (0.62 + 0.8 * k / 21) if k < 11 else math.pi * (1.58 + 0.8 * (k - 11) / 10)
        x, y = 27.5 + math.cos(a) * 11.5, 27 + math.sin(a) * 7.8
        s.append(log(x, y, x + random.uniform(-0.5, 0.5), y - 2.5, 0.2, "#1e2a1a", "#000"))

    s += frame()
    return s


ZONES = [
    (77, 7.4, "MISTY SHORE · stones, roots, mist"),
    (94.5, 16.4, "RAFT"),
    (54.5, 7.4, "REEDS"),
    (44.5, 9.0, "FROG ON A PAD"),
    (23.5, 9.0, "WATER LILIES"),
    (10, 15.6, "DRAGONFLY REED"),
    (48.5, 46.6, "CATTAILS IN THE STORM"),
    (84, 43.5, "WILD BROOK · gravel"),
    (89, 30.0, "CADDIS CASE"),
    (78, 33.6, "LOTUS LEAVES · water pearl"),
    (60, 34.4, "DUCKWEED"),
    (42.5, 35.3, "DEAD TREE"),
    (19, 40.6, "BLACK MIRROR WATER · pale moon"),
]

main(LEVELS, sketch, ZONES)
