# Syed Zain, portfolio

A scroll-driven portfolio. One slab stays on screen from the first second to the last: it splits into interface, logic, API and data, becomes the projects, turns through the work history and locks back together.

Next.js, TypeScript and one small hand-written WebGL2 canvas. No 3D or animation library.

## Run it

```bash
npm install
npm run dev
```

`npm run build` makes the production site. It deploys to Vercel with no settings.

## Change things

| What | Where |
| --- | --- |
| Words, links, projects, testimonials | `lib/content.ts` |
| Resume | replace `public/Syed-Zainul-Abidin-Resume.pdf` |
| When things happen | `lib/timeline.ts` |
| Where the slab sits on phones and desktops | `lib/layout.ts` |
| The motion itself | `lib/engine.ts` |
| The slab's material and light | `lib/slab.ts` |
| What is drawn on the slab | `lib/faces.ts` |
| The thank you scene | `lib/thanks.ts` |
| Drawings in the projects | `components/Art.tsx` |
| Search and share details | `app/layout.tsx`, `app/sitemap.ts`, `app/robots.ts` |
| Tab icon | `app/icon.svg` (also saved as `favicon.ico`, `apple-icon.png` and `public/icon-*.png`) |
| Installed app: name, icons, shortcuts | `app/manifest.ts`, `public/icon-full-*.png` for Android |
| Opening without a connection | `public/sw.js`, `components/Offline.tsx` |
| Link preview picture | `app/opengraph-image.jpg` and `app/twitter-image.jpg` |

## Contact form

Every message goes to three places from `app/api/contact/route.ts`: email (Resend), Firestore (`contactMessages`) and a Telegram alert. One arriving is enough for the visitor to see "sent".

Set these in Vercel, then redeploy. Never put them in this repo.

| Name | Value |
| --- | --- |
| `RESEND_API_KEY` | from resend.com, on the account that owns the inbox address |
| `TELEGRAM_BOT_TOKEN` | from BotFather |
| `TELEGRAM_CHAT_ID` | the chat that gets the alerts |

To see which of the three worked, open the site with `?check` in the address (`/?check#contact`) and send yourself a message.

## How it works

- Native scroll, never hijacked. Scroll position sets the time, and one `requestAnimationFrame` loop follows it with light smoothing. The loop sleeps when nothing moves or the tab is hidden.
- The slab is one canvas. Page elements on top only change `transform` and `opacity`, and each scene is painted before it is needed. If a phone falls behind, the canvas resolution drops a little instead of the frame rate.
- Phones get a layout 390 wide whose height follows the screen. Landscape screens get a 1440 x 900 layout scaled to fit.
- With reduced motion on, scrolling steps between composed stills.
