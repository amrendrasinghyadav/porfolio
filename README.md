# Amrendra Singh — Product Design Portfolio

A Next.js App Router portfolio with an interactive homepage, four case studies, an About page and a draggable Playground.

## Development

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Run `npm run lint` for ESLint, `npx tsc --noEmit` for TypeScript, and `npm run build` to create a production build. Run `npm start` after building to serve it.

## Routes

- `/` — homepage hero, Selected Work carousel, testimonials and editorial footer.
- `/work` — work landing page with the project-card layout.
- `/work/[slug]` — the four case study detail pages.
- `/about` — introduction and interactive whiteboard.
- `/playground` — draggable visual work and prototype.

## Project structure

- `app/work/projects.ts` holds shared project metadata; `app/work/[slug]/page.tsx` renders the case studies.
- `app/work/WorkLanding.tsx` composes the homepage and work landing page.
- `components/hero/` contains the homepage hero and interactive glass renderer.
- `components/SelectedWorkCarousel.tsx` and `components/viscose/` implement the WebGL carousel, animated thumbnails and fallbacks. Its entrance state lasts for the current document lifecycle.
- `components/CaseStudyRail.tsx`, `CaseStudyNav.tsx` and `LiquidNavGlass.tsx` provide case study navigation and glass effects.
- `components/AboutIntroduction.tsx`, `AboutWhiteboard.tsx`, `PlaygroundCanvas.tsx`, `EditorialTestimonials.tsx` and `EditorialFooter.tsx` implement the corresponding page sections.
- `app/typography.css`, `app/globals.css` and component CSS modules contain shared tokens and styles.
- `public/` contains the fonts, images, videos, GIFs and other media. Some assets are loaded dynamically; check runtime references before removing or renaming them.

The animated carousel uses GIF frames where supported and matching MP4 and static fallbacks. Keep the corresponding files together when replacing a thumbnail. The browser's reduced-motion preference and WebGL fallbacks are handled by the existing components.

Before publishing, run the checks above and review each route, responsive navigation, animations, media, case study controls and links in a browser.
