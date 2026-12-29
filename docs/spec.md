> The look and feature list below describe the first version. The visual design is superseded by [`DESIGN.md`](../DESIGN.md), and the current feature list is in the [`README`](../README.md).

# Spec & design direction

Working name in the code: **mochi booth**. It's one constant in `src/config.ts` plus `index.html`, so renaming is a 2-minute job.

## 1. Product in one line
A free photobooth that runs in the browser. You do the full booth ritual (countdown → flash → pose → strip), decorate the result in a Pinterest-y style, and save it in HD or print-ready. No sign-up, no watermark, and nothing is uploaded.

## 2. Features

### Must-have (all built in v1)
| Area | What | Why (research) |
|---|---|---|
| Camera | Front/back camera, mirrored live preview, 3/5/10 s timer, auto-shoot N photos in a row, big bouncy countdown, white flash, shutter sound (mutable), haptic tick on Android | the ritual is the product |
| Permissions | Friendly screens for *blocked*, *no camera*, *camera busy*, *not https*, and *unsupported*, with step-by-step fixes for iPhone, Android and desktop, plus **upload from gallery** as a fallback everywhere | iOS Safari permission bugs |
| Layouts | Classic strip ×4 (2×6"), mini strip ×3 (2×6"), grid ×4 (4×6"), polaroid ×1 | the formats people print and post |
| Retake | Retake any single photo, retake all, reorder photos, swap one for a gallery photo | a top competitor feature |
| Frames | 10 themes: Coquette, Cyber Angel (Y2K), Mochi Pop (kawaii), Disposable (film + orange date stamp), Scrapbook (washi tape), Cherry Picnic (gingham), Daydream (clouds), Clean Girl, Starry Night, Your Color | lead with coquette + Y2K |
| Filters | 8 filters: Natural, Peachy, Purikura, Disposable, B&W Film, Y2K, Vintage, Dreamy. All are pixel-level, so they look the same on iOS, where canvas `filter` isn't supported | — |
| Stickers | 22 die-cut vector stickers (bows, cherries, strawberries, sparkles, butterflies, disco ball…) and 10 word stickers ("core memory", "bestie ♡", "pookie"…). Drag, pinch or handle to resize and rotate, keyboard accessible | — |
| Text | Caption with quick picks, 5 fonts, date on/off with editable date, theme-matched styling | — |
| Mirror | Preview is mirrored; **saved photos are un-mirrored by default**, with a toggle | "text is backwards" complaint |
| Export | HD PNG (strip 1200×3600), Story 1080×1920, 4×6 print sheet (two strips + cut line), exact 2×6 at 300 DPI, GIF, original photos (ZIP on desktop, share sheet on phone), direct print with true 4×6 page size. PNGs carry real 300 DPI metadata | resolution and printing complaints |
| Save on phone | Native share sheet (→ "Save Image" to Photos or straight to IG), with download as the fallback | MMS and upload failures |
| Privacy | Everything runs on the device. No cookies. Only anonymous daily totals of visits and saved strips are counted. A warning before closing the tab with an unsaved strip | baseline expectation |

### Delightful details (built)
- Pose prompts for each shot ("finger hearts 🫰", "bunny ears on someone 🐰"), with shuffle. This fills the competitor gap for friend groups.
- A "developing" fade-in on the thumbnails, sparkle sound on finish, and a bouncy countdown.
- Synthesized sounds, so there are no audio files to load.
- Opt-in "♡ mochi booth" credit on the strip (**off by default**, no watermark).
- Keyboard: Space/Enter takes photos, Esc stops, arrow keys / +/- / [ ] edit stickers.
- Respects reduced-motion settings.

### Not now (and why)
- **Accounts, cloud gallery, public share links.** They break the privacy promise and need a backend. PicapicaBooth's public links are a trap.
- **Remote "long-distance" booth with friends on different phones.** Needs WebRTC and a signalling server (Supabase Realtime free tier could do it). This is the best v2 candidate.
- **AI background removal / beauty filters.** Heavy model downloads, and beauty filters go against the "real you" vibe.
- **Video boomerang (MP4).** GIF covers it for now.
- **Ads, paywalls, "pro" packs.**

## 3. Name ideas (Parth picks)
| Name | Vibe | Notes |
|---|---|---|
| **mochi booth** ⭐ recommended | soft, squishy, kawaii, instantly cute | Short, easy to say in any language, works as a handle (@mochibooth). Fits every theme, not just one trend. |
| bestie booth | friend groups, clear purpose | Very descriptive. Slightly generic. |
| pookie booth | peak Gen Z slang, viral | Fun, but slang dates fast. |
| cherry snaps | coquette / cherry-coded | Ties the brand to one aesthetic. |
| say cheesecake | playful pun | Memorable, but longer to type. |

Domain availability is **not checked** (no purchases on my side). Parth should search `.com` / `.app` / `.club` on any registrar. Hosting on `*.vercel.app` or `*.netlify.app` is free until then.

## 4. Visual identity
- **Palette:** cream `#FFF8F3` (canvas), blush `#FFE4EC`, petal `#FFC2D6`, bubblegum `#FF8FB1`, berry `#FF4F8B` (primary), cherry `#E0245E` (button depth), butter `#FFF1B5`, sky `#CDE7FF`, lilac `#E4D7FF`, mint `#C7F0D8`, cocoa `#3A2630` (ink).
- **Type (self-hosted, free):** *Instrument Serif italic* for editorial coquette headlines, *Fredoka* for rounded UI, *Caveat* for handwritten notes, *Pacifico* for retro script, *VT323* for the digicam date stamp.
- **Shapes:** pill buttons with a 4 px candy "press" shadow, 24–32 px radii, a dotted-paper page background, die-cut white sticker outlines with a soft shadow.
- **Motion:** bouncy pop for the countdown, float for the hero strips, develop-in for photos. All of it is disabled under reduced motion.
- **Tone of voice:** lowercase, warm, bestie energy, short. "say cheese, bestie ♡", "it's giving main character ✨", "camera is blocked 🥺". Error copy is always kind and always offers a next step.

## 5. Output formats
| Export | Size | DPI tag | Use |
|---|---|---|---|
| HD strip | 1200×3600 (strip) / 1800×2700 (grid) / 1800×2160 (polaroid) | 600 / 450 | posting, saving |
| Story | 1080×1920, tilted strip on a themed background | — | IG/TikTok stories |
| 4×6 print | 1200×1800 (two strips + dashed cut line) | 300 | photo labs, home printers |
| 2×6 print | 600×1800 | 300 | strip printers |
| GIF | 600 px wide, looping | — | fun / DMs |
| Originals | full camera resolution, JPEG 95 | — | "can't blow them up" complaint |

## 6. Tech
Vite + React 19 + TypeScript + Tailwind v4. All compositing is done on canvas by hand, with no server. Libraries: `gifenc` (GIF) and `fflate` (ZIP), both MIT. Fonts come from `@fontsource`, self-hosted, so no Google requests. There's no Supabase, because no feature needs storage.
