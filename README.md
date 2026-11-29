# 5AM Media Group portfolio

A lightweight, single-page creative portfolio built with HTML, CSS, JavaScript, and a focused Three.js hero scene. The three projects are **illustrative concepts**, not client case studies.

## Preview locally

Serve the folder with any static web server (for example, `python -m http.server 8000`) and open `http://localhost:8000`. ES modules need an HTTP server for local preview.

## Deploy to Vercel

Import this repository in Vercel. Choose **Other** as the framework preset, leave the build command empty, and use the repository root (`.`) as the output directory. No dependencies or build step are required.

## Before sharing publicly

- Replace the provisional contact address in `index.html` with your real email.
- Replace the illustrative projects and copy with approved work and brand content as needed.

The hero loads a local, pinned copy of Three.js 0.187.0 only on larger screens when motion is allowed. Its license is in `vendor/three/LICENSE`. A CSS version remains visible if WebGL cannot load. The animation pauses when the hero is offscreen or the tab is hidden. The page respects reduced-motion settings and supports keyboard navigation.
