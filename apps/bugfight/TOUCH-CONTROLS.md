# Bugfight: touch controls (plan)

- **Status:** a plan. We did not build it yet. Written on 2026-12-17, at app version 85.2.
- **Goal:** the user wants to play Bugfight on an iPad with the touch screen. The game is installed from Chrome as an app.
- **Decision of the user:** no auto-fire. Seven fires only while the player holds a finger on the screen.
- **Chosen layout:** "two halves of the screen". Four other layouts were possible. They are at the end of this document.

Today, the game has three types of controls: the mouse, the keys and a gamepad. Topic 7 "Controls" in `DESIGN.md` describes them. The touch controls are a fourth type.

## Sketch

An iPad Air 11" in landscape, in full screen: 1180 × 820 CSS pixels. The field uses the full width (1180 × 664), with a black bar of 78 px above and below it. The real HUD of the game is in brown. The sizes of the buttons in the sketch are a first guess.

![Sketch: the left half of the screen moves Seven, the right half fires. The buttons are at the right edge.](touch-controls-sketch.svg)

## The layout

| Place                          | Touch                    | Effect                                                   | Same as                         |
| ------------------------------ | ------------------------ | -------------------------------------------------------- | ------------------------------- |
| Left half                      | Drag with the left thumb | Seven moves the same way as the thumb (× a speed factor) | The mouse with the pointer lock |
| Right half                     | Hold the right thumb     | Seven fires. Lift the thumb, and the fire stops.         | Left mouse button, Space, RT    |
| Button "Special", right edge   | Tap                      | One charge of the special weapon                         | Right mouse button, F, LT       |
| Button "Next weapon", above it | Tap                      | The next weapon                                          | E, RB                           |
| Button "Pause", top right      | Tap                      | Pause                                                    | Esc, Start                      |

- The two halves cover the full screen, also the black bars above and below the field. The field is 16:9, but an iPad screen is about 4:3. Thus a thumb can rest on a bar and not cover the field. The bars are part of `<main>` in `src/ui/game-stage.tsx`, not of the field. Thus the touch listeners go on `<main>`. Without full screen, the header of the app takes some of the top bar.
- The HUD stays where it is now: the score at the top left, the level progress at the top middle, the special charges at the bottom left, the save mark at the bottom right. A touch on the HUD must go through to the zone below it. Give the HUD `pointer-events-none`, or listen on `<main>` in the capture phase.
- The zones work only while the game runs (the screen `playing`). In the menus, the pause, the map and the workshop, a touch is a normal tap on a button. These screens already work with a tap. When the game pauses, both roles end.
- The buttons show only in the touch mode, and only when they have a function. Example: show "Special" only when Seven has a special weapon (`hud.onlyPrimary` is false). Show "Next weapon" only when Seven has more than one weapon.

## The rules of the touches

1. **The first touch takes its role.** A touch that starts in the left half is the move finger. A touch that starts in the right half is the fire finger. The dashed line in the sketch is not a fixed border.
2. **The second touch takes the free role.** If the move finger is down and a new touch starts, the new touch is the fire finger, in either half. The same is true the other way. Thus the game also works when the two thumbs are on the same side.
3. Only one move finger and one fire finger can be active at the same time. A third touch does nothing, but a touch on a button works.
4. **Move:** Seven moves by the move of the finger, times a speed factor. Convert the move from CSS pixels to field units as the mouse does: `FIELD.width / box.width`, with `box` the box of the field. Then multiply by the speed factor. Start with 1.5. Thus a drag across 1/10 of the field width moves Seven by 1.5/10 of the field width, on each screen size. He does not jump to the finger. Each tick gets the move since the last tick as `moveX` and `moveY` (up is plus, as with the mouse). When the player lifts the finger and puts it down again, Seven stays where he is. Thus the thumb can get more range. There is no top speed, as with the mouse. The field stops Seven at its edges.
5. **Fire:** Seven fires while the fire finger is down (`fire: true`). A move of the fire finger does nothing.
6. **Buttons:** a touch that starts on a button only presses the button. It does not move Seven, and it does not fire. The button reacts at the start of the touch (`pointerdown`), as the right mouse button does. It does not repeat while the finger stays on it. "Special" gives `special: true` for one tick, and "Next weapon" gives `weapon: "next"` for one tick.
7. **Slides:** a touch keeps its role until it ends. A fire finger that slides onto a button keeps the fire and does not press the button. A button touch that slides off the button does nothing more.
8. **No stuck fire:** on `pointercancel` (for example a system gesture of iPadOS), on `lostpointercapture` and on `blur`, end the role of that finger. Use `setPointerCapture()`, so that a finger that leaves the screen area still sends its end.

## Device and texts

- `Device` in `src/game/controls.ts` is `"mouse" | "gamepad"` now. Add `"touch"`. The first touch on the field makes the device `"touch"`. A move of the mouse, a key of the game or a gamepad button changes it back, as it does now.
- After a touch, a browser can also send mouse events for the same touch (compatibility mouse events). These events must not change the device back to the mouse, and they must not fire. Thus call `preventDefault()` on the `pointerdown` of a touch, or let the mouse code read only pointer events with `pointerType === "mouse"`.
- An iPad with a keyboard, a mouse or a gamepad works as on the PC: the device that the player used last decides.
- The device changes the hints of the lessons and the line of the controls on the setup screen. They need touch texts in German and English (`src/ui/texts.ts`). Example: "Linke Hälfte: Seven bewegen. Rechte Hälfte halten: feuern."
- In the touch mode, the game does not ask for the pointer lock.

## Where the code goes

- `src/game/touch.ts` (new): reads the pointer events with `pointerType === "touch"` on the stage. It gives the move, the fire state and the presses of the buttons. Use `src/game/gamepad.ts` as a model.
- `src/game/controls.ts`: adds the touch input to the input of the mouse, the keys and the gamepad. It does this in the same way as for the gamepad. The sim does not change: it gets the same `Input` (`src/sim/input.ts`).
- The three buttons are new components in `src/ui/`. Give each button an `aria-label`.

## iPad points

- On the iPad, Chrome uses WebKit, the engine of Safari. Thus the iPad behaves like Safari, not like Chrome on the PC.
- The stage needs `touch-action: none`. Without it, the page scrolls or zooms during the game. Also stop the menu of a long press (`-webkit-touch-callout: none`) and the zoom of a double tap. The stage already has `select-none`.
- iPadOS uses the bottom edge of the screen for the home gesture. Put no buttons there. Keep the buttons inside the safe areas (`env(safe-area-inset-*)`).
- A touch is a user activation for the browser. Thus the music and the sounds can start at the first tap. With a gamepad, this is not possible.
- When the app goes to the background, the game pauses. The `blur` event already does this.
- **Portrait:** in portrait, the field is only as wide as the short edge of the iPad. The game still works there, with the same zones. But on the setup screen and at the start of a game, show a hint in the touch mode: "Drehe das iPad quer." The manifest cannot lock the orientation for one app only: `packages/vite-config/pwa.js` makes the manifest of all apps.

## Tests

- Unit tests: `userEvent.pointer()` can send touches (for example `[TouchA>]`). Test the roles of the touches, the move with the speed factor, the fire and the buttons.
- Browser tests: give Playwright `hasTouch: true`. `page.touchscreen.tap()` only taps. For a drag, send touch events through CDP (`Input.dispatchTouchEvent`).
- The real test is on the iPad, on the live GitHub Pages site. There are no previews of a branch. Thus the push for the iPad test must run the CI, without `[skip ci]`.

## Done when

- On the iPad, the player can finish the first levels of the campaign with two thumbs, without the mouse, the keys or a gamepad.
- A drag never makes the page scroll or zoom.
- The fire never stays on after both thumbs are lifted, also after a system gesture.
- The hints of the lessons and the setup screen show the touch texts.
- The mouse, the keys and the gamepad work as before on the PC.
- `pnpm check:all` passes.

## Open questions

- **Speed factor:** the first version has 1.5 and no setting. Try 1.5 and 2 on the iPad. Later it can be a setting. A saved setting changes the data shape of the save game: then the app needs a migration.
- **Special weapon during fire:** the right thumb must leave the fire zone to press "Special". Then the fire stops for a moment. Is this bad? Alternatives: put the button on the left side, or let the thumb slide from the fire zone onto the button. Try it on the iPad first.
- **Button size:** `AGENTS.md` asks for at least 32 px. On an iPad, about 64 to 100 px feels better. Measure on the iPad.
- **Slow motion:** when the player lifts both fingers, the game could go into slow motion or pause. Many mobile shooters do this. Maybe later, as a setting.
- **iPhone:** the same layout could work on a phone in landscape, but the screen is small. This is not part of this plan.

## Version

This is a feature: the version goes up to the next x.0. Without a saved setting, the data shape does not change.

## The other layouts

We also looked at these layouts. We did not choose them.

- **Seven follows the finger:** the finger covers Seven.
- **A joystick on the left:** it is less exact than a drag for fast dodges.
- **A fixed fire button in place of the right half:** in a hectic moment, the thumb slides off the button, and the fire stops.
- **Gestures in the fire zone** (swipe up for the special weapon, swipe to the side for the next weapon): a swipe during fire can trigger by mistake. Maybe later, as an addition to the buttons.
- **A second finger anywhere fires:** on an iPad that you hold with two hands, this is the same as the two halves, but less clear.
- **A tap starts the fire, a second tap stops it:** this is only auto-fire with a switch.
