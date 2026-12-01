# Shared content contract

`content/site.json` is validated by `lib/content.mjs` before builds and Studio writes. The public website and Studio read the same record. Stable media IDs connect Hero, About and Work to registry entries. The official hero statements and two vision statements are protected in validation; About copy is editable by the local developer.

About has a heading, official overview and purpose, a 2–20 second slide interval, a 0.2–3 second fade and 1–12 ordered slides. Each slide has a stable ID, media ID, photo role and focal X/Y. The registry stores one alternative text value per media asset, so reusing an asset shares that text. Placeholder and approval flags remain visible in reports.

Clients live in `clients[]` with stable ID, unique URL slug, display name, optional description, logo and website, visibility, placeholder/approval flags, display order, photo associations and reserved project IDs. Each photo has its own stable ID, media reference, gallery visibility and focal point. `clientGallery` validates section visibility, 1–2 rows, 15–120 pixels/second speed, first-row direction, 260–680 px photo width, 0.75–2 aspect ratio, 8–80 px gap, caption visibility and hover pause. Studio saves validated content atomically; deleting a client record never deletes shared media files.

## Services and capabilities

`services[]` stores stable IDs, unique URL slugs, title, required short description, optional detailed description, hero and homepage media IDs, up to 20 additional gallery media IDs, up to 10 optional sections (`id`, `heading`, `body`, optional `mediaId`), reserved `relatedProjectIds`, unique display order, visibility, approval status, focal X/Y and unique SEO title plus description and optional social media ID. At most 50 service records are allowed. Media IDs must exist in the shared registry. Sections and SEO fields are rendered as escaped HTML. The homepage only lists visible services; direct service routes are generated for visible records. Draft visible pages carry `noindex,follow`.

`capabilities.transition` controls homepage reveal timing from 0.1 to 0.8 seconds. `seo.siteUrl` is null until a verified HTTPS production origin is set. Only then are canonical URLs and a sitemap generated; the sitemap includes approved visible services and eligible projects. Existing client and service media stay in the registry when a content record is removed. `relatedProjectIds` is validated against the project registry.

## Projects and portfolio

`projects[]` contains stable ID, unique URL slug, title, `clientId`, `serviceIds`, optional short and detailed descriptions, category and completion date, cover media, ordered gallery media, optional video references, featured status, order, visibility, approval, focal X/Y, and page SEO. Client and service records are referenced by ID; their reciprocal project ID arrays are validated against the project list. A client can have multiple projects, and a project can link multiple services. Invalid relationships and missing media are rejected. The hidden Masheda Aquafeeds Factory Groundbreaking record has no invented date or project description.

`portfolio` controls section visibility, foreground scale, photograph width and aspect ratio, perspective, scroll distance, depth spacing, transition range, foreground fade, and caption transition. These are validated before the build and saved through Studio. Public featured projects require visible projects and visible clients. Only approved projects with approved visible clients enter indexing and eligible related-project lists; draft pages carry `noindex,follow`.

## Vision scenes

`vision.statements` holds the two exact official vision sentences and is protected by validation. `about.purpose` holds the exact official purpose sentence and is protected as well. Visual presentation fields are separate: `vision.heading`, section `visible`/`approved` flags, `scrollDistance`, `transitionRange`, `imageWidth`, and 1-12 ordered scenes with stable ID, headline, optional supporting text, media ID, focal X/Y and scene visibility. Headline fragments are presentation copy; the complete official statements remain available in the public HTML. Placeholder scenes remain visibly provisional until approved photographs are provided.

## Team and carousel

`teamMembers[]` supports up to 100 profiles with stable unique ID and order, name, role, optional department and biography, portrait media ID and focal X/Y, up to five professional links (`label`, HTTPS `url`, `approved`), leadership priority, visibility, content approval and placeholder flags. Media references and link safety are validated. The initial four records are non-person development placeholders; they make no claim about actual staff or leadership.

`teamCarousel` validates section visibility, speed (10-80 pixels/second), left/right direction, portrait width (260-520 px), width-to-height ratio (0.6-1.2), spacing (12-100 px), leadership-first ordering and hover pause. Empty and single-member public states are supported. Only approved links on approved, non-placeholder profiles appear publicly.
