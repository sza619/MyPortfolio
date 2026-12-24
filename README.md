# Syed Zain, portfolio

A scroll-driven portfolio. One slab stays on screen from the first second to the last: it splits into interface, logic, API and data, becomes the projects, turns through the work history and locks back together.

Next.js, TypeScript and plain CSS 3D. No animation library, no WebGL.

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
| Drawings | `components/Art.tsx` |

## Add real screenshots

Each project has a slot. While it is empty the drawn interface plays alone. When you fill it, an extra beat opens and the light wipes the real screen in.

1. Put two images per project in `public/shots`:
   - phone, 740 x 1100 px, for example `queue-phone.png`
   - desktop, 1592 x 1452 px, for example `queue-desktop.png`
   - for `website` only, the image fills the page itself: phone 780 x 1600 px, desktop 1440 x 900 px
2. Fill in the entry in `lib/content.ts`:

```ts
queue: { phone: '/shots/queue-phone.png', desktop: '/shots/queue-desktop.png', alt: 'DocTrue patient queue' },
```

Images are cropped from the top. Use demo data only: no patient, client or payment details.

## How it works

- Native scroll, never hijacked. Scroll position sets the time, and one `requestAnimationFrame` loop follows it with light smoothing. The loop sleeps when nothing moves or the tab is hidden.
- Only `transform` and `opacity` change per frame.
- Phones get a layout 390 wide whose height follows the screen. Landscape screens get a 1440 x 900 layout scaled to fit.
- With reduced motion on, scrolling steps between composed stills.
