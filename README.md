# 5AM Media Group

This repository contains the public 5AM website and **5AM Studio**, a local developer editor. The current implementation covers the shared foundation, media library, three-scene hero, About section, client gallery, homepage capabilities, five service pages, Selected Projects, Vision and Team. Later website sections and editors remain tracked in [the implementation plan](docs/IMPLEMENTATION_PLAN.md).

## Requirements

- Node.js 20 or newer
- npm

## Start locally

```powershell
npm ci
npm test
npm run build
npm run studio
```

Open `http://127.0.0.1:4174` for Studio and its website preview. Studio binds only to localhost. Hero, About, client, service, project, vision and team edits plus media imports update repository files and rebuild the preview. With Studio open, run `node scripts/smoke-studio.mjs`, `node scripts/smoke-projects.mjs`, `node scripts/smoke-vision.mjs` and `node scripts/smoke-team.mjs` for API checks. `node scripts/restart-studio-smoke.mjs` checks saved content across a server restart. On a Windows machine with Chrome, `node scripts/browser-qa.mjs` checks all homepage sections, direct pages, responsive layouts and reduced motion.

For public static hosting, deploy only `dist/` after `npm run build`. `vercel.json` configures this output. No deployment or push has been performed.

## Current review items

- The 2026 brand specification has been supplied and applied. `#D9DCE1` light grey remains provisional because the detailed palette page also prints `#D9DDE2`; see [brand guidelines](docs/BRAND_GUIDELINES.md).
- The official logo artwork and About people photography are unavailable. The text logo and About image placeholders are clearly marked until approved assets arrive.
- The three initial hero images are existing repository WebP files, marked provisional in the media registry. Replace them through Studio; media approval controls remain pending before public release.
- The three initial client gallery photographs also come from the existing repository and remain provisional. Two supplied galleries have no verified client identity; the named Masheda Aquafeeds gallery is represented by a hidden record until approved photos are imported.
- The five capability names come from the brand guideline. Their supplied short descriptions remain provisional and detailed copy is absent. Service images are labelled placeholders until authorised photography is supplied. All five pages currently carry `noindex,follow`; no production domain is configured. See [service SEO guidance](docs/SEO_GUIDE.md).
- The three existing work photographs support clearly labelled draft project demonstrations. The Masheda Aquafeeds Factory Groundbreaking record is hidden with a generic placeholder. Project descriptions, dates and approval still need verified source material.
- The Vision scenes use three labelled geometric photography placeholders. Both official Vision sentences and the official Purpose are protected and rendered in full; only visual scene presentation is editable.
- The four Team profiles are labelled non-person development placeholders. Verified names, roles, leadership information and professional portraits are still required.
- The former homepage and Three.js presentation remain at the repository root as source reference. The generated public site lives in `dist/`.
- Contact details, detailed service claims and team profiles need approved source material before publication.

See [Studio guide](docs/STUDIO_GUIDE.md), [architecture](docs/ARCHITECTURE.md), and [media management](docs/MEDIA_MANAGEMENT.md).
