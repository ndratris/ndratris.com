# ndratris.com

Personal site of Hendra Trisna Yadi, Technical Project Manager based in Lombok, Indonesia.

## How it's built

- `app/` is the Astro site. It builds plain static HTML into `app/dist/`, with no framework JavaScript.
- Content comes from headless WordPress (`cms.ndratris.com`) when `WP_GRAPHQL_URL` is set, otherwise from the seed files in `app/src/data/`.
- `tools/i18n/` builds the Indonesian `/id/` pages and the sitemap from the English build.
- `cms/` has the WordPress plugin and setup guide ([cms/README.md](cms/README.md)).
- `.github/workflows/deploy.yml` builds and uploads `app/dist/` to IDCloudHost.

The HTML files at the repo root are the previous hand-built version. They stay until the Astro site is live, and `assets/` is still the source for images, CSS and JS.

## Run locally

```bash
cd app
npm install
npm run dev
```

Build exactly what gets deployed (`app/dist/`):

```bash
cd app && npm run build && npm run preview
```
