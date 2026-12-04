# Wood textures

The boards of the menus and displays (`../wood-style.ts`) use these two photo textures. Both are from Poly Haven and have the license CC0: free to use, also in a product, with no credit needed.

| File         | Source                                                       | Author          | Change                   |
| ------------ | ------------------------------------------------------------ | --------------- | ------------------------ |
| `board.webp` | [Wood Table](https://polyhaven.com/a/wood_table) (diffuse)   | Dimitrios Savva | 1024 to 512 px, WebP q78 |
| `plank.webp` | [Wood Planks](https://polyhaven.com/a/wood_planks) (diffuse) | Amal Kumar      | 1024 to 512 px, WebP q78 |

To make a file again: download the diffuse map in 1K as JPG, then `cwebp -q 78 -resize 512 512 <file>.jpg -o <name>.webp`.
