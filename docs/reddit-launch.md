# Reddit launch drafts: mochi booth

Post these from your own account. The live link is https://mochibooth.pages.dev (already filled in below).

**Before the first post**
- No iPhone on hand: the site was checked in Safari's engine (WebKit) at iPhone size, but not on a real iPhone. If a friend has one, ask them to take one strip and save it at https://mochibooth.pages.dev before you post. The full steps are in [device-checklist.md](device-checklist.md).
- The site counts visits and saved strips as anonymous daily totals (added 2026-12-29). Don't write "nothing is tracked" or "no backend" in the posts. Cloudflare Web Analytics is off.
- Have one image ready to attach: a finished strip (`public/og.png` or a screenshot from `docs/screenshots/`).

**Posting rules**
- Check each subreddit's sidebar rules first. Some limit self-promotion, require flair, or only allow it on certain days.
- Post in one subreddit per day, not all at once, and stay around for the first hour to reply.
- Every claim below matches the current build. If a feature changes, update the draft.

---

## 1. r/SideProject (main post, "I built this" is welcome)

**Title:** I built a free photobooth site: cute photo strips, no sign-up, no watermark, nothing uploaded

**Image:** attach a finished strip.

**Body:**

Hey! I made mochi booth, a photobooth that runs in your browser: https://mochibooth.pages.dev

Open it on your phone or laptop, pose for the countdown, keep your best shots, then decorate the strip and save it.

What it has:

- 7 papers: three kinds of strip, a grid, a six pack, a duo and a polaroid
- strips that move: it keeps the second before each flash, so you can export a video or GIF where every photo plays
- take extra shots, then pick the ones where nobody blinked
- 14 frames (coquette lace, Y2K, disposable film, matcha stripes, a receipt) plus one you build yourself
- 12 filters, 42 stickers, stickers from your own words or pictures, and pens to draw on the strip
- pose prompts if your group freezes up
- retake any single photo, and drag to reframe each one
- exports: HD PNG, Instagram Story size, a GIF, a print-ready 2×6" strip and a 4×6" print sheet, both at 300 DPI

Things I cared about after reading complaints about other photobooth sites:

- no account and no watermark
- your photos stay on your device: nothing you make is sent anywhere. The site only counts visits and saved strips, not who
- photos are saved un-mirrored, so text on your shirt reads the right way

Stack: Vite + React + Tailwind and canvas. Filters are done pixel by pixel because iOS Safari ignores canvas filters. It's hosted free on Cloudflare Pages.

I'd love feedback, especially from iPhone users and anyone who has printed a strip.

---

## 2. r/InternetIsBeautiful (strict rules: read them first)

This sub is about the site, not the maker, so don't write "I made". Check the current rules on posting your own site and on title format. If self-promotion isn't allowed, skip this sub.

**Title:** A free in-browser photobooth that makes aesthetic photo strips with no sign-up or watermark, and nothing gets uploaded

**Link:** https://mochibooth.pages.dev

**If a comment is needed:** Works on phone or laptop. You can add frames, stickers, filters and captions, then export to Story size, a GIF, or 2×6 / 4×6 prints at 300 DPI.

---

## 3. r/webdev (technical angle, Showoff Saturday only)

Post on a Saturday, with the Showoff Saturday flair if the sub asks for it.

**Title:** [Showoff Saturday] A client-side photobooth: what it took to make camera + canvas behave on iOS Safari

**Body:**

mochi booth (https://mochibooth.pages.dev) is a photobooth that runs fully in the browser. Some things I learned building it:

- **The camera light that wouldn't turn off.** If you left the page while the camera permission prompt was open, the stream arrived after the page was gone and nothing stopped it. The same kind of race let a stopped countdown wake up beside a new one. The fix was giving every session and camera request an ID, and immediately stopping any stream that arrives for an ID that's no longer current.
- **Canvas `filter` is ignored on iOS Safari,** so every filter is a per-pixel pass that looks the same everywhere.
- **iOS canvas memory limits:** I cap the photo cache so older iPhones don't silently draw blank images.
- **iOS share sheet:** Safari rejects `navigator.share` if it fires too long after the tap, so slow exports fall back to a "tap to save" button, and to a plain download if Safari still refuses.
- **Print exports:** the PNGs carry a real 300 DPI tag (a pHYs chunk), so 2×6 and 4×6 prints come out the right physical size.

Nothing you make is uploaded. The only backend is an anonymous counter for visits and saved strips. Happy to answer questions.

**For r/reactjs:** don't use the Showoff Saturday tag. Check the sub's rules for how it handles project posts (a flair or a weekly thread) and adapt the same body.

---

## 4. Optional: a casual sub that allows self-promotion

Skip r/photobooth: it's mostly people who run photobooth businesses. Pick a sub about cute aesthetics or friends' photo dumps whose rules allow sharing your own site.

**Title:** made a free photobooth site for when you can't get to a real one 📸🎀

**Image:** attach a finished strip.

**Body:** You can make strips with friends on your phone, pick a frame (lace, Y2K, film), add stickers, then save or print it. There's no app or sign-up and nothing gets uploaded. Try it here: https://mochibooth.pages.dev

Which frames would you want added?

---

## Reply bank

- **"Is it safe / do you store photos?"** No storage. The page loads from Cloudflare, then everything happens in your browser: no account, no photos uploaded. The site adds one to a daily count when you visit or save, with nothing about you attached. You can check the network tab while you take photos.
- **"Can I use it with friends on different phones?"** Not yet, it's on the list! For now everyone fits in one camera, and the pose prompts help.
- **"Can I print it?"** Yes. Save the 2×6 strip or the 4×6 sheet (it holds two strips) and print at actual size. Both are 300 DPI.
- **"My camera won't open"** Check that the site has camera permission in your browser settings. If it still won't open, use the upload button.

## Don't

- Don't use alt accounts, ask for upvotes, or post "pls upvote" in friend groups. Reddit flags this and can ban the domain.
- Don't post the same text to several subs on the same day.
- Don't claim user numbers or reviews you don't have.
