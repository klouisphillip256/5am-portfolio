# Service page SEO

Each visible service generates a crawlable `/services/<slug>/` page with its own title, meta description, heading, Open Graph title and description, image alternative text, and links to the homepage and other services. An optional social image adds `og:image`. The homepage links to every visible service.

The five initial descriptions are provisional. Their pages are visible for review but include `noindex,follow` and are excluded from the sitemap. Hidden services do not generate a page or homepage entry. Approve a service in Studio only after its copy and imagery have been reviewed.

The production URL starts unset. Enter the verified HTTPS origin in Studio's Capabilities settings when known. The build then emits canonical URLs, absolute Open Graph URLs and `dist/sitemap.xml`, listing the homepage and approved visible services. `robots.txt` links to the sitemap once the origin is configured. Do not use a preview or invented domain as the production URL.

Run `npm run build`, inspect a direct service URL in Studio, and confirm the generated title, description, canonical, social image and sitemap before publication. No publishing is automated by Studio.

## Project pages

Visible projects with visible associated clients generate `/work/<slug>/` pages. Their SEO title, description and optional social image come from the project record. Draft projects and projects linked to unapproved clients carry `noindex,follow`; hidden projects or projects linked to hidden clients do not generate public pages. Only approved projects linked to approved visible clients enter the sitemap and eligible related-project lists on service pages. The project and client must be reviewed together before making a project indexable.

## Team profiles

Team profiles appear only in the homepage section; they do not have dedicated indexable pages. The four seed records are labelled development placeholders. Professional links render only when both the link and the non-placeholder member profile are approved. Replace placeholder names, roles and portraits with verified information before treating the Team section as final production content.
