# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users
Friends, couples and solo selfie-takers, mostly on phones and mostly together in one room, who want a cute photo strip to post or print. Inferred from docs/spec.md and docs/research.md.

## Product Purpose
A free photobooth in the browser: countdown, flash, pose, strip. Decorate it, then save it in HD, as a story, a GIF, or a print-ready file. Success is a strip someone posts, prints or keeps.

## Positioning
The whole booth ritual with no account, no watermark and no upload. Everything is made on the visitor's device, and prints come out at real size (2x6 in, 4x6 in, 300 DPI).

## Operating Context
Used in one sitting, often in the evening, passing one phone around or standing back from a laptop. Hosted on Cloudflare Pages at https://mochibooth.pages.dev, deployed from main.

## Capabilities and Constraints
- Photos never leave the device. No cookies. The only backend is two anonymous daily totals (visits, saved strips) for `/admin`.
- Pixel-level filters, because iOS Safari ignores canvas `filter`.
- iOS canvas memory is limited; caches stay small.
- Preview is mirrored, saved photos are not, with a toggle.
- Fonts are self-hosted. No third-party requests.

## Brand Commitments
- Name: mochi booth.
- Parth asked for: cutesy, dark, aesthetic, printable, customisable, "badass", in the spirit of littlevmills (a site that could not be reached; no imagery from it was seen).

## Evidence on Hand
Real product output rendered by the app itself. There are no testimonials, user counts or press; do not invent any. Sample strips use illustrated characters, not real people.

## Product Principles
- The ritual is the product; nothing gets between arriving and posing.
- What you see on screen is exactly what you save.
- Privacy is a fact about how it is built, not a badge.
- Every failure offers a next step.

## Accessibility & Inclusion
Keyboard operable, reduced motion respected, visible focus, 4.5:1 body contrast.
