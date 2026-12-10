# ChatWrapped — Your WhatsApp. Wrapped.

**Tagline:** Your Chats. Your Year. Your Device.  
**Built by:** Koshik Mehta ([@koshik.ai](https://www.instagram.com/koshik.ai/))

ChatWrapped is a privacy-first, 100% browser-only Next.js application that transforms exported WhatsApp individual and group conversations into an animated, story-driven yearly recap with downloadable Instagram Story cards.

## Privacy Guarantees

- **Zero server uploads:** Chat `.txt` and `.zip` files are read locally using the browser File API and parsed inside a client-side Web Worker.
- **No persistent storage:** Parsed messages and analytics live only in volatile React/browser memory — never in `localStorage`, `sessionStorage`, `IndexedDB`, or cookies.
- **No trackers or external APIs:** All fonts (`@fontsource/*`), icons, and canvas rendering assets are bundled locally. A restrictive Content Security Policy (`connect-src 'self'`) prevents outbound requests.
- **Works offline:** Once loaded, disconnect Wi-Fi or mobile data and the full parsing, story player, and PNG export workflow continues working locally.

## Analytics Methodology

- **System message exclusion:** Encryption notices, call entries, and group administrative notices are excluded from message counts, word statistics, and leaderboards.
- **Reply speed:** Measured from one participant's message to the other participant's first reply, excluding gaps longer than the configurable cutoff (default 6 hours) so overnight breaks are not treated as slow replies.
- **Conversation sessions:** A new session begins after `>= 6` hours (configurable) of inactivity.
- **Language & emojis:** Supports English, Devanagari Hindi, and Roman Hindi (Hinglish) using Unicode-aware tokenization and `Intl.Segmenter` grapheme emoji extraction.
- **Group awards:** Minimum activity thresholds avoid awarding sparse participants unfairly, and ties are displayed transparently.

## Development

```bash
npm install
npm run dev
```

## Testing & Verification

```bash
# Unit & analytics tests (Vitest)
npm test

# Production static export build (outputs ./out)
npm run build

# End-to-end browser verification (Playwright)
npm run test:e2e
```

## Deployment (Vercel Static Export)

`next.config.ts` is configured with `output: "export"` and `images: { unoptimized: true }`, producing a pure static bundle in `out/`. `vercel.json` configures strict CSP, `Referrer-Policy: no-referrer`, and `X-Content-Type-Options: nosniff` headers.

---
*Disclaimer: ChatWrapped is an independent project and is not affiliated with WhatsApp, Meta, or Spotify.*
