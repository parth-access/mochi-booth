import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import basicSsl from '@vitejs/plugin-basic-ssl'
import { defineConfig, type Plugin } from 'vite'

// `npm run dev:phone` serves over https on your Wi-Fi so you can test the camera on a real phone
// (phones only allow camera access on https or localhost).
const phone = process.env.PHONE === '1'

// Link previews (iMessage, WhatsApp, Instagram DMs) need og:image to be a full https URL.
// SITE_URL wins if set; otherwise use what Vercel / Netlify / Cloudflare Pages provide at build time.
function siteUrl(): Plugin {
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL
  // Cloudflare's CF_PAGES_URL is a per-deploy address (e.g. f8b5ecb6.mochibooth.pages.dev), so
  // fall back to the production address instead. SITE_URL still wins, e.g. for a custom domain.
  const url = (process.env.SITE_URL || (vercel ? `https://${vercel}` : '') || process.env.URL || 'https://mochibooth.pages.dev').replace(/\/$/, '')
  return { name: 'site-url', transformIndexHtml: (html) => html.replaceAll('%SITE_URL%', url) }
}

export default defineConfig({
  plugins: [react(), tailwindcss(), siteUrl(), ...(phone ? [basicSsl()] : [])],
  server: phone ? { host: true } : undefined,
})
