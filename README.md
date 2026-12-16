# The Nexora Experience

A cinematic, interactive 3D exhibition of every website delivered by **Nexora Digital LLC**.
Visitors look straight down a tunnel of real client websites, scroll to descend into a
360° circular gallery, land behind a lone figure on a glowing blue floor, and pull any
screen off the wall to explore the project.

Built with React, TypeScript, Three.js, React Three Fiber, Drei, React Three Postprocessing,
GSAP + ScrollTrigger, Playwright and Sharp. Deploys to Vercel as a static site.

## Run it

```bash
npm install
npm run dev        # http://localhost:5173/experience
npm run build      # typecheck + production build into dist/
npm run preview    # serve the production build
```

## Routes

| Route | What it is |
| --- | --- |
| `/experience` | The 3D exhibition (intro → aerial → descent → gallery) |
| `/experience/project/:slug` | Shareable link that opens the 3D gallery with that project selected |
| `/experience/index` | Pinterest-style Project Index (masonry, filters, save/share) |
| `/experience/index/:slug` | Project Index with a project's detail panel open |
| `/experience/showreel` | 30-second autoplay showreel (`?format=vertical` for 9:16, `?clean=1` hides controls for recording) |

`/` redirects to `/experience` in this standalone repo.

## Controls

- **Desktop:** mouse wheel descends (scroll back up to reverse), click-drag rotates, hover previews, click selects, double-click opens the expanded preview, ← / → move between projects, Esc closes.
- **Mobile:** swipe up to descend, swipe sideways to rotate, tap to select, swipe sideways between open projects, pinch to zoom in the expanded preview.
- Sound is off by default (synthesized ambience, no audio files). `prefers-reduced-motion` is respected. Devices without WebGL get the Project Index automatically.

## Adding or updating a client website

1. Add the project to **`src/data/projects.json`** (the single source of truth): id/slug, name, url, category, filter ids, location, description, services, completion date, featured, published, brand color, and optional `capturePaths` (extra pages like `/menu` to screenshot).
2. Capture real screenshots:
   ```bash
   npx playwright install chromium   # first time on a machine
   npm run capture-projects          # all published projects
   npm run capture-projects -- one-west-kitchen   # just one
   ```
   This saves desktop (1920×1080), mobile (390×844), full-page and extra-page captures to `.captures/<slug>/`, converts them to WebP in `public/portfolio/<slug>/`, updates `src/data/portfolio-manifest.json`, and lists anything it could not capture.
3. Regenerate Pinterest images: `npm run pinterest`
4. Commit and push. The gallery layout, project count, numbering and Project Index all update automatically. The layout scales from 14 to 100+ projects (more screens per row and more rows).

**Manual screenshot replacement:** drop `desktop.png` (and optionally `mobile.png`, `full.png`, `section-1.png`…) into `.captures/<slug>/` and run `npm run process-images`.

The screenshots included now are desktop hero captures of all 14 live sites. Running `npm run capture-projects` on your machine adds mobile, full-page and inner-page captures. Full-page captures make the floating preview scroll the real site and unlock tall cards in the Project Index. Mobile captures add a phone mockup to the Pinterest images.

## The human figure

A realistically proportioned, built-in figure in a long dark coat is used by default (breathing, idle sway, turns toward hovered/selected screens, casts a shadow, blue/orange rim light). To use a rigged character instead, place a **licensed** GLB at `public/models/figure.glb` (for example a Mixamo character exported with an idle animation). It is detected automatically, scaled to 1.8 m, darkened to a silhouette, and its idle clip plays.

## Pinterest assets

`npm run pinterest` writes a 1000×1500 image per project to `public/pinterest/` plus `src/data/pinterest.json` (title, description, alt text, destination URL). Save and Share buttons live in the Project Index and project details. Set `PUBLIC_ORIGIN=https://your-domain` when generating so destination URLs point at production.

## Links and branding

Edit `src/config.ts`: contact form (`/contact`), consultation booking (cal.com), home URL, brand colors. The Nexora mark in `public/brand/nexora-mark.png` was cut from the live site header. Replace it with the original vector from the main site repo for the sharpest result.

## Adding to the main Nexora website

`integration/ExploreIn3DButton.tsx` is a drop-in "Explore in 3D" button for the homepage and Delivered Projects page. Two options:

- **Separate deployment (simplest):** deploy this repo on Vercel and point the button at it, or add a Vercel rewrite on the main site from `/experience/:path*` to this deployment.
- **Merge into the main app:** copy `src/experience`, `src/index`, `src/data`, `scripts`, `public/portfolio`, `public/pinterest`, `public/brand`, then add the routes from `src/App.tsx`. The existing homepage, navigation, forms and SEO are untouched either way.

## Deploying to Vercel

Import the repo in Vercel (framework preset: Vite). `vercel.json` adds SPA rewrites and cache headers. Review the preview URL before promoting to production.

## Performance notes

- Gallery textures are 768×480 WebP tiles (~3 MB total). The selected project loads its 1600px capture on demand. Live sites are never loaded in iframes.
- Desktop: reflective floor, shadows, volumetric spotlight, ambient occlusion (N8AO), depth of field, bloom, film grain, vignette.
- Mobile: lighter floor, no shadows/AO/DOF, fewer dust particles, capped pixel ratio, wider portrait field of view.
