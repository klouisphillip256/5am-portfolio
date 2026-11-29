# 5AM Media Group portfolio

A lightweight, single-page creative portfolio built with HTML, CSS, JavaScript, and one Three.js scene for the visual layout. The work section currently presents the existing project names and descriptions without photos.

## Preview locally

Serve the folder with any static web server (for example, `python -m http.server 8000`) and open `http://localhost:8000`. ES modules need an HTTP server for local preview.

## Deploy to Vercel

Import this repository in Vercel. Choose **Other** as the framework preset, leave the build command empty, and use the repository root (`.`) as the output directory. No dependencies or build step are required.

## Before sharing publicly

- Replace the provisional contact address in `index.html` with your real email.
- Review project descriptions and copy against the final approved brand content.

The desktop visual layer loads a local, pinned copy of Three.js 0.187.0. One canvas renders the section surfaces, 3D sculptures, and service accents. Text and links remain semantic HTML above it. The HTML/CSS layout remains available on small screens, when reduced motion is requested, or if WebGL cannot load. Animation pauses when the tab is hidden. The license is in `vendor/three/LICENSE`.

The three work images remain as local WebP files in `assets/work/` for later use. They are not referenced by the current homepage.

On desktop with WebGL and standard motion enabled, native scrolling scrubs a pinned eight-beat presentation: hero, introduction, work overview, three projects, services, and contact. The same scroll position drives HTML fades and Three.js depth, rotation, camera, and scene transitions in both directions. Anchor links map to the corresponding beats. Mobile, reduced-motion, and WebGL fallback views use the original stacked layout.
