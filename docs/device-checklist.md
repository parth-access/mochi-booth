# Real-device checklist (≈10 minutes per phone)

The automated test (`npm run qa`) uses a fake camera in Chromium, so it can't cover iPhone Safari, real permission prompts, share sheets or printers. Run through this on **one iPhone (Safari)** and **one Android phone (Chrome)** before launch.

**Setup:** on your laptop run `npm run dev:phone`, then open the printed `https://192.168.x.x:5173` link on the phone (tap past the certificate warning). Or use the deployed Vercel/Netlify link, which is better because it has a real certificate.

Tick each box, and write down anything odd with the phone model.

## Camera
- [ ] First visit: the browser asks for the camera once; after **Allow**, the preview appears mirrored (like a mirror).
- [ ] **Deny** the camera: the "The camera is blocked" screen shows steps for this phone, and **Upload photos** works.
- [ ] Tap **Flip** twice quickly: you end up on one working camera, and nothing freezes.
- [ ] Start the booth, then tap **←** while the permission prompt is still open, then tap **Allow**: the phone's camera indicator (green dot on iPhone/Android) turns **off** within a second.
- [ ] Lock the phone mid-countdown and unlock it: the preview resumes (or shows try again), with no black screen stuck forever.

## Booth timing (round 1 bug fixes)
- [ ] Start, press **Stop** during "3…2…", then immediately press the shutter again: there's only one countdown (no double beeps) and 4 photos.
- [ ] Press **Stop** right after the 4th flash: the shutter button comes back and you can start again.
- [ ] 10 s timer: the first photo counts from 10, and the rest count from 3.
- [ ] The sound button silences beeps and the shutter. Android also vibrates on each shot.

## Studio
- [ ] Drag, pinch-resize and rotate a sticker with two fingers. The page itself doesn't scroll or zoom while you do.
- [ ] Switch **Grid ↔ Classic strip**, then **Photos**, crop icon: drag the window and the strip updates after **Done**.
- [ ] Caption with emoji (`besties 💗✨`) renders on the strip.
- [ ] Rotate the phone to landscape and back: the layout doesn't break.

## Saving (the most important part)
- [ ] **Save to photos**: the share sheet opens, **Save Image** puts it in Photos at full quality (zoom in: it's sharp).
- [ ] If instead you see **"It's ready. Tap to save"**, tap it and the share sheet opens (iPhone's slow-export fallback).
- [ ] **Story** shares to Instagram Stories and fills the 9:16 screen.
- [ ] **Moving strip** and **Flipbook** save and loop in Photos or Files.
- [ ] **Just the photos** saves all photos (share sheet on phone).
- [ ] **4×6 print file** opened in Photos shows two strips with a dashed cut line.
- [ ] Tap two save options quickly: the second shows "Still making the last one".
- [ ] Filenames show **today's local date**.

## New in the redesign
- [ ] **Screen light** in a dark room: the page turns pale and lights your face.
- [ ] The white flash visibly lights faces in the photo in a dark room.
- [ ] **Extra shots → 4 extra**: eight photos, no blank ones, and the pick screen stays smooth (memory check on an older iPhone).
- [ ] **Moving story**: records for about 6 seconds, saves as MP4, plays in Photos and posts to Instagram.
- [ ] **Keep on my shelf**, close the tab, reopen the site: the strip is there. Delete works.
- [ ] Draw with a finger: the page doesn't scroll, and undo removes one stroke at a time.

## Printing (laptop, if you have a printer)
- [ ] **Print now**: the print preview shows exactly one 4×6 page with no browser headers or margins.

## Privacy sanity check
- [ ] Try to close the tab with an unsaved strip: the browser asks "leave site?".
- [ ] In Chrome DevTools → Network on a laptop, take and save a strip: no requests other than the page's own files and `/api/count`, which sends one word (`visit`, `save` or `saver`).

Record results in `docs/review-log.md` under the round they belong to.
