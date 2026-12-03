# Review log

## Round 1 (2026-12-04)

**Reviewer:** Claude, in a separate Claude Code session Parth asked to review the project. Read all ~3,500 lines, ran the production build, and clicked through home, studio, the save sheet and the mobile layout, feeding in photos through upload. The live camera wasn't available in that pane, so the booth bugs come from reading the code.

**What the reviewer said works well:** pixel-level filters that match on iOS, real 300 DPI print files, a separate message for each camera error plus an upload fallback, everything kept on the device, and no sideways scroll at 375 px.

| # | Finding | Severity | Change made |
|---|---|---|---|
| 1 | Two photo sessions could run at once. Stop during the countdown, then start again within a second, and the old session woke up too. | bug | `Booth.tsx`: replaced the shared `cancelled` flag with a session id. Stop, unmount and every new session bump it, and a sleeping countdown quits when its id isn't current. |
| 2 | The booth got stuck if you pressed stop in the 0.5 s after the last photo: it was marked finished but never moved on. | bug | Same session check after the final pause, so a cancelled session returns before it marks itself finished. `cancel()` also clears `finished`. |
| 3 | The camera stayed on if you left the booth while the permission prompt was open, or tapped "switch camera" twice quickly. | bug | `camera.ts`: every `start()`/`stop()` gets a request number. A stream that arrives after a newer request or a stop is shut down immediately. |
| 4 | The "Kitty" sticker looked too close to Hello Kitty. | legal | Replaced it with an original **mochi cat**: a ginger tabby with stripes, happy closed eyes, a pink nose, a smile and blush. No bow, no yellow nose. |
| 5 | The default Coquette bow sat over the middle of photo 1, where faces are. | design | The bow is now pinned to photo 1's top-left corner at −18°, like a ribbon. |
| 6 | Switching layouts in the studio crops photos hard (wide strip photos vs tall grid slots). | design | **Deferred to round 2.** The real fix is drag-to-reframe for each photo, which is a feature, not a patch. |
| 7 | iPhone may refuse the share sheet when the export takes long after the tap. "Single photos" showed an error. | UX | `export.ts`: `NotAllowedError` now returns `needs-tap`, and the save sheet shows a big "✨ it's ready — tap to save" button that shares with a fresh tap. Other share errors fall back to a download instead of an error. |
| 8 | Save taps were silently ignored while another export ran. | UX | Shows "one sec — still making the last one ✨". |
| 9 | Filenames used the UTC date (off by one at night in India). | bug | New `localDateStamp()` used by every export filename. |
| 10 | `og.png` was missing and the URL needed to be absolute. README links to `docs/review-log.md` and `docs/screenshots/` were broken. | polish | Added a 1200×630 `public/og.png` and `og:image = %SITE_URL%/og.png`, filled in at build from `SITE_URL`, Vercel or Netlify. Added this log and the screenshots. |
| 11 | The photo cache could hold 48 large canvases, which risks blank images on older iPhones. | perf | Cap lowered to 16. |
| 12 | 10 s timer only on photo 1; booth thumbnails mirrored while the studio isn't. | intended | Kept, and documented in code. The long first timer is so the group can get in place. Thumbnails match the mirrored live preview. The saved photo is un-mirrored (research: "text is backwards" complaint). |
| 13 | `Studio.tsx:207` had a no-op expression. | cleanup | Removed. |
| 14 | Uncommitted work. | process | Committed with this round. |

**Verification:** `npm run build` and `npm run lint` are clean. `scripts/qa.mjs` (Playwright, fake camera, phone + laptop) ran the full flow and every export downloaded with no console errors. Bugs 1–3 are timing races that a fake camera can't trigger reliably, so they still need a quick check on a real phone.

## Round 2 (2026-12-04)

**Reviewer:** an independent design reviewer who was given the research, the spec, the round 1 log and 19 screenshots (phone, laptop, every theme, real exports). The question it judged against: "would a 19-year-old post this strip?"

**What the reviewer said works well:** the editorial coquette home hero (Instrument Serif + Caveat + fanned strips), the clear save sheet, and Scrapbook and Cherry Picnic as frames with a real point of view.

| # | Finding | Effort | Change made |
|---|---|---|---|
| R1-6 | (carried over) layout switch crops photos hard | M | **Drag-to-reframe:** Photos → **✥ crop** opens the whole photo with a draggable crop window (arrow keys also work; it's an ARIA slider). The focus is saved per photo in original-photo coordinates, so it survives layout changes and is used by every export and the GIF. Switching to a layout with a very different slot shape shows a "reframe them in Photos" hint. The QA script now checks that the preview changes. |
| 1 | Coquette (the lead frame) read as a flat pink template, with lace almost invisible | M | Bigger scallops (18/24 px), a second eyelet ring down the sides, a dashed `#FFB0C8` stitch line, a **lace doily** behind the caption, and a bigger corner bow. |
| 2 | Frame picker shows flat swatches, which hides the design work | M | **Deferred** (backlog): render live mini previews. |
| 3 | Cyber Angel wasn't Y2K; Disposable stamped only the last photo | S–M | Cyber Angel now has a **chrome caption** (silver gradient, purple outline, glow) in Pacifico, plus an orange VT323 **digicam date stamp on every photo**. Disposable stamps every photo too. |
| 4 | Story export was flat and blended into its background | S | Cream dotted-paper backdrop (dark for Disposable / Starry Night), a 4° tilt, **washi tape** on top, and 290 px kept clear top and bottom for Instagram's UI. |
| 5 | Home hero uses emoji faces, which reads as placeholder art | M | **Needs Parth:** real photos of friends (yours, with consent) for the hero strips. Not something to fake or scrape. |
| 6 | New stickers landed on faces | S | New stickers land on photo corners or the caption area's side corners. Word stickers sit across the gap between two photos. |
| 7 | Camera screen wastes space; 💡 button unlabeled | S | The button is now labelled "poses". The bigger preview is **deferred**: it changes the booth's layout maths and needs real-device testing first. |
| 8 | Frame labels showed through the tab bar; sticker handles stayed after switching frames | S | Tab bar is solid white with padding. Changing tab or frame deselects the sticker. |
| – | Emoji used as UI icons; Fredoka everywhere; Clean Girl vs a dark-lace seasonal theme | M | **Deferred** to the post-launch backlog. |
| – | Every strip defaults to "besties ♡" | – | Not a bug: the default caption is empty. "besties ♡" came from the QA script. |

**Verification:** `npm run build` and `npm run lint` are clean. `scripts/qa.mjs` passes on phone and laptop, including the new reframe check, with every export downloaded and no console errors. I checked the Coquette, Cyber Angel and Story output by eye.

## Backlog (after launch)
- Live mini previews in the frame picker.
- Real photos in the home hero (needs Parth's photos).
- Custom line icons in place of emoji on the save sheet and booth.
- A bigger camera preview on phones, tested on devices.
- Seasonal "Vamp Romantic" dark-lace theme (reskin Starry Night).
- Remote "long-distance" booth with friends (WebRTC), the best v2 candidate from the spec.
