# WordPress setup for ndratris.com

WordPress at `cms.ndratris.com` holds the content. The public site is the static Astro build in `app/`, rebuilt by GitHub Actions whenever you publish. Visitors and crawlers only ever see static HTML; nobody but you talks to WordPress.

## 1. Install WordPress

1. Create the `cms.ndratris.com` subdomain with free SSL and install WordPress there.
   - Best: its folder outside `public_html` (e.g. `/home/USER/cms.ndratris.com`).
   - If the hosting only allows a folder inside `public_html` (e.g. `public_html/cms`): copy `cms/cms.htaccess` into that folder as `.htaccess` **before** installing, then save Settings → Permalinks once. It undoes the site's rules that break the WordPress admin, keeps the CMS reachable only at `https://cms.ndratris.com`, and blocks `wp-config.php`, dotfiles and PHP in uploads. WordPress adds its own block below; leave the top part in place.
   - When you upload the site by hand, never delete that folder from `public_html`. (The GitHub deploy already leaves `cms` and `cms.*` folders alone.)
   - Check after installing: `https://cms.ndratris.com/wp-admin/` opens and its editor works, and `https://ndratris.com/cms/` (your folder name) redirects to `https://cms.ndratris.com/`.
2. Install and activate these plugins:
   - WPGraphQL
   - Advanced Custom Fields (the free version is enough)
   - WPGraphQL for ACF
   - Contact Form 7
   - WP Mail SMTP
   - Yoast SEO (optional, see "SEO with Yoast" below)
3. Copy `ndratris-headless.php` to `wp-content/mu-plugins/` (create the folder if it doesn't exist). Must-use plugins can't be switched off by accident. After that, every push to `main` updates it automatically (checked for PHP errors first).
4. Add this to `wp-config.php`, above "That's all, stop editing!":

```php
define( 'NDRATRIS_SITE', 'https://ndratris.com' );
define( 'NDRATRIS_GH_REPO', 'ndratris/ndratris.com' );
define( 'NDRATRIS_GH_TOKEN', 'github_pat_...' ); // see step 3
define( 'DISALLOW_FILE_EDIT', true );
define( 'WP_AUTO_UPDATE_CORE', 'minor' );
```

5. In **GraphQL → Settings**: turn off "Enable Public Introspection", set "Query depth" to 15 and "Query max amount" to 100.

## 2. Import the current content

The import copies everything on the site into WordPress: 6 projects, 3 blog posts, the client logos, and the text and photos of every page. Run it from a copy of this project on the server, so it can use the images in `assets/` (otherwise it takes them from the live site):

```bash
wp eval-file /path/to/ndratris.com/cms/import-seed.php /path/to/ndratris.com/app/src/data
```

Run it once. Running it again puts the original text back over your edits.

Afterwards: **Site content** holds the text of every page, **Projects** lists the case studies, **Client logos** is the moving strip under the banner, and **Posts** has the blog.

## 3. Connect GitHub

1. Create a fine-grained GitHub token: only the `ndratris/ndratris.com` repository, permission **Actions: Read and write** (not Contents, so the token can't change code). Put it in `wp-config.php` as `NDRATRIS_GH_TOKEN`. WordPress uses it only to say "rebuild now".
2. Create an SSH key for deploys and add the public half to IDCloudHost (cPanel → SSH Access → Manage SSH Keys → Import, then Authorize).
3. In the GitHub repository, go to **Settings → Environments → production** and add:

| Name | Type | Value |
|---|---|---|
| `SSH_PRIVATE_KEY` | secret | the private deploy key |
| `SSH_KNOWN_HOSTS` | secret | output of `ssh-keyscan -p PORT your-server` (pins the server's identity) |
| `SSH_HOST`, `SSH_USER`, `SSH_PORT` | secrets | from cPanel |
| `DEPLOY_PATH` | secret | the absolute path of `ndratris.com`'s `public_html` |
| `WP_GRAPHQL_URL` | variable | `https://cms.ndratris.com/graphql` |
| `CF7_FORM_ID` | variable | the contact form ID (optional; the Site content field wins) |
| `DEPLOY_ENABLED` | repository variable | `true`, once everything above is set |

Deploys stay switched off until `DEPLOY_ENABLED` is `true`.

## 4. Day to day

- **Change text on a page:** Site content in the left menu. The tabs follow the site: Banner, Home sections, About, Contact, Contact form, Menu & footer, Buttons & labels, Other pages, Search, Indonesian. A field left empty shows the original text.
- **Menu and footer:** Site content → Menu & footer. One link per line, `label | link`. In the main menu the last line is the red button, and the item linking to `/#work` gets a dropdown of the projects with **Show in the Work menu** ticked (Card tab). A LinkedIn link in the footer shows as the logo. Only links starting with `/`, `#`, `https://`, `mailto:` or `tel:` are kept.
- **Banner photo and share image:** Site content → Banner → Photo, and Search → Default share image. The build crops them to the right size (portrait 993 × 1494, and 1200 × 630).
- **Contact form choices:** Site content → Contact form. One option per line. The Contact Form 7 form must use a text field for `your-service` (see `docs/contact-form-7.md`).
- **Page not found:** Site content → Other pages.
- **Add a client logo:** Client logos → Add. The title is the client's name and the featured image is the logo (PNG, JPG or WebP; SVG isn't accepted).
- **Case study buttons and notes:** in each project, Links & logo has the button text for the source case study and the related article, and Case study has an optional note under the results.
- **Add a project:** Projects → Add new project. Fill in the Card tab (that's the card on the home page and `/work/`), then the Case study tab (the project's own page) and the Screenshots tab (up to three pictures of the client's site, placed through the text). Set **Order** under Page Attributes: lower numbers come first. Publish, and about two minutes later the site has a new `/work/your-project/` page, a card on the home page and `/work/`, a sitemap entry and a line in `llms.txt`.
- **Write a post:** Posts → Add new. The excerpt is the card text and search description; the first category is the tag. Pictures in the post are copied to the site and converted to WebP. A featured image becomes the picture shown when the post is shared. Videos and other embeds are removed.
- **Rebuild by hand:** the **Rebuild site** button in the admin bar. It also shows the result of the last rebuild (204 means GitHub accepted it).
- If a build fails (WordPress down, a required field empty), the live site doesn't change. The failure shows in GitHub → Actions.

List fields (facts, phases, results, stats) are plain text with one item per line. The help text under each field shows the format.

## SEO with Yoast

Yoast SEO works on posts, projects and the **Home settings** page (Site content). In the Yoast box you can set:

- **SEO title** and **Meta description**: used as the page's title and description on ndratris.com. Yoast variables like `%%title%%` and `%%sep%%` work.
- **Social image** (Social tab, Facebook image, or the X image): the picture shown when the page is shared. Pick it from the media library.
- **Advanced → Allow search engines to show this in search results? → No**: the page gets `noindex` and is left out of the sitemap.

A Yoast field left empty falls back to the item's own **Search** fields, then to the normal wording. The rest of Yoast doesn't reach the site: ndratris.com keeps its own canonical URLs, schema and sitemap (Yoast's would point at `cms.ndratris.com`). Yoast will warn that search engines are discouraged; that is on purpose for the CMS address only. Changes in Yoast need a rebuild like any other edit.

## Security plugins

Wordfence, Solid Security, Limit Login Attempts Reloaded, two-factor login and a changed login address all work. Two settings break the site, so leave them off:

- "Disable REST API" or "hide wp-json": the contact form stops sending.
- Blocking `/graphql` (in a firewall rule or a "disable GraphQL" option): the site can't be built.

Caching and optimisation plugins are harmless but do nothing for ndratris.com, which is already static.

## 5. Indonesian pages

Every text box in WordPress has an **Indonesian** box beside it, as in WPML: Site content, every project, and every blog post (the post's "Indonesian & search" box has the Indonesian title, excerpt and the whole article). Type both and publish; the build uses the Indonesian for the `/id/` page.

- The import fills the Indonesian boxes with the current translations, so you only need to change what you change in English.
- An empty Indonesian box falls back to the saved word list (`tools/i18n/id.json`, and **Site content → Indonesian** for odd pieces), then to the English.
- Lists work line by line: keep the same lines and `|` columns in both boxes. Links (`| /blog/`) stay as they are.
- One English text has one Indonesian text everywhere. If "Contact" appears in the menu and the footer, give it the same Indonesian in both, or the last one wins.
- A new project without an Indonesian search title gets "Studi kasus {name}".
- The page-not-found page has one version for both languages.

To list what is still in English, run `python3 tools/i18n/i18n.py extract --root app/dist` after a build. After changing `tools/i18n/id.json`, run `python3 tools/i18n/seed_id.py` so a fresh import gets the new translations.

## What the plugin locks down

- Visiting `cms.ndratris.com` sends visitors to `ndratris.com`. Every CMS response is `noindex`.
- No XML-RPC or pingbacks; the WordPress version is hidden.
- Logged-out visitors can't use the REST API except to send the contact form, and the form only accepts posts from `ndratris.com` (and `localhost` for development).
- The contact form rejects messages with the hidden spam field filled in, and more than 5 messages in 10 minutes from one address.
- GraphQL hides user details from logged-out requests and only lets them read.
- Everything typed in WordPress is cleaned during the build: no scripts, iframes, styles or `javascript:` links reach the site, even if the CMS is hacked.
- The build only downloads images from `cms.ndratris.com`, drops links that aren't `http(s)` or site paths, and refuses to publish an empty `/work/` or `/blog/`.

Also worth adding: a security plugin with login rate limiting (Wordfence or Limit Login Attempts Reloaded) and two-factor login for your account.
