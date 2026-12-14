# Plan: ndratris.com on headless WordPress

**Goal:** edit every piece of the site (hero, stats, services, projects, timeline, experience, toolkit, contact) in WordPress. The public site keeps today's design, speed, animations and SEO exactly as they are.

## 1. Recommended setup

| Part | Choice | Why |
|---|---|---|
| Content (backend) | WordPress at `cms.ndratris.com` | The editor you already know. Hidden from search, used only to write content |
| Data API | WPGraphQL + ACF (Advanced Custom Fields) + WPGraphQL for ACF | One query fetches the whole page. ACF gives clean fields per section |
| Website (frontend) | **Astro**, built as static HTML | Today's `index.html` moves over almost unchanged. It ships plain HTML with no framework JavaScript, which is best for SEO and AI crawlers |
| Hosting | **IDCloudHost**: WordPress on `cms.ndratris.com`, built site in `ndratris.com`'s `public_html` | One local provider and one bill. Indonesian servers and support |
| Build server | GitHub Actions (free for public repos) | Builds the Astro site, so the IDCloudHost plan doesn't need Node.js |
| Auto-publish | WordPress → GitHub (starts the deploy workflow) → Actions builds → uploads to IDCloudHost over SSH (rsync) or FTP | Press **Update** in WordPress and the live site rebuilds in about 1–2 minutes |
| CDN (optional, free) | Cloudflare in front of IDCloudHost, DNS proxy only | Keeps the site fast for Singapore, Hong Kong and wider APAC visitors, not just Indonesia |
| SEO fields | Rank Math or Yoast + WPGraphQL SEO add-on | Edit the title, description and share image in WordPress. Astro outputs them |

**Why not Next.js?** It works, but it adds a React runtime and server hosting that this one-page site doesn't need. Astro keeps the current HTML/CSS and the "no tracking, no bloat" setup. Next.js only makes sense if the site later becomes an app (logins, dashboards).

**IDCloudHost plan:** a WordPress or cPanel hosting plan that allows an add-on domain or subdomain is enough for both parts. Visitors only download the static files, and only the build talks to WordPress, so a small plan is fine. Check that the plan offers **SSH access** (fastest, safest uploads). If it doesn't, the deploy uses FTP instead. A Cloud VPS also works but means managing the server yourself.

**Files on IDCloudHost:**

```
ndratris.com      → public_html/              ← built Astro site (HTML, CSS, images), replaced on each deploy
cms.ndratris.com  → public_html/cms/ (or its own folder) ← WordPress
```

## 2. Content model in WordPress

| Site section | WordPress type | Fields |
|---|---|---|
| Hero | Options page "Home" | availability text, greeting, heading, lead text, buttons (label + link), photo |
| Client logos | Repeater on "Home" | name, logo image, display height |
| Stats | Repeater on "Home" | number, suffix (+), label, note |
| Services ("Here's how I can help") | Repeater on "Home" | number, title, description |
| Projects (work cards) | Custom post type `project` | title, tag, summary, background image, style (light / dark / accent), size (large / small), order |
| About cards (Gili, Lombok, Bali, Remote) | Repeater on "Home" | year, place, role, photo, color |
| About story | Fields on "Home" | pull quote, story paragraphs (rich text) |
| Experience | Custom post type `role` | dates, job title, company, description, order |
| Toolkit | Repeater on "Home" | tool name |
| Contact banner | Fields on "Home" | small heading, heading, text, email, LinkedIn URL |
| SEO and person facts | Rank Math + "Profile" options | used to build the JSON-LD, llms.txt and sitemap |

**Blog:** WordPress posts (`post`) become `/blog/` and `/blog/{slug}/`, using the static blog pages already on the site as the design. The RSS feed, sitemap and article structured data are generated from the posts.

**Contact form:** Contact Form 7 on the CMS, which the site posts to over CF7's REST API. See [contact-form-7.md](contact-form-7.md). The CF7 form ID becomes a field on the "Home" options page.

## 3. How the frontend is built

```
ndratris.com/
├─ src/
│  ├─ layouts/Base.astro        ← <head>: meta, OG, JSON-LD, fonts (from current index.html)
│  ├─ components/
│  │  ├─ Header.astro           ← shrinking floating header
│  │  ├─ Hero.astro  Stats.astro  Services.astro  Work.astro
│  │  ├─ About.astro  Experience.astro  Contact.astro  Footer.astro
│  ├─ lib/wp.ts                 ← one GraphQL query → typed data
│  ├─ pages/index.astro         ← assembles the sections
│  ├─ pages/sitemap.xml.ts  robots.txt.ts  llms.txt.ts   ← generated from WP data
│  └─ styles/site.css           ← current CSS, unchanged
├─ public/                      ← favicons, manifest, fallback images
└─ astro.config.mjs
```

- **Images:** downloaded from WordPress at build time and turned into resized WebP/AVIF by Astro's image pipeline. The site never depends on the WordPress server staying up.
- **Animations:** the scroll reveal, header shrink and count-up scripts move over as one small script.
- **Fallback:** if WordPress is unreachable during a build, the build fails and the last good version stays live. The site never goes blank.

## 4. Steps

| # | Step | Result |
|---|---|---|
| 1 | On IDCloudHost: point `ndratris.com` to the hosting, create the `cms` subdomain with free SSL (AutoSSL / Let's Encrypt), install WordPress there. Install WPGraphQL, ACF Pro, WPGraphQL for ACF and Rank Math. Block search indexing on it | Empty CMS ready |
| 2 | Create the field groups and post types from section 2. Export the ACF JSON into the repo | Content model under version control |
| 3 | Enter today's content (copy from the current site) | WordPress holds the real content |
| 4 | Create the Astro project and move the CSS and HTML into components | Site looks pixel-identical to today, still static |
| 5 | Connect components to the GraphQL query, one section at a time | Every section comes from WordPress |
| 6 | Generate the head tags, JSON-LD, sitemap, robots and llms.txt from WordPress data | SEO stays fully editable |
| 7 | Add a GitHub Actions workflow that builds the site and uploads it to IDCloudHost `public_html` (SSH key or FTP login stored as GitHub secrets, never in the repo). Add a few lines of PHP in WordPress that ping GitHub on publish | Publish in WordPress and the site updates by itself |
| 8 | Optionally switch DNS to Cloudflare (free) in front of IDCloudHost. Check Lighthouse, rich results and the share preview | Live |

## 5. Rough effort

- About **3 to 5 working days** for steps 1 to 8, mostly content modeling and moving sections into components.
- Running cost: your IDCloudHost plan, plus **$0** for GitHub Actions and the optional Cloudflare CDN. ACF Pro is about $49 a year (the free ACF plus a "Repeater" alternative also works).

## 6. Risks and how we handle them

| Risk | Handling |
|---|---|
| WordPress plugin or version updates break the API | Pin plugin versions. A failed build keeps the last good site live |
| Someone deletes or changes content by mistake | WordPress revisions, plus the site only changes on a successful build |
| Two copies of the site get indexed (cms + main) | `cms.` subdomain set to noindex and password-protected for visitors |
| Design drift as content grows | Components enforce the layout. Editors only fill in fields |
| A failed upload leaves the site half-updated | Upload to a new folder first, then swap it in (SSH), or upload only changed files and keep the previous build to roll back |
| Slower for visitors far from Indonesia | Optional free Cloudflare CDN caches the static files worldwide |

## 7. Not included

No analytics, tag manager, Search Console or tracking pixels. Those stay your call, as with the current site.
