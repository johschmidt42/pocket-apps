# Bugfight: speed in Chrome and Safari (dos and don'ts)

- **Status:** research and a list of rules. Written on 2026-12-18, at app version 86.4, with three.js 0.187.
- **Goal:** Bugfight runs at 60 frames per second on the iPad of the user. This iPad has the Apple A16 chip and a screen of 2360 × 1640 device pixels (1180 × 820 CSS pixels at pixel ratio 2). The field is 16:9, thus the canvas is 2360 × 1326 device pixels. At 60 frames per second, one frame has 16.7 ms.
- **Today:** the iPad does not reach 60 frames per second in all levels. We have no exact numbers from the iPad yet.
- **Use:** read this document before you change `src/render/`, and before you add a new figure, a new effect or a new screen.

Chrome and Safari both send WebGL to the GPU through ANGLE, which uses Metal on Apple devices. Thus most rules here apply to both browsers. The large difference is in the HTML layer above the canvas: WebKit paints some CSS and SVG effects very slowly (see the don'ts).

## Where the time goes

Measured on 2026-12-17 in Chromium, on the M3 Pro of the user, at the screen size of the iPad. A "normal level" is a level of the campaign that is not a boss fight.

| Value in a normal level | Measured                          |
| ----------------------- | --------------------------------- |
| Draw calls per frame    | 1,750 to 2,100                    |
| Triangles per frame     | about 1 million                   |
| JavaScript per frame    | 5.5 to 6.6 ms                     |
| Game logic (`src/sim/`) | about 0.15 ms                     |
| `render` of three.js    | about 75 % of the JavaScript time |

- We did not measure the time of the GPU, and we did not split the rest of the JavaScript time.
- A boss fight has 470 to 990 draw calls, because it has fewer enemies.
- In one measured frame with about 1,640 draw calls, about 1,560 were figures: about 860 parts and about 700 outlines. Each outline is a second, larger copy of a part (see "Look of the figures" in `DESIGN.md`). The other draw calls are the background, the effects and the shots.
- A draw call is one order to the GPU: "draw this list of triangles with this material". Each order has a fixed cost on the CPU, in three.js and in the browser. The number of triangles in it costs much less. Thus fewer draw calls with more triangles in each are faster.
- On the iPad, `?pixels=0.5` made the game faster (we have no number). Thus the GPU is also a part of the limit there: it must fill many pixels.

## How to measure

- Find out first if the CPU or the GPU is the limit. The fix is different for each.
- `?fps` shows the frames per second at the top right of the field. This also works on the iPad.
- `?pixels=0.5` sets half the pixels in each direction, thus a quarter of all pixels. It also turns off the auto resolution (`resolution.ts`). If the game gets faster, the GPU (the pixels) is a part of the limit.
- The game has no display of the draw calls. To count them, add a temporary line in `src/render/stage.ts` after `composer.render()`, for example a log of `renderer.info.render.calls` and `renderer.info.render.triangles`. Remove it before the commit. Note: the composer draws more than one pass, so set `renderer.info.autoReset = false` and call `renderer.info.reset()` once per frame.
- A second test for the CPU: give all objects one simple material (a temporary line `scene.overrideMaterial = new MeshBasicMaterial()` in `stage.ts`). If the frame time does not change, the CPU is the limit.
- On the Mac, Playwright WebKit shows the paint costs of Safari. Use a viewport of 1180 × 820 CSS pixels at pixel ratio 2, as on the iPad.
- Measure each change on the iPad. A Mac is much faster, and it can hide a problem.

## Dos

"OK" means that Bugfight follows the rule. "Open" means that there is work to do.

| Do                                                                                                                                   | Why                                                                                                                                                    | Bugfight on 2026-12-18                                                                                                                                                                                                  |
| ------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Keep the draw calls low. Use `InstancedMesh` for many copies of one shape. Use `BatchedMesh` for different shapes with one material. | Each draw call costs CPU time. Guides give about 100 draw calls per frame on mobile devices as a target. This is a rough rule, not a goal of Bugfight. | Open for the figures (1,750 to 2,100 draw calls). The particles, the gas, the leaves, the dust and the worker ants in the background of the ant nest already use `InstancedMesh`.                                       |
| Limit the pixel ratio: `setPixelRatio(Math.min(devicePixelRatio, 2))`.                                                               | Phones and tablets can have a pixel ratio of up to 5.                                                                                                  | OK. Also, `resolution.ts` lowers the resolution when frames are slow (86.2).                                                                                                                                            |
| Use few lights. To turn a light off, set `visible = false` or `intensity = 0`. Do not add or remove the light.                       | Each light costs time in each shader. A new number of lights makes three.js compile all shaders again.                                                 | OK: one directional light and one ambient light in a fight. The shop of the mechanic in a workshop level (`shop-view.ts`) adds one point light. It is a short scene with no fight, so a compile there is not a problem. |
| Share materials and geometries.                                                                                                      | Shared materials make fewer state changes and allow batching.                                                                                          | OK: `figure-view.ts` keeps one geometry per shape, and one material per set of looks (surface, color, shine and more). All toon materials use one shader program.                                                       |
| Put the screen effects together into as few passes as possible.                                                                      | Each pass reads and writes the full picture again. The GPU of the iPad renders in tiles, and each write of a tile to memory costs time.                | Open: the scene goes into a half-float target, then `UnrealBloomPass` (about 10 small blur passes inside), `OutputPass`, and `FXAAPass` on a sharp screen. Measure the cost of the bloom on the iPad.                   |
| Use fewer triangles for small parts (a level of detail).                                                                             | The GPU processes each corner of each triangle. A tile GPU also sorts each triangle into its tiles.                                                    | Open: each sphere has 28 × 18 segments (about 1,000 triangles), also an eye of a few pixels.                                                                                                                            |
| Compile the shaders before a fight: `await renderer.compileAsync(scene, camera)`. Use the same render target as in the game.         | three.js compiles a shader when it first draws an object. This can stop the game for a short time.                                                     | Open, but only if the game stops for a short time when a new kind of enemy comes in.                                                                                                                                    |
| Use `alphaTest` for a part that has only fully clear and fully opaque pixels.                                                        | Real transparency is slower, and three.js must sort it.                                                                                                | Open: not checked. The wings and the gas need real transparency.                                                                                                                                                        |

A "sharp screen" has a pixel ratio of 2 or more (`edgeSamples()` in `src/render/resolution.ts`).

## Don'ts

| Don't                                                                                                             | Why                                                                                                                                                                                                        | Bugfight on 2026-12-18                                                                                                                                                                                                                                                                                      |
| ----------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Do not use slow CSS or SVG effects over the canvas: gradient text, `backdrop-filter`, large shadows, SVG filters. | WebKit paints them again in each frame.                                                                                                                                                                    | Open. The title of the cleared screen was fixed in 86.1: it is painted once into a canvas (`title-picture.ts`). `FIRE_LETTERS` (`src/ui/action-font.ts`) is gradient text. Check the screens that use it: `choice-screen.tsx`, `campaign-screen.tsx`, `screen-frame.tsx` and `bench-head.tsx` in `src/ui/`. |
| Do not set `powerPreference: "high-performance"` without a reason.                                                | It is only a hint. A WebKit bug (fixed in 2024) made skinned meshes slow with this setting. Bugfight has no skinned meshes today, but idea 1 can add them.                                                 | OK: not set.                                                                                                                                                                                                                                                                                                |
| Do not use shadow maps without a need. A `PointLight` with shadows draws the scene 6 times.                       | Each light with shadows draws the scene again.                                                                                                                                                             | OK: no shadows.                                                                                                                                                                                                                                                                                             |
| Do not call `getError()` or `getParameter()` in the frame loop.                                                   | Each call waits for the GPU.                                                                                                                                                                               | OK: the frame loop has no such calls. Open: three.js checks each new shader with such calls. `renderer.debug.checkShaderErrors = false` in the built app makes the first compile faster. Bugfight does not set it yet.                                                                                      |
| Do not use triangle fans or line loops (`TriangleFanDrawMode`, `LineLoop`).                                       | Metal does not have these modes, and ANGLE must emulate them.                                                                                                                                              | OK: not used.                                                                                                                                                                                                                                                                                               |
| Do not move to WebGPU only for speed.                                                                             | Safari 26 has WebGPU, but the toon patch (`onBeforeCompile` in `src/render/toon.ts`) does not work with the `WebGPURenderer`. It must be written again in TSL, the shader language of three.js for WebGPU. | OK: Bugfight stays on WebGL.                                                                                                                                                                                                                                                                                |
| Do not trust a rule about MSAA without a measurement.                                                             | Some sources say that MSAA is cheap on tile GPUs. In Bugfight, MSAA doubled the frame time on a sharp screen: the game renders into its own target, and the resolve of the samples writes to memory.       | OK: `edgeSamples()` turns MSAA off on a sharp screen, and FXAA takes its place.                                                                                                                                                                                                                             |

## Ideas, from large to small

1. **Fewer draw calls for the figures.** `BatchedMesh` holds many shapes in one object. Each shape keeps its own matrix (`setMatrixAt`) and its own color (`setColorAt`). The figures in `src/models/` can stay as they are. Only `src/render/` changes. Things to solve:
   - One batch per material: the toon surface, the outlines and the transparent wings. That gives about 3 to 5 draw calls for all figures together, in place of about 1,560. The background, the effects and the shots keep their draw calls.
   - `BatchedMesh` does not allow a negative scale. `pair()` (`src/models/model.ts`) makes the left side of a figure as a mirror. Thus a mirrored part needs its own mirrored geometry.
   - The shine of a part (`shineOf()` in `src/render/toon.ts`) is a part of the material today: two parts with a different shine have two materials. In a batch, all shapes have one material. Thus the shine must be a value per shape, and the toon shader must read it.
   - Transparent parts must be in the correct order. `BatchedMesh` sorts them (`sortObjects`). Test it with the wings and the gas.
   - Compare screenshots of each figure before and after the change.
   - A first step: one batch for one enemy kind, for example the ants. Measure the draw calls and the frame time before and after.
2. **Measure the screen effects.** Add a test option, for example `?bloom=0`, and compare the frame time on the iPad. If the bloom is expensive: let the bloom work at a lower resolution, or let only the bright parts glow.
3. **Fewer segments for small parts.** For example 16 × 12 for eyes and pupils. Compare screenshots.

## Sources

Many sources are blogs, forum posts and old WebKit bug reports. Thus their numbers are rough.

- [100 Three.js Tips That Actually Improve Performance (utsubo)](https://www.utsubo.com/blog/threejs-best-practices-100-tips)
- [Discover three.js: Tips and Tricks](https://discoverthreejs.com/tips-and-tricks/)
- [three.js docs: BatchedMesh](https://threejs.org/docs/pages/BatchedMesh.html)
- [three.js forum: 3,500 meshes, draw calls as the cause](https://discourse.threejs.org/t/bad-performance-when-loading-more-than-3500-meshes-into-the-scene/63960/4)
- [MDN: WebGL best practices](https://developer.mozilla.org/docs/Web/API/WebGL_API/WebGL_best_practices)
- [Apple: OpenGL ES performance guide (retired; tile-based rendering)](https://developer.apple.com/library/ios/documentation/3ddrawing/conceptual/opengles_programmingguide/Performance/Performance.html)
- [Mozilla wiki: Mobile GPUs](https://wiki.mozilla.org/Platform/GFX/MobileGPUs)
- [ARM: console quality rendering on mobile (MSAA on tile GPUs)](https://developer.arm.com/community/arm-community-blogs/b/mobile-graphics-and-gaming-blog/posts/console-quality-game-rendering-on-mobile)
- [WebKit bug 276959: skinned meshes slow with high-performance](https://bugs.webkit.org/show_bug.cgi?id=276959)
- [WebKit bug 237533: triangle fans emulated on Metal](https://bugs.webkit.org/show_bug.cgi?id=237533)
- [three.js forum: compileAsync and the lag of the first frame](https://discourse.threejs.org/t/reduce-first-render-lag-renderer-compileasync-is-not-doing-anything/86191)
- [three.js PR 19752: KHR_parallel_shader_compile](https://github.com/mrdoob/three.js/pull/19752)
