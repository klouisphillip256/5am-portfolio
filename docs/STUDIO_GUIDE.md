# Studio guide

Run `npm run studio` and open `http://127.0.0.1:4174`. Edit hero image assignments, focal X/Y (0–100), scroll distance (80–320 viewport percent) and transition duration (0.1–0.8 seconds). Save, then check the local preview. Changes persist in `content/site.json` across restarts. The three official statements and their order are protected.

Import accepts JPEG, PNG or WebP up to 8 MB and 40 megapixels. Studio converts imports to WebP, creates a thumbnail and records metadata. Review usage rights and image approval before publishing. Imported assets are not automatically assigned. The report lists provisional and unused media.

The About editor manages the heading, company overview, purpose, multiple image assignments, role labels, ordering, focal points, alternative text, slide duration and fade duration. Changes save to `content/site.json` and rebuild the preview. The initial text reflects the official 2026 company information. Imported assets can be selected in About after upload.

The Clients editor adds, edits, hides, reorders or removes client records. Client IDs remain stable when names change. Assign existing media, import client photographs or raster logos, reorder photographs, edit alt text and focal points, and choose which photos appear on the homepage. Imported files go under `public/media/clients/<client-id>/photos/` or `logos/`; removing a client record leaves media in the registry. A client with project associations cannot be removed. The gallery controls set section visibility, one or two rows, speed, direction, width, aspect ratio, spacing, captions and hover pause; every control affects the public build. Save and inspect the side-by-side preview.

The Capabilities editor adds, edits, hides, reorders and removes service records. Each record has a stable ID, URL slug, short and optional detailed copy, approval flag, homepage and page hero images, supporting gallery, optional content sections, focal point, social image and page SEO. The reveal duration and optional production URL are global settings. Saving validates the content, writes `content/site.json`, rebuilds `dist/` and refreshes the preview. The per-service Preview page button opens the saved direct URL in the preview pane; save edits first. Records linked to future projects cannot be removed.

Use the import control within a service to optimise a JPEG, PNG or WebP and add it to that service's gallery. Files go under `public/media/services/<service-slug>/`; shared media can instead be selected from the registry. Alternative text belongs to the media record, so changing it affects every use of that asset. Imported files remain provisional until rights and content are approved. The five initial service descriptions are editorial drafts and their images are labelled placeholders.

Contact and broader SEO controls remain scheduled alongside their public sections in the milestone plan. Service and project page SEO is available now.

## Selected Projects

The Projects editor manages project records and their scroll portfolio presentation. Add a project, choose an existing client and any associated services, then edit title, slug, optional short/detailed descriptions, category, completion date and video URLs. Set a cover image, gallery order, focal point, shared media alternative text, featured status, page visibility, content approval and individual SEO. Save before using Preview page. A hidden project has no public page; draft visible pages remain `noindex,follow`.

The portfolio settings control section visibility, foreground scale, base image width and aspect ratio, perspective, scroll distance, depth spacing, transition range, foreground fade and caption transitions. The public page uses the saved values. Importing within a project converts JPEG, PNG or WebP to an optimised WebP and thumbnail under `public/media/projects/<client-id>/<project-slug>/`, then assigns it to that project's gallery. Existing registry media can be reused. Client and service project associations are updated from the project records on save.

## Vision

The Vision editor displays the official Purpose and both official Vision statements as read-only text. Its editable controls manage the section heading, visibility and visual approval, scroll distance, transition range, photograph width, and ordered scenes. Each scene has a visual headline, optional supporting text, image, shared media alternative text, focal X/Y and visibility. Add, remove and reorder scenes, or import an optimised replacement photograph under `public/media/vision/`. Save to validate and rebuild the public preview. The full official statements remain on the public page independently of the visual sequence.

## Team

The Team editor adds, edits, reorders, hides and removes profiles. Manage name, role, optional department and biography, portrait, focal point, alternative text, leadership priority, visibility, content approval and placeholder status. Optional professional links need HTTPS and explicit approval; public links are shown only on approved, non-placeholder profiles. Portrait imports are optimised under `public/media/team/<member-id>/` and replace that member's portrait reference. The four initial profiles are clearly labelled development placeholders, not employee records.

Carousel settings control section visibility, movement speed and direction, portrait width and aspect ratio, spacing, leadership-first ordering and hover pause. Save to persist in `content/site.json` and rebuild the website preview. Preview Team from the Studio pane; one or no visible members use static fallbacks.
