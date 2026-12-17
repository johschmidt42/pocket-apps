"""The layout sketch of the map of chapter 5, the vaulted cellar (painted: apps/bugfight/src/ui/maps/chapter5.webp).
See README.md.

The first run of Gemini gave a flat plan with hard black outlines, long walls across the hall and fake letters. The
second run had a style sentence at the top of the prompt, "no long walls" and "worn carved signs" (see "Check the
results" in README.md). Of its two pictures, one had the word "DECORATIVE" on a stone; the other one is the map. The
end boss stands on the edge of the well: the user wanted it near the well, and the bar at the bottom stops it lower.

The cellar is one large hall, seen from above, with no roof and no vault over it. Each room of the levels is an area of
the floor with its own floor, its own things and the color of its own lamp. Pillars and short pieces of brick wall
divide the rooms; there are no closed walls (a plan of rooms made Gemini paint a dungeon plan for chapter 1). The way
goes down: from the daylight at the stairs at the top left to the old well at the bottom right.

Each point stands on free floor next to its thing, so that the opaque circle of the level does not hide the thing.

Run: python3 chapter5.py <output folder> [--grid <painted picture.png>]
"""

import math
import random

from kit import H, W, blob, dot, log, main, p, poly, scatter

random.seed(5)

# The levels of chapter 5 in their order, with their places from MAP_PLACES (map-places.ts).
LEVELS = [
    ("Fork (workshop)", 16, 15.5, "step"),
    ("Down the Stairs", 31, 17.5, "step"),
    ("The Pantry", 46, 15, "step"),
    ("The Mousetraps", 61, 17.5, "step"),
    ("The Wine Cellar", 74.5, 15.5, "step"),
    ("The Deathwatch", 86, 23, "mini"),
    ("Workshop", 75, 23.5, "step"),
    ("The Coal Cellar", 62, 24.5, "step"),
    ("The Coal Chute", 49, 25.5, "step"),
    ("The Boiler", 31, 24.5, "step"),
    ("The Cockroach King", 14, 28, "mini"),
    ("Workshop", 22.5, 36.5, "step"),
    ("The Old Drain", 31.5, 34.5, "step"),
    ("Candlelight", 40.5, 37, "step"),
    ("The Old Vault", 49.5, 34.5, "step"),
    ("Workshop", 57.5, 37, "step"),
    ("The Iron Woodlouse", 78, 35.4, "end"),
]


def rect(x, y, w, h, color, edge="#2a2420", rx=0.3, width=3, rot=0):
    turn = f' transform="rotate({rot} {p(x + w / 2)} {p(y + h / 2)})"' if rot else ""
    return (
        f'<rect x="{p(x)}" y="{p(y)}" width="{p(w)}" height="{p(h)}" rx="{p(rx)}" fill="{color}" '
        f'stroke="{edge}" stroke-width="{width}"{turn}/>'
    )


def barrel_lying(x, y, w=5.5, h=3.4):
    """A wine barrel that lies on its side, from above: staves and two iron hoops."""
    s = [rect(x, y, w, h, "#8a5a32", "#3a2210", rx=1.4)]
    s += [log(x + w * f, y + 0.2, x + w * f, y + h - 0.2, 0.18, "#3a3a3a", "#1a1a1a") for f in (0.22, 0.78)]
    s.append(dot(x + w / 2, y + h / 2, "#2a1a10", 0.25))
    return "".join(s)


def barrel_upright(x, y, r, old=False):
    """A barrel that stands upright, from above: its round head with the staves around it."""
    s = [dot(x, y, "#5a3a22" if old else "#8a5a32", r, "#2a1a0e")]
    s.append(f'<circle cx="{p(x)}" cy="{p(y)}" r="{p(r * 0.82)}" fill="none" stroke="#3a3a3a" stroke-width="5"/>')
    s.append(dot(x, y, "#6a4a2e" if old else "#a8784a", r * 0.72))
    if old:
        s += scatter(x, y, r * 0.6, r * 0.6, 14, lambda a, b: dot(a, b, "#1a100a", 0.14))
        s.append(log(x - r * 0.5, y + r * 0.1, x + r * 0.3, y - r * 0.4, 0.12, "#1a100a", "#1a100a"))
    return "".join(s)


def coal_heap(x, y, rx, ry):
    s = [blob(x, y, rx, ry, "#1c1a1a", 0.95, "soft")]
    s += scatter(x, y, rx * 0.8, ry * 0.8, 18, lambda a, b: poly(
        [(a + math.cos(t) * 0.6, b + math.sin(t) * 0.5) for t in (0, 1.9, 3.3, 4.8)], "#2a2828", "#0a0a0a", 2))
    s += scatter(x, y, rx * 0.7, ry * 0.7, 10, lambda a, b: dot(a, b, "#c8d0d8", 0.12))
    return s


def candle(x, y):
    return dot(x, y, "#efe6cc", 0.45, "#8a8068") + dot(x, y - 0.1, "#ffcf6a", 0.18)


def sketch():
    s = []
    # The floor of the hall: cool blue-gray stone slabs.
    s.append(f'<rect width="{W}" height="{H}" fill="#8e97a2"/>')
    for row in range(14):
        y = row * 4.2
        x = random.uniform(-3, 0)
        while x < 100:
            w = random.uniform(4.5, 8)
            s.append(rect(x + 0.15, y + 0.15, w - 0.3, 3.9, random.choice(["#8a94a0", "#96a0aa", "#848e9a"]), "#5e6670", 0.2, 2))
            x += w

    # The pantry at the top in the middle: cream and clay tiles laid at 45 degrees.
    s.append('<defs><pattern id="tiles" width="48" height="48" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">'
             '<rect width="48" height="48" fill="#c98e5e"/><rect width="24" height="24" fill="#eadcc0"/>'
             '<rect x="24" y="24" width="24" height="24" fill="#eadcc0"/></pattern>'
             '<pattern id="cobbles" width="40" height="22" patternUnits="userSpaceOnUse">'
             '<rect width="40" height="22" fill="#6e6a66"/>'
             '<path d="M0,20 Q20,4 40,20" fill="none" stroke="#4a4642" stroke-width="3"/>'
             '<path d="M0,11 Q20,-5 40,11" fill="none" stroke="#4a4642" stroke-width="3"/></pattern>'
             '<pattern id="plates" width="96" height="64" patternUnits="userSpaceOnUse">'
             '<rect width="96" height="64" fill="#717c88" stroke="#4a525c" stroke-width="4"/>'
             '<circle cx="8" cy="8" r="3" fill="#a0aab4"/><circle cx="88" cy="8" r="3" fill="#a0aab4"/>'
             '<circle cx="8" cy="56" r="3" fill="#a0aab4"/><circle cx="88" cy="56" r="3" fill="#a0aab4"/></pattern></defs>')
    s.append(f'<rect x="{p(37)}" y="{p(3)}" width="{p(31)}" height="{p(18.5)}" rx="{p(2)}" fill="url(#tiles)"/>')
    # The wine cellar at the top right: cobbles in bows.
    s.append(f'<rect x="{p(68)}" y="{p(3)}" width="{p(29)}" height="{p(18)}" rx="{p(2)}" fill="url(#cobbles)"/>')
    s.append(f'<rect x="{p(80)}" y="{p(18)}" width="{p(17)}" height="{p(13)}" rx="{p(2)}" fill="url(#cobbles)"/>')
    # The coal cellar in the middle: trodden black dust with a rut.
    s.append(blob(55, 26, 14, 5.2, "#3e3a38", 0.95, "soft"))
    s.append(f'<path d="M{p(43)},{p(27.5)} C{p(50)},{p(29)} {p(58)},{p(22)} {p(69)},{p(25)}" fill="none" stroke="#2a2624" stroke-width="{p(0.7)}"/>')
    # The boiler room at the left in the middle: steel plates with rivets.
    s.append(f'<rect x="{p(3)}" y="{p(19.5)}" width="{p(37)}" height="{p(13)}" rx="{p(2)}" fill="url(#plates)"/>')
    # The old vault at the bottom in the middle: large old flagstones with carved signs.
    for k, (x, y, w, h) in enumerate(((36, 39.5, 7, 4.5), (43.5, 39.5, 6.5, 4.5), (50.5, 42, 7, 4.5), (36, 44.5, 6, 5),
                                      (42.5, 44.5, 7.5, 5), (50.5, 47, 7, 4), (58, 41.5, 5.5, 5.5), (58, 47.5, 5.5, 4))):
        s.append(rect(x, y, w, h, "#9aa0b4", "#4a5064", 0.3, 3))
        s += [log(x + 1, y + h * f, x + w - 1.5 - random.uniform(0, 2), y + h * f, 0.12, "#5a6074", "#5a6074") for f in (0.35, 0.6)]
    s.append(f'<circle cx="{p(46.5)}" cy="{p(47)}" r="{p(1.1)}" fill="none" stroke="#5a6074" stroke-width="4"/>')

    # The walls of the cellar: old red-brown bricks along all edges, darker in the corners.
    for x, y, w, h in ((0, 0, 100, 3), (0, 0, 3, 56.25), (97, 0, 3, 56.25), (0, 52.5, 100, 3.75)):
        s.append(f'<rect x="{p(x)}" y="{p(y)}" width="{p(w)}" height="{p(h)}" fill="#6a4434"/>')
    s += [blob(x, y, 12, 8, "#1e1612", 0.9, "wide") for x, y in ((0, 0), (100, 0), (0, 56.25), (100, 56.25))]
    # Short pieces of brick wall and square pillars between the rooms (no closed walls).
    for x, y, w, h in ((34.5, 3, 2, 6), (66.5, 3, 2, 5), (3, 33.5, 5, 1.8), (95, 31, 2, 4)):
        s.append(rect(x, y, w, h, "#7a4e3a", "#3a2218"))
    for x, y in ((36.5, 21.5), (67.5, 21.5), (37.5, 31.5), (60.5, 31), (19, 33.5)):
        s.append(rect(x - 1.2, y - 1.2, 2.4, 2.4, "#a8aab0", "#4a4c52", 0.2))
        s.append(rect(x - 0.8, y - 0.8, 1.6, 1.6, "#bcbec4", "#6a6c72", 0.1, 2))

    # 0–1 The stairs at the top left: worn gray stone steps come down from an open door in the top wall. Daylight falls
    # in through the door. A doormat at the foot of the steps, a broom, clay pots, boots, dead leaves and moss.
    for k in range(6):
        s.append(rect(19, 0 + k * 2.1, 14, 2.1, "#b4b8bc" if k % 2 else "#a6aaae", "#5a5e62", 0.2))
    s.append(rect(22, -0.5, 8, 1.6, "#6a4a2e", "#2a1a0e"))
    s.append(blob(26, 6, 11, 8, "#fff6dc", 0.45, "wide"))
    s.append(rect(22.5, 13.5, 6, 2.6, "#9a7a4a", "#4a3418", 0.4))
    s += [log(23, 13.8 + k * 0.5, 28, 13.8 + k * 0.5, 0.05, "#7a5a32", "#7a5a32") for k in range(5)]
    s.append(log(11.5, 5, 16.5, 10, 0.25, "#8a6a42", "#3a2a14"))
    s.append(poly([(16, 9.4), (18.2, 11.6), (17.4, 12.6), (15, 10.4)], "#c8a860", "#5a4a20", 2))
    s += [dot(x, y, "#b4643a", r, "#5a2a14") for x, y, r in ((8, 8.5, 1.3), (10.5, 7, 0.9), (7.5, 11.3, 0.8))]
    s += [rect(x, 7.5, 1.1, 2.6, "#3a3a30", "#1a1a14", 0.5) for x in (36.5, 38)]
    s += scatter(26, 15, 9, 3, 9, lambda x, y: dot(x, y, "#9a6a32", 0.35))
    s += scatter(18, 4, 3, 2, 6, lambda x, y: dot(x, y, "#4a7a3a", 0.5))

    # 2–3 The pantry: jute sacks, spilled flour with the prints of mice, a wedge of cheese, jars, onions and grain.
    # The mousetraps: wooden traps with cheese on the tiles near the wine cellar.
    s += [dot(x, y, "#b89a6a", r, "#5a4a2a") for x, y, r in ((40.5, 6.5, 1.9), (44.2, 5.6, 1.6))]
    s.append(blob(52.5, 9.5, 3.2, 1.8, "#fbf8f0", 0.95, "soft"))
    s += [dot(50.5 + k * 0.9, 9 + (k % 2) * 0.6, "#8a7a6a", 0.1) for k in range(6)]
    s.append(poly([(55.5, 5), (58.5, 5.6), (55.8, 7.4)], "#f0d890", "#8a7030", 2))
    s += [dot(x, 5.5, "#c8d8d0", 0.9, "#5a6a64") for x in (61, 63, 65)]
    s += [dot(x, y, "#c89a5a", 0.6, "#6a4a1a") for x, y in ((39.5, 18.5), (40.8, 19.6), (41.5, 18))]
    s += scatter(48, 20.3, 3, 0.8, 12, lambda x, y: dot(x, y, "#d8c088", 0.15))
    for x, y in ((56.5, 11), (64, 10.5), (66, 19)):
        s.append(rect(x, y, 2.6, 1.4, "#c8a068", "#5a3a18", 0.2))
        s.append(log(x + 0.3, y + 0.7, x + 2.3, y + 0.7, 0.08, "#c0c4c8", "#c0c4c8"))
        s.append(dot(x + 1.9, y + 0.4, "#f0d890", 0.3))
    s.append(blob(51, 12, 7, 5, "#ffd890", 0.3, "wide"))

    # 4–5 The wine cellar: a row of barrels on their side along the top wall, a rack with bottles at the right wall,
    # dark red stains. 5 The Deathwatch: a big, very old upright barrel with worm holes at the right wall.
    for x in (69, 75.5, 82, 88.5):
        s.append(barrel_lying(x, 3.6))
    s.append(rect(93, 9, 3.8, 10, "#4a3020", "#1a1008", 0.2))
    s += [dot(93.8 + (k % 3) * 1.1, 10 + (k // 3) * 1.1, "#24402a", 0.4) for k in range(24)]
    s += [blob(x, y, r, r * 0.7, "#6a1424", 0.8, "soft") for x, y, r in ((79.5, 13.5, 1.1), (70, 19, 0.8), (90, 15, 0.7))]
    s.append(barrel_upright(93.5, 27.5, 3.6, old=True))
    s.append(blob(82, 11, 7, 5, "#ffa850", 0.3, "wide"))

    # 7–8 The coal cellar: black heaps with shiny faces, a shovel, a wheelbarrow. The coal chute: a slide of sheet
    # metal with big lumps at its foot.
    s += coal_heap(54.5, 21.6, 2.4, 1.5)
    s += coal_heap(45, 30, 2, 1.2)
    s.append(rect(53, 28.3, 4.2, 2.2, "#7a6a5a", "#2a2018", 0.6))
    s.append(dot(52.6, 29.4, "#2a2a2a", 0.6))
    s.append(log(58.5, 30, 62.5, 28.5, 0.15, "#8a6a42", "#3a2a14"))
    s.append(poly([(62.3, 28.1), (63.6, 27.9), (63.4, 29.1)], "#5a5e64", "#2a2c30", 2))
    s.append(log(39.8, 20.6, 43.8, 25, 1.1, "#9aa2aa", "#3a4048"))
    s += [poly([(x + math.cos(t) * 0.9, y + math.sin(t) * 0.8) for t in (0, 1.7, 3.2, 4.6)], "#1e1c1c", "#000", 2)
          for x, y in ((42.5, 27.6), (44.2, 28.4))]
    s.append(blob(55, 26, 6, 4, "#f4f8ff", 0.25, "wide"))

    # 9–10 The boiler room: a big round iron boiler with a glowing fire door at the left wall. Pipes of iron and copper
    # with valves and gauges run from it to the right. Gratings with red fire under them. Steam.
    s.append(dot(6, 19.5, "#4a4c52", 4.6, "#1a1a1e"))
    s.append(dot(6, 19.5, "#5e6068", 3.6))
    s.append(rect(5, 22.6, 2.4, 1.4, "#ff6a2a", "#5a1a0a", 0.2))
    s.append(blob(6.5, 24, 6, 4.5, "#ff5a2a", 0.35, "wide"))
    s.append(log(10.5, 20.6, 39, 20.6, 0.35, "#b86a3a", "#4a2410"))
    s.append(log(10, 18.2, 20, 18.2, 0.3, "#5a5e64", "#2a2c30"))
    s += [dot(x, 20.6, "#c84030", 0.45, "#4a1a10") for x in (18, 27.5, 36)]
    s.append(dot(22, 19.4, "#e8eaec", 0.55, "#3a3c40"))
    for x, y in ((21, 26), (36.5, 27.3)):
        s.append(rect(x, y, 3.4, 2.2, "#2a2424", "#1a1414", 0.2))
        s.append(blob(x + 1.7, y + 1.1, 1.6, 1, "#ff5a1a", 0.8, "soft"))
        s += [log(x + 0.5 + k * 0.6, y + 0.2, x + 0.5 + k * 0.6, y + 2, 0.08, "#4a4444", "#4a4444") for k in range(5)]
    s += [blob(x, y, 2.5, 1.5, "#f0f2f4", 0.4, "soft") for x, y in ((9, 15.5), (24.5, 22.5))]

    # 11–12 The old drain at the bottom left: a channel with green water between ledges of brick, gutters with pipes,
    # a round iron lid in the floor, moss.
    s.append(rect(3, 40, 34, 4.6, "#7a4e3a", "#3a2218", 0.4))
    s.append(rect(3, 41, 34, 2.6, "#3e7a5e", "#24483a", 0.6))
    s.append(blob(20, 42, 16, 3, "#a8f0c0", 0.25, "wide"))
    s += [log(x, 44.6, x, 50, 0.5, "#5a5e64", "#2a2c30") for x in (11, 27)]
    s.append(log(37, 42.3, 41, 46, 0.6, "#5a5e64", "#2a2c30"))
    s.append(dot(11.5, 36.5, "#4a4c52", 1.6, "#1a1a1e"))
    s += [log(10.4 + k * 0.55, 35.4, 10.4 + k * 0.55, 37.6, 0.06, "#1a1a1e", "#1a1a1e") for k in range(5)]
    s += scatter(20, 39.6, 16, 0.5, 14, lambda x, y: dot(x, y, "#4a8a3a", 0.4))

    # 13–14 The old vault: the flagstones (drawn above), candles on the floor, an old chest, bones.
    s += [candle(x, y) for x, y in ((39.5, 41.8), (41.3, 41), (42.6, 42.4), (40.6, 43.4))]
    s.append(blob(41, 42.2, 4, 3, "#fff0a8", 0.35, "wide"))
    s.append(rect(51, 39.6, 4.4, 2.6, "#6a4428", "#2a1a0e", 0.3))
    s.append(log(51, 40.9, 55.4, 40.9, 0.15, "#5a5e64", "#5a5e64"))
    s += [log(x, y, x + 1.6, y + 0.4, 0.2, "#e8e4d8", "#8a8478") for x, y in ((44.5, 50), (47, 49.4))]

    # 15–16 The landmark at the bottom right: the old well under the house. A huge round stone cover with iron bands, in
    # rings of wedge stones. Four chains run from the cover to iron rings in the floor. A cold blue glow at the edge of
    # the cover. Braziers with orange fire stand next to it.
    for r, c in ((10.5, "#7e8498"), (8.6, "#8c92a6")):
        s.append(dot(85, 41, c, r, "#4a5064"))
        for k in range(28):
            a = 2 * math.pi * k / 28
            s.append(log(85 + math.cos(a) * (r - 1.8), 41 + math.sin(a) * (r - 1.8), 85 + math.cos(a) * r, 41 + math.sin(a) * r, 0.06, "#4a5064", "#4a5064"))
    s.append(blob(85, 41, 8, 8, "#8ad8ff", 0.5, "soft"))
    s.append(dot(85, 41, "#9aa0ae", 6.4, "#3a3e4a"))
    s += [log(85 + dx, 34.6, 85 + dx, 47.4, 0.35, "#3e4048", "#1e2024") for dx in (-2.5, 2.5)]
    s += [log(78.6, 41 + dy, 91.4, 41 + dy, 0.35, "#3e4048", "#1e2024") for dy in (-2.5, 2.5)]
    for a in (0.8, 2.35, 3.9, 5.5):
        x1, y1 = 85 + math.cos(a) * 6, 41 + math.sin(a) * 6
        x2, y2 = 85 + math.cos(a) * 10, 41 + math.sin(a) * 10
        # A solid dark line: a row of small rings could look like the dashed path of the game.
        s.append(log(x1, y1, x2, y2, 0.25, "#3a3c40", "#1a1a1e"))
        s.append(dot(x2, y2, "none", 0.5, "#2a2c30"))
    s += [dot(x, y, "#3a3a3e", 1.1, "#1a1a1e") + dot(x, y, "#ff8a2a", 0.7) for x, y in ((73, 47), (96, 48.5))]
    s += [blob(x, y, 4, 3, "#ffa040", 0.4, "wide") for x, y in ((73, 47), (95, 48))]

    s.append(f'<rect width="{W}" height="{H}" fill="url(#edge)"/>')
    return s


ZONES = [
    (12.5, 3.6, "DOOR · DAYLIGHT"),
    (26, 11.5, "STAIRS"),
    (41.5, 12.2, "SACKS"),
    (52.5, 7.6, "PANTRY · TILES · FLOUR"),
    (62, 13.2, "MOUSETRAPS"),
    (78.5, 9.6, "WINE BARRELS · COBBLES"),
    (94.5, 21.3, "OLD BARREL"),
    (94.8, 7.5, "BOTTLES"),
    (53, 18.4, "COAL"),
    (40, 19.2, "CHUTE"),
    (8, 26.5, "BOILER"),
    (29, 31.2, "STEEL PLATES · PIPES · FIRE"),
    (20, 46.8, "OLD DRAIN · GREEN WATER"),
    (41, 46.0, "CANDLES"),
    (51.5, 45.0, "OLD VAULT · CHEST"),
    (85, 53.6, "THE OLD WELL · stone cover, chains"),
]

main(LEVELS, sketch, ZONES)
