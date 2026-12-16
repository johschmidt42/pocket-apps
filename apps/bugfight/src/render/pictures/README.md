# Painted pictures of the scenes

Pictures that a scene shows as a texture (see the decision "A painted picture as a texture in the scene of bugfight").

| File              | What it shows                            | Source                                                  |
| ----------------- | ---------------------------------------- | ------------------------------------------------------- |
| `queen-hill.webp` | The hill of the queen of the ants, above | Painted by the user, 2026-12-15 (a JPEG of 2048 pixels) |

How `queen-hill.webp` was made from the JPEG of the user:

1. Crop a square of 1530 pixels around the hill (its middle at x 1357, y 790 of the JPEG). Scale it to 1024 × 1024.
2. Make the white background transparent: the alpha is a smooth step of `255 − min(r, g, b)` from 10 to 75. Take the white out of the colors at the soft edge. Blur the alpha a little, and fade it out at the edge of a circle (from 0.86 to 0.99 of the half width).
3. Encode it: `cwebp -q 80 -alpha_q 80 -m 6` (about 145 KB).

The code reads these numbers of the picture (`HILL_PICTURE` and `ENTRANCE_WAY` in `../hall-painter.ts`): the radius of the hill is about 450 pixels, and the dark middle of its tunnel is at x 655, y 640. A new picture needs new numbers there.
