# WordPress setup for ndratris.com

WordPress at `cms.ndratris.com` holds the content. The public site is the static Astro build in `app/`, rebuilt by GitHub Actions whenever you publish. Visitors and crawlers only ever see static HTML; nobody but you talks to WordPress.

## 1. Install WordPress

1. On IDCloudHost, create the `cms.ndratris.com` subdomain with free SSL and install WordPress there.
2. Install and activate these plugins:
   - WPGraphQL
   - Advanced Custom Fields (the free version is enough)
   - WPGraphQL for ACF
   - Contact Form 7
   - WP Mail SMTP
3. Copy `ndratris-headless.php` to `wp-content/mu-plugins/` (create the folder if it doesn't exist). Must-use plugins can't be switched off by accident.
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

The import copies the 6 projects, 3 blog posts and the home page text into WordPress, including images taken from the live site:

```bash
wp eval-file import-seed.php /path/to/app/src/data
```

Afterwards: **Projects** lists the case studies, **Posts** has the blog, and **Pages → Home settings** holds the home page text, stats, services and experience.

## 3. Connect GitHub

1. Create a fine-grained GitHub token: only the `ndratris/ndratris.com` repository, permission **Contents: Read and write**. Put it in `wp-config.php` as `NDRATRIS_GH_TOKEN`. WordPress uses it only to say "rebuild now".
2. Create an SSH key for deploys and add the public half to IDCloudHost (cPanel → SSH Access → Manage SSH Keys → Import, then Authorize).
3. In the GitHub repository, go to **Settings → Environments → production** and add:

| Name | Type | Value |
|---|---|---|
| `SSH_PRIVATE_KEY` | secret | the private deploy key |
| `SSH_KNOWN_HOSTS` | secret | output of `ssh-keyscan -p PORT your-server` (pins the server's identity) |
| `SSH_HOST`, `SSH_USER`, `SSH_PORT` | secrets | from cPanel |
| `DEPLOY_PATH` | secret | the absolute path of `ndratris.com`'s `public_html` |
| `WP_GRAPHQL_URL` | variable | `https://cms.ndratris.com/graphql` |
| `CF7_FORM_ID` | variable | the contact form ID (optional; the Home settings field wins) |
| `DEPLOY_ENABLED` | repository variable | `true`, once everything above is set |

Deploys stay switched off until `DEPLOY_ENABLED` is `true`.

## 4. Day to day

- **Add a project:** Projects → Add new project. Fill in the Card tab (that's the card on the home page and `/work/`), then the Case study tab (the project's own page). Set **Order** under Page Attributes: lower numbers come first. Publish, and about two minutes later the site has a new `/work/your-project/` page, a card on the home page and `/work/`, a sitemap entry and a line in `llms.txt`.
- **Write a post:** Posts → Add new. The excerpt is the card text and search description; the first category is the tag.
- **Rebuild by hand:** the **Rebuild site** button in the admin bar. It also shows the result of the last rebuild (204 means GitHub accepted it).
- If a build fails (WordPress down, a required field empty), the live site doesn't change. The failure shows in GitHub → Actions.

List fields (facts, phases, results, stats) are plain text with one item per line. The help text under each field shows the format.

## 5. Indonesian pages

The `/id/` pages are translated from `tools/i18n/id.json`. New WordPress text appears in English on the Indonesian pages until it's added there: run `python3 tools/i18n/i18n.py extract --root app/dist` after a build to list what's missing.

## What the plugin locks down

- Visiting `cms.ndratris.com` sends visitors to `ndratris.com`. Every CMS response is `noindex`.
- No XML-RPC or pingbacks; the WordPress version is hidden.
- Logged-out visitors can't use the REST API except to send the contact form, and the form only accepts posts from `ndratris.com` (and `localhost` for development).
- GraphQL hides user details from logged-out requests.
- The build only downloads images from `cms.ndratris.com`, drops links that aren't `http(s)` or site paths, and refuses to publish an empty `/work/` or `/blog/`.

Also worth adding: a security plugin with login rate limiting (Wordfence or Limit Login Attempts Reloaded) and two-factor login for your account.
