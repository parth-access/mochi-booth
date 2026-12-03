# 🎀 mochi booth

**The cutest photobooth on the internet.** Snap a photo strip with your besties, decorate it with coquette / Y2K / film / scrapbook frames, stickers and filters, then save it in HD, as a Story, as a GIF, or as a print-ready 2×6 / 4×6.

- ✅ free, no sign-up, no watermark
- 🔒 100% on-device: no server, no uploads, no analytics, no cookies
- 📱 mobile-first, built for iPhone Safari and Android Chrome (works on laptops too)

> "mochi booth" is a working name. To rename, change `src/config.ts` and the `<title>`/meta tags in `index.html`.

| Home | Camera | Decorate | Save |
|---|---|---|---|
| ![home](docs/screenshots/phone-home.png) | ![booth](docs/screenshots/phone-booth.png) | ![studio](docs/screenshots/phone-studio.png) | ![save](docs/screenshots/phone-save.png) |

Laptop:

![laptop studio](docs/screenshots/laptop-studio.png)

---

## Features

- **Booth:** 3/5/10 s countdown, flash, shutter sound (mutable), auto-shoots 1–4 photos, pose prompts for groups, front/back camera, and upload-from-gallery as a fallback.
- **Layouts:** classic strip ×4 (2×6"), mini strip ×3, grid ×4 (4×6"), polaroid.
- **Decorate:** 10 frame themes, 8 filters, 32 die-cut stickers (drag / pinch / rotate), captions in 5 fonts, editable date, retaking or reordering any single photo, and drag-to-reframe so nobody gets cropped out.
- **Save:** HD PNG, IG/TikTok Story (1080×1920), 4×6 print sheet with two strips and a cut line, exact 2×6 at 300 DPI, GIF, and the original full-res photos. On phones it opens the native share sheet, so "Save Image" puts the photo straight into Photos.
- **Privacy:** photos live in memory only. Close the tab and they're gone.

More detail: [`docs/spec.md`](docs/spec.md) · research: [`docs/research.md`](docs/research.md) · review log: [`docs/review-log.md`](docs/review-log.md) · before launch: [`docs/device-checklist.md`](docs/device-checklist.md) (10 min on a real iPhone + Android)

---

## Run it locally

You need **Node.js 20+** ([nodejs.org](https://nodejs.org), free).

```bash
cd ~/Desktop/photobooth
npm install
npm run dev
```

Open the URL it prints (usually http://localhost:5173) and allow camera access. `localhost` counts as secure, so the camera works on your laptop.

### Test on your phone (same Wi-Fi)

Phones only allow the camera on `https://`, so there's a mode with a self-signed certificate:

```bash
npm run dev:phone
```

1. It prints a **Network** URL such as `https://192.168.1.23:5173`. Open that on your phone.
2. You'll see a "not private / not secure" warning because the certificate is self-signed. Tap **Show details → visit this website** (iPhone) or **Advanced → Proceed** (Android). This only happens on your own dev server; the deployed site has a real certificate.
3. Allow the camera.

### Other commands

```bash
npm run build      # type-check + production build into dist/
npm run preview    # serve the production build at http://localhost:4173
npm run lint       # oxlint
npm run qa         # end-to-end smoke test with a fake camera (needs `npm run preview` running
                   # and `npx playwright install chromium` once); writes screenshots to docs/screenshots
```

---

## Deploy for free

It's a static site (`dist/`) with no environment variables or keys, so any static host works. **Supabase is not used**, because nothing needs a database or storage.

### Cloudflare Pages (chosen for launch)

1. Create a free GitHub account and a **new empty repository** (for example `photobooth`) at https://github.com/new, then push this folder:
   ```bash
   cd ~/Desktop/photobooth
   git remote add origin https://github.com/<your-username>/photobooth.git
   git branch -M main
   git push -u origin main
   ```
2. Go to https://dash.cloudflare.com/sign-up and create a free account (no card needed for Pages).
3. In the dashboard: **Workers & Pages → Create → Pages → Connect to Git**. Authorise GitHub and pick the `photobooth` repo.
4. Build settings:
   - Framework preset: **Vite** (or "None")
   - Build command: `npm run build`
   - Build output directory: `dist`
   - Under **Environment variables**, add:
     - `NODE_VERSION` = `20`
     - `SITE_URL` = `https://mochibooth.pages.dev` (use whatever project name you chose in step 3; it's shown before you deploy)
5. Click **Save and Deploy**. About a minute later the site is live at `https://<project-name>.pages.dev`. It's https, so the camera works on phones.
6. *(Optional, later)* Custom domain: project → **Custom domains → Set up a custom domain**. Then change `SITE_URL` to that domain under **Settings → Environment variables** and redeploy.

Every `git push` to `main` redeploys automatically; other branches get their own preview URLs.

*(No-GitHub option: `npm run build`, then in **Workers & Pages → Create → Pages → Upload assets**, drag in the `dist/` folder. Set `SITE_URL` in your shell before building: `SITE_URL=https://<project>.pages.dev npm run build`.)*

### Alternative: Vercel

1. Create a free GitHub account if you don't have one. Then create a **new empty repository** (for example `photobooth`) at https://github.com/new.
2. Push this folder:
   ```bash
   cd ~/Desktop/photobooth
   git remote add origin https://github.com/<your-username>/photobooth.git
   git branch -M main
   git push -u origin main
   ```
3. Go to https://vercel.com/signup and choose **Continue with GitHub** (the Hobby plan is free; no card needed).
4. Click **Add New… → Project**, pick the `photobooth` repo, and click **Import**.
5. Vercel detects **Vite** automatically (build `npm run build`, output `dist`). Click **Deploy**.
6. About a minute later you get `https://photobooth-xxxx.vercel.app`. Open it on your phone. It's https, so the camera works.
7. *(Optional)* To use a custom domain once you buy one, go to Project → **Settings → Domains → Add** and follow the DNS instructions it shows.

Every `git push` to `main` redeploys automatically.

### Alternative: Netlify

1. Do steps 1–2 above (GitHub).
2. Go to https://app.netlify.com/signup and choose **Sign up with GitHub** (free tier).
3. Click **Add new site → Import an existing project → GitHub**, then pick the repo.
4. Set the build command to `npm run build` and the publish directory to `dist`. Click **Deploy**.
5. You get `https://<name>.netlify.app`. You can rename it under **Site configuration → Change site name**.

*(No-GitHub option: run `npm run build`, then drag the `dist/` folder onto https://app.netlify.com/drop.)*
### Link preview image

`public/og.png` is the picture that shows up when someone pastes the link into iMessage, WhatsApp or Instagram DMs. Those apps need a full `https://` address. On Cloudflare Pages, set `SITE_URL` as shown above (Cloudflare's own `CF_PAGES_URL` is used as a fallback, but it points to a per-deploy address). Vercel and Netlify supply the site address automatically at build time. When you add a custom domain, set an environment variable `SITE_URL=https://yourdomain.com` in the host's project settings and redeploy, so previews use that domain.

---

## Project structure

```
src/
  config.ts              brand name (change here)
  App.tsx                screen flow: home → booth → studio
  components/
    Home.tsx             landing + layout picker
    Booth.tsx            camera, countdown, flash, pose prompts, permission states
    Studio.tsx           decorate panel (frames, filters, stickers, text, photos)
    StickerLayer.tsx     drag / pinch / rotate stickers
    SaveSheet.tsx        all exports + share / print
  lib/
    layouts.ts           strip / grid / polaroid geometry at 300 DPI
    themes.ts            frame themes (all procedural canvas drawing)
    stickers.ts          vector + word stickers, die-cut rendering
    filters.ts           pixel filters (iOS-safe, no ctx.filter)
    render.ts            composes the final image + export variants
    export.ts            PNG DPI metadata, share/download, GIF, ZIP
    camera.ts            getUserMedia hook with friendly error states
    fx.ts                synthesized sounds, haptics, pose prompts
scripts/qa.mjs           Playwright end-to-end smoke test
docs/                    research, spec, review log, screenshots
```

## Adding a frame or sticker

- **Frame:** add an object to `THEMES` in `src/lib/themes.ts`. You need a `bg()` painter, a photo style, an ink colour, a font, and optional `deco` stickers or an `after()` painter. Units are print pixels at 300 DPI.
- **Sticker:** add an SVG (viewBox `0 0 100 100`) to `SVG`, or a word sticker to `WORDS`, in `src/lib/stickers.ts`. The white die-cut outline is added automatically.

## Licences

Code by Parth. Fonts via @fontsource are under the SIL Open Font License (Fredoka, Instrument Serif, Caveat, Pacifico, VT323). `gifenc` and `fflate` are MIT. All stickers and frames are original vector drawings made for this project.
