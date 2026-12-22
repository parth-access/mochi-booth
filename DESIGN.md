---
name: mochi booth
description: A dark room that only a camera flash lights.
colors:
  azuki: "#2b0a13"
  azuki-up: "#3d101c"
  azuki-hi: "#581a2b"
  lit: "#cf2f49"
  lit-deep: "#8c1630"
  rice: "#fff5ec"
  husk: "#e9bdb6"
  sakura: "#ffb3c7"
  matcha: "#c0d664"
  ube: "#b49bf0"
  kinako: "#f0bd62"
typography:
  display:
    fontFamily: "Mochiy Pop One"
  body:
    fontFamily: "M PLUS Rounded 1c"
---

# Design

## Idea
The site is a dark room full of mochi, and the only light is the camera flash. The home screen lets you fire it. The booth screen really is the flash: the page goes white and lights your face.

## Colour
- **Azuki** (red bean) is the unlit room: ground, then `azuki-up` for panels and `azuki-hi` for controls. It is never plain black.
- **Lit** is the same wall when the flash fires. It owns whole sections: home sections, the save screen, story exports.
- **Rice** is anything the flash catches: text, prints, the main button.
- **Husk** is secondary text on azuki. Don't use it on lit red, where only rice has enough contrast.
- Flavours (sakura, matcha, ube, kinako) belong to characters, stickers and pens. Kinako is also the focus ring.

## One state rule
Selected means lit: a rice fill with azuki ink. Picture tiles get a rice edge instead, like the border on a print. There is no second accent for selection.

With **Screen light** on, `[data-lit]` swaps the ground and ink variables, so the rule still holds in reverse. Components in the booth must use `--ground`, `--control`, `--ink`, `--on` and `--on-ink`, not raw colours.

## Type
Mochiy Pop One for headings, the main button and the countdown. M PLUS Rounded 1c (500, 700, 800) for everything else. Sentence case. Other faces appear only on the strips themselves.

## Shape and depth
- Main button (`btn-mochi`): domed top, flat base, squishes when pressed. One per screen.
- Other controls (`btn-soft`, `opt`): 1.1rem corners, at least 44 px tall.
- Prints have square corners and a hard shadow, offset down and right, as if by direct flash. UI panels have no shadow.
- On red, every print gets a rice border so red frames still read as paper.

## Motion
The flash is the one signature: full light, then a slow fall back to dark. The home flash is limited to one every 1.2 s for photosensitive visitors. Prints slide out from the top on the save screen. Reduced motion switches all of it off.

## Characters
Drawn in `src/lib/mochi.ts`, used everywhere: home, sample photos, stickers, empty and error states, icons. Flat two-tone body, one highlight at top left, hard shadow to the right. Add poses there, not as separate images.

## Icons
Phosphor, bold weight, fill weight when selected. No emoji in the interface.

## Voice
Plain and warm. Buttons say what they do. Errors say what happened and what to do next.
