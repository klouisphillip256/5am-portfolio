# Implementation plan

## Repository assessment â€” 2026-11-30

- Existing stack: dependency-free HTML, CSS and JavaScript. One vendored Three.js 0.187.0 module drives a desktop-only scroll presentation; mobile and reduced-motion fall back to stacked HTML. Vercel is configured as a static site.
- Existing content: one homepage with hero, about, three named work items, four provisional service labels and contact. The README explicitly marks the contact address and copy as provisional. Three local WebP photographs exist under `assets/work/`; they are not currently displayed.
- Assets and gaps at the first assessment: no logo files, font files or video were found in the repository. The brand PDF was subsequently supplied at `D:\kalinzi\downloads\5am(BrandGuideline).pdf`, together with an extracted specification. Local Outfit and Jost fonts have since been added. Official logo and team photography remain unavailable. The two referenced Vercel pages could not be retrieved via the available web tool. The Uber design page was accessible for content structure, but browser interaction details could not be verified.
- Limitations: editable content is hardcoded in HTML; the WebGL presentation depends on fixed section selectors and an eight-beat timeline; no local editor, shared schema, content persistence, or tests exist. Rebuilding the current scene around the new hero would be fragile, so keep its source for reference while establishing a simpler content-driven path.

## Architecture decisions

1. Retain the existing static deployment model for this milestone. Use a Node build script to validate JSON content and generate crawlable HTML. This avoids a framework migration before the content and media contract is proven.
2. Keep Studio local only: a separate Node HTTP server bound to `127.0.0.1`, writing validated files atomically. It is never part of `dist/` or the public deployment.
3. Use stable media IDs and one media registry. Hero scenes refer to IDs, so swapping a file or changing an assignment needs no component edit.
4. Preserve the existing work photographs and copy as source material. The three images serve as clearly tracked provisional hero images until approved scene photography is supplied. Do not treat them as photographs of 5AM staff.
5. Apply the supplied 2026 brand specification: locally hosted Outfit/Jost, official core colours, and provisional `#D9DCE1` grey. The alternate `#D9DDE2` printed value is documented for brand-owner resolution. Keep a clearly labelled text logo placeholder until approved artwork arrives.

## Milestones

| Phase | Scope | Status |
| --- | --- | --- |
| 00 | Assessment, architecture, shared content contract, website and Studio shells | Implemented; official logo asset pending |
| 01 | Media registry, local import, assignment, persistence, placeholder report | Implemented for Hero, About and Clients; wider media controls pending |
| 02 | Three-scene scroll hero and matching Studio controls | Implemented; photography approval pending |
| 03 | About split editorial section and Studio editor | Implemented; approved people photography pending |
| 04 | Client management and continuous gallery | Implemented; client media approval pending |
| 05 | Capabilities homepage, five service pages and Studio editor | Implemented; copy and photography approval pending |
| 06 | Selected Projects portfolio, detail pages and Studio editor | Implemented; project content and photography approval pending |
| 07 | Vision editorial scroll scenes and Studio editor | Implemented; scene photography approval pending |
| 08 | Team carousel and Studio editor | Implemented; real team information and portraits pending |
| 09 | Contact and its editor | Partial checkpoint; not ready for deployment |
| 10â€“12 | SEO/performance, publishing, reports/handover | Planned |

No deployment, merge or destructive repository operation is authorized. The owner authorized pushing this feature-branch checkpoint on 2026-12-02.

Phase 09 has an in-progress Contact/footer content model, validation, public markup and local save endpoint. There is no Contact Studio editor yet, the new footer and CTA lack component styling, detail pages do not render the footer, and contact details remain unverified. These gaps must be resolved before considering Phase 09 complete or publishing it.

## Phase 04 media status

The two owner-supplied Google Photos galleries and the Masheda Aquafeeds gallery were inaccessible through the available web tool. Their images were not imported. Existing repository photographs are associated with the three named portfolio clients and marked provisional. Masheda Aquafeeds is a separate, hidden client record with no photographs. The two unidentified galleries have no client records.

## Phase 05 status

The five categories match the supplied brand guideline. No approved detailed descriptions were available in the existing website, so the five supplied introductory descriptions are stored with `approved: false`. Each service has a direct static route generated from one template, but draft pages carry `noindex,follow` and are excluded from the sitemap. The homepage list follows Clients and precedes Selected Work. Service photography uses labelled lightweight SVG placeholders until authorised assets are supplied. The production domain is unset; canonical URLs and the sitemap become available when it is configured. Project associations are now managed by the Phase 06 project records.

## Phase 06 status

Selected Projects now uses a scroll-driven sticky viewport with depth, scale and caption changes, and stacked cards for mobile, reduced motion and no JavaScript. Three labelled draft samples use existing portfolio photographs; direct pages remain `noindex,follow`. The Masheda Aquafeeds Factory Groundbreaking project is hidden with a generic placeholder. Project links to clients and services are validated, and eligible approved projects appear on service pages. Studio edits projects and portfolio motion and imports scoped images. Browser checks confirmed forward/reverse progress, sticky release, captions, direct URLs, responsive fallback and no console errors. Project copy, dates and photography still need approval.


## Phase 07 status

Vision now follows Selected Projects with three scroll-driven visual scenes and a distinct editorial layout. The full official Purpose and both Vision statements are displayed verbatim and protected by validation; Studio edits only presentation copy, scene media and motion. Three geometric scene placeholders remain labelled until approved photography is available. Browser checks confirmed forward/reverse scene selection, mobile/reduced/no-JavaScript layouts, visible official statements, intact earlier sections and no console errors. Vision Studio save/import and restart checks passed.

## Phase 08 status

Team now follows Vision as a continuous portrait carousel using the shared measured-loop logic from Clients. Studio manages profiles, portrait imports, ordering, leadership priority, approval and carousel settings. Four geometric development profiles are visibly labelled and do not represent real staff. Empty and single-member states are supported. Chrome verified seamless set measurements, movement, explicit pause/resume, hover and focus pausing, mobile manual browsing, reduced motion, no horizontal overflow, and the Clients regression.

## Batch 06-08 verification and handoff

The final content suite passed 16/16 tests. Public build generated five service pages, three visible draft project pages, and all homepage sections. Studio smoke checks passed for the existing foundation plus Projects, Vision and Team; restart checks confirmed persistence. Browser QA passed for Hero, About, Clients, Capabilities, Projects, Vision and Team, with direct links returning 200 and no broken loaded images or JavaScript exceptions. `npm audit --omit=dev --audit-level=low` reported zero vulnerabilities using Node's system CA trust store. Phase 09 can begin with Contact; approved service/project copy, vision photography, team identities and portraits, logo artwork and production domain remain outstanding. No deployment or push was performed.

The Studio media report currently lists 18 placeholder or provisional assets, zero missing files and zero unused registry assets. This inventory includes existing work photographs marked provisional and the geometric service, project, Vision and Team placeholders; it is a handoff checklist for the future Reports module, not an approval claim.
