# Real-device checklist (≈10 minutes per phone)

The automated test (`npm run qa`) uses a fake camera in Chromium, so it can't cover iPhone Safari, real permission prompts, share sheets or printers. Run through this on **one iPhone (Safari)** and **one Android phone (Chrome)** before launch.

**Setup:** on your laptop run `npm run dev:phone`, then open the printed `https://192.168.x.x:5173` link on the phone (tap past the certificate warning). Or use the deployed Vercel/Netlify link, which is better because it has a real certificate.

Tick each box, and write down anything odd with the phone model.

## Camera
- [ ] First visit: the browser asks for the camera once; after **Allow**, the preview appears mirrored (like a mirror).
- [ ] **Deny** the camera: the "camera is blocked 🥺" screen shows steps for this phone, and **upload photos** works.
- [ ] Tap **🔄 switch camera** twice quickly: you end up on one working camera, and nothing freezes.
- [ ] Start the booth, then tap **←** while the permission prompt is still open, then tap **Allow**: the phone's camera indicator (green dot on iPhone/Android) turns **off** within a second.
- [ ] Lock the phone mid-countdown and unlock it: the preview resumes (or shows try again), with no black screen stuck forever.

## Booth timing (round 1 bug fixes)
- [ ] Start, press **stop** during "3…2…", then immediately press **♡** again: there's only one countdown (no double beeps) and 4 photos.
- [ ] Press **stop** right after the 4th flash: the shutter button comes back and you can start again.
- [ ] 10 s timer: the first photo counts from 10, and the rest count from 3.
- [ ] Sound toggle 🔇 silences beeps and the shutter. Android also vibrates on each shot.

## Studio
- [ ] Drag, pinch-resize and rotate a sticker with two fingers. The page itself doesn't scroll or zoom while you do.
- [ ] Switch **Grid ↔ Classic strip**, then **Photos → ✥ crop**: drag the window and the strip updates after **done**.
- [ ] Caption with emoji (`besties 💗✨`) renders on the strip.
- [ ] Rotate the phone to landscape and back: the layout doesn't break.

## Saving (the most important part)
- [ ] **save to photos**: the share sheet opens, **Save Image** puts it in Photos at full quality (zoom in: it's sharp).
- [ ] If instead you see **"✨ it's ready — tap to save"**, tap it and the share sheet opens (iPhone's slow-export fallback).
- [ ] **story size** shares to Instagram Stories and fills the 9:16 screen.
- [ ] **GIF** saves and loops in Photos or Files.
- [ ] **single photos** saves all photos (share sheet on phone).
- [ ] **4×6 print** opened in Photos shows two strips with a dashed cut line.
- [ ] Tap two save options quickly: the second shows "one sec — still making the last one ✨".
- [ ] Filenames show **today's local date**.

## Printing (laptop, if you have a printer)
- [ ] **print now**: the print preview shows exactly one 4×6 page with no browser headers or margins.

## Privacy sanity check
- [ ] Try to close the tab with an unsaved strip: the browser asks "leave site?".
- [ ] In Chrome DevTools → Network on a laptop, take and save a strip: no requests other than the page's own files.

Record results in `docs/review-log.md` under the round they belong to.
