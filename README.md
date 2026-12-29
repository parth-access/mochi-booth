# mochi booth

**Everyone squish in.** A free photobooth that runs in your browser. Pose, flash, decorate, then post it or print it at real size.

- Free, no sign-up, no watermark
- Photos stay on the device: no uploads, no cookies. The site keeps two anonymous daily totals, visits and saved strips
- Built for phones first (iPhone Safari, Android Chrome), and works on laptops

> To rename it, change `src/config.ts` and the `<title>`/meta tags in `index.html`.

| Home | Camera | Decorate | Save |
|---|---|---|---|
| ![home](docs/screenshots/phone-home.png) | ![booth](docs/screenshots/phone-booth.png) | ![studio](docs/screenshots/phone-studio.png) | ![save](docs/screenshots/phone-save.png) |

Laptop:

![laptop studio](docs/screenshots/laptop-studio.png)

---

## Features

- **Booth:** 3/5/10 s countdown, and the whole screen turns white as the flash. Live looks before you shoot, a steady screen light for dark rooms, pose ideas, front/back camera, and upload as a fallback.
- **Extra shots:** take 2 or 4 more than the paper holds, then pick your favourites in printing order. The rest stay as spares.
- **7 papers:** classic strip (4), mini strip (3), sideways strip (3), grid (4), six pack (6), duo (2) and polaroid (1).
- **Decorate:** 14 frames plus one you build from two colours and a pattern, 12 looks, 42 stickers plus your own words and pictures, four drawing pens, captions in 6 letterings, undo/redo, and "Surprise me".
- **Photos:** retake, reorder, swap or reframe any single photo.
- **Save:** HD PNG, story (1080×1920), moving story (video), moving strip (GIF), flipbook GIF, 4×6 sheet with two strips and a cut line, exact 2×6 at 300 DPI, single photos, and direct print. Phones get the native share sheet.
- **Shelf:** optionally keep finished strips in this browser (IndexedDB). Off unless you tap it, and never sent anywhere.

Design system: [`DESIGN.md`](DESIGN.md) · product facts: [`PRODUCT.md`](PRODUCT.md) · original spec: [`docs/spec.md`](docs/spec.md) · research: [`docs/research.md`](docs/research.md) · review log: [`docs/review-log.md`](docs/review-log.md) · before launch: [`docs/device-checklist.md`](docs/device-checklist.md) (10 min on a real iPhone + Android)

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
                   # and `npx playwright install chromium` once); writes screenshots to qa-out/
```

---

## Deploy for free

It's a static site (`dist/`), so any static host works. Only the visitor counts need Cloudflare Pages (see below); elsewhere they quietly do nothing. **Supabase is not used**, because nothing needs a database or storage.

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

### Visitor counts

`/admin` shows visits and how many of them saved a strip. `functions/api/count.ts` adds one to a daily total in a Cloudflare D1 database (`wrangler.toml`), and `functions/admin.ts` draws the page. Only totals are stored: no addresses, devices, ids or cookies.

- Set or change the password, then redeploy for it to take effect: `npx wrangler pages secret put ADMIN_PASSWORD --project-name mochibooth`. Make it long, since nothing limits guesses.
- Sign in with any user name and that password. Opening `/admin` also stops that browser from being counted.
- Counted as saved: strip, story, moving, flipbook and print files. Not counted: loose photos, the shelf and Print now.
- Database changes go in `migrations/`: `npx wrangler d1 migrations apply mochibooth-counts --remote`.
- Try it locally: `npm run build`, `npx wrangler d1 migrations apply mochibooth-counts --local`, then `npx wrangler pages dev --binding ADMIN_PASSWORD=test`.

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

`public/og.png` is the picture that shows up when someone pastes the link into iMessage, WhatsApp or Instagram DMs. Those apps need a full `https://` address. On Cloudflare Pages it defaults to `https://mochibooth.pages.dev` (set in `vite.config.ts`); set `SITE_URL` as shown above to override it. Vercel and Netlify supply the site address automatically at build time. When you add a custom domain, set an environment variable `SITE_URL=https://yourdomain.com` in the host's project settings and redeploy, so previews use that domain.

---

## Project structure

```
src/
  config.ts              brand name (change here)
  App.tsx                screen flow: home, booth, pick, studio
  icons.ts               the icons in use (Phosphor)
  components/
    Room.tsx             first screen: the dark room and the flash
    Home.tsx             papers, frames, shelf, footer
    Booth.tsx            camera, countdown, flash, settings, permission states
    Pick.tsx             choose the best when you took extra shots
    Studio.tsx           decorating tabs
    StickerLayer.tsx     drag / pinch / rotate stickers
    DrawLayer.tsx        pens
    Reframe.tsx          choose what a photo's crop keeps
    SaveSheet.tsx        exports, share, print, shelf
  lib/
    mochi.ts             the characters, drawn as SVG
    layouts.ts           paper geometry at 300 DPI
    themes.ts            frames (procedural canvas drawing)
    stickers.ts          stickers, die-cut rendering, custom stickers
    doodle.ts            pen strokes
    filters.ts           looks, pixel by pixel (iOS-safe, no ctx.filter)
    render.ts            composes the final image, story and moving frames
    export.ts            PNG DPI metadata, share/download, GIF, video, ZIP
    shelf.ts             strips kept on this device
    camera.ts            getUserMedia hook with clear error states
    fx.ts                synthesized sounds, haptics, pose ideas
scripts/qa.mjs           end-to-end check with a fake camera
scripts/brand.mjs        regenerates favicon, app icons and og.png
docs/                    research, spec, review log, screenshots
```

## Adding a frame or sticker

- **Frame:** add an object to `THEMES` in `src/lib/themes.ts`. You need a `bg()` painter, a photo style, an ink colour, a font, and optional `deco` stickers or an `after()` painter. Units are print pixels at 300 DPI.
- **Sticker:** add an SVG (viewBox `0 0 100 100`) to `SVG`, or a word sticker to `WORDS`, in `src/lib/stickers.ts`. The white die-cut outline is added automatically.

## Licences

Code by Parth. Fonts via @fontsource are under the SIL Open Font License (Mochiy Pop One, M PLUS Rounded 1c, Fredoka, Instrument Serif, Caveat, Pacifico, VT323). `gifenc`, `fflate` and Phosphor Icons are MIT. All characters, stickers and frames are original vector drawings made for this project.
