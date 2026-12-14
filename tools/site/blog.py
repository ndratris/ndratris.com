import os, re, json, html
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
idx = open(f"{ROOT}/index.html").read()
HEADER = idx[idx.index("<header>"):idx.index("</header>")+len("</header>")]
FOOTER = idx[idx.index("<footer>"):idx.index("</footer>")+len("</footer>")]
FORM = idx[idx.index('<form class="contact-form"'):idx.index("</form>")+len("</form>")]
MODAL = f"""
<dialog class="contact-modal" id="contactModal" aria-labelledby="contactModalTitle">
  <div class="contact-modal-card">
    <button class="contact-modal-close" type="button" data-contact-close aria-label="Close"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true" focusable="false"><path d="M6 6l12 12M18 6 6 18"/></svg></button>
    <div class="hello">Let’s talk,</div>
    <h2 id="contactModalTitle">Got a web project?</h2>
    <p class="contact-modal-intro">Tell me about your project and I’ll help you scope it.</p>
        {FORM}
  </div>
</dialog>"""
SITE = "https://ndratris.com"
DATE = "2026-12-09"
DATE_H = "9 December 2026"

POSTS = [
 dict(slug="hubspot-to-wordpress-migration-checklist", tag="CMS migration",
  title="HubSpot to WordPress migration: a practical checklist",
  desc="A step-by-step checklist for moving a website from HubSpot CMS to WordPress without losing forms, SEO rankings or lead data.",
  body="""
<p>Moving a site from HubSpot CMS to WordPress takes more than copying the content across. HubSpot forms send leads straight into the CRM, older landing pages often bring in much of the search traffic, and marketing workflows can stop working without anyone noticing until the leads dry up. This is the checklist I use on migrations.</p>

<h2>1. Inventory everything before you touch a template</h2>
<ul>
<li><strong>Pages and posts:</strong> export a full URL list, including landing pages, thank-you pages and blog posts.</li>
<li><strong>Forms:</strong> list every form, its fields, where submissions go and which workflows they trigger.</li>
<li><strong>Assets:</strong> images, PDFs and videos hosted in HubSpot's file manager.</li>
<li><strong>Tracking and integrations:</strong> note what exists so the client's team can decide what to reconnect.</li>
</ul>

<h2>2. Decide what happens to HubSpot</h2>
<p>Most teams keep HubSpot as their CRM and only move the website. That's the safest path: WordPress handles content, and HubSpot forms or the HubSpot plugin keep feeding contacts into the same pipeline. Agree on this early, because it shapes every form decision that follows.</p>

<h2>3. Map every old URL to a new one</h2>
<p>Build a redirect map in a spreadsheet: old URL, new URL, status code. Keep slugs identical where you can, and use 301 redirects where you can't. If a URL is missing from the map, old links and search results send people to a 404 page, so this is the document I check most carefully.</p>

<h2>4. Rebuild templates, then content</h2>
<ul>
<li>Recreate the design system in WordPress first: blocks, Elementor templates or a custom theme.</li>
<li>Import blog posts with authors, dates, categories and featured images intact.</li>
<li>Rebuild the main landing pages by hand, which is also a good moment to update their content.</li>
</ul>

<h2>5. Test every form the way a visitor would</h2>
<p>Submit every form with real-looking data and check three things: the visitor sees the right confirmation, the team receives the notification, and the contact lands in the CRM with the right properties. Then test on a phone.</p>

<h2>6. Go through a launch checklist</h2>
<ul>
<li>Redirects live and spot-checked.</li>
<li>Titles, meta descriptions and canonical tags carried over.</li>
<li>XML sitemap generated and robots.txt allowing indexing.</li>
<li>Site speed checked on mobile.</li>
<li>Old HubSpot pages unpublished only after the new ones are confirmed.</li>
</ul>

<h2>7. Watch the first two weeks closely</h2>
<p>Check for 404 errors, form drop-offs and ranking changes on your top pages. Problems are easier to trace in the first week, while everyone still remembers what changed.</p>

<p>Plan the scope, data and SEO before design starts. If you're thinking about moving off HubSpot, I'm happy to help you scope it.</p>
"""),
 dict(slug="how-to-scope-a-wordpress-project", tag="Project delivery",
  title="How to scope a WordPress project so it ships on time",
  desc="Most late web projects were late on day one. Here is how to scope a WordPress build with clear requirements, acceptance criteria and realistic timelines.",
  body="""
<p>Most web projects that launch late were already late on day one. The scope was vague, everyone pictured a different site, and the gaps only showed up during QA. Sorting that out while scoping costs far less than sorting it out after the build.</p>

<h2>Agree on the goals first</h2>
<p>Before talking about templates, agree on what the site must achieve: more enquiries, online sales, easier content updates, a faster site. Later decisions get checked against these goals.</p>

<h2>Write requirements people can test</h2>
<p>"The site should be fast" can't be tested. "The homepage loads in under 2.5 seconds on mobile" can. For each feature, write what it does, who uses it and how you'll know it works. These become your acceptance criteria, so QA means checking each one instead of arguing about whether the site is done.</p>

<h2>List the hidden work</h2>
<p>Projects usually run late because of work nobody listed at the start, such as:</p>
<ul>
<li>Content: who writes it, who approves it, and when it's due.</li>
<li>Multilingual setup and translation workflows.</li>
<li>Integrations: CRM, payment gateways, booking tools, ERPs.</li>
<li>Migrations of old content, users or orders.</li>
<li>Redirects and SEO carry-over.</li>
<li>Hosting, backups and access to domains and DNS.</li>
</ul>

<h2>Choose the build approach on purpose</h2>
<p>Elementor, a block theme, a custom theme or headless WordPress all have trade-offs in speed, flexibility and who can edit later. Pick the one that suits the client's team and goals, even if it isn't the one you usually use.</p>

<h2>Plan in milestones with sign-offs</h2>
<ol>
<li>Requirements and sitemap signed off.</li>
<li>Design approved for the main templates.</li>
<li>Build complete on staging.</li>
<li>Content loaded and reviewed.</li>
<li>QA against acceptance criteria.</li>
<li>Launch and post-launch support.</li>
</ol>
<p>Each milestone has an owner and a date, and the next phase starts only after sign-off. This stops changes from piling up at the end.</p>

<h2>Add a buffer</h2>
<p>Feedback rounds take longer than planned and content often arrives late, so leave time for both in the schedule.</p>

<p>If you have a project coming up, we can map out the scope together.</p>
"""),
 dict(slug="wordpress-maintenance-checklist", tag="Site care",
  title="WordPress maintenance: what a healthy site needs every month",
  desc="A practical monthly WordPress maintenance checklist covering updates, backups, security, performance and uptime, so your site keeps working after launch.",
  body="""
<p>A WordPress site still needs work after launch. WordPress, themes and plugins get regular updates, and a site that skips them gets slower and easier to attack. This is the routine I recommend.</p>

<h2>Every week</h2>
<ul>
<li><strong>Updates:</strong> apply plugin, theme and core updates, on staging first for anything major.</li>
<li><strong>Backups:</strong> confirm automatic backups ran and are stored off the server.</li>
<li><strong>Uptime:</strong> check monitoring alerts, and find out why the site went down before you close one.</li>
</ul>

<h2>Every month</h2>
<ul>
<li><strong>Restore test:</strong> restore a backup on staging to make sure it actually works.</li>
<li><strong>Security review:</strong> remove unused plugins, themes and admin accounts. Check user roles.</li>
<li><strong>Performance:</strong> check mobile speed for the main pages, review image sizes and clear caching issues.</li>
<li><strong>Forms and checkout:</strong> submit a test form and, for WooCommerce, place a test order.</li>
<li><strong>Broken links and 404s:</strong> fix or redirect them.</li>
</ul>

<h2>Every quarter</h2>
<ul>
<li>Review the plugin stack: is each plugin still needed, maintained and the best option?</li>
<li>Check the PHP version and hosting resources.</li>
<li>Audit SEO basics: titles, descriptions, sitemap and indexing.</li>
<li>Check that domain, SSL and hosting renewals are on the calendar.</li>
</ul>

<h2>Keep a simple log</h2>
<p>Write down each change, with the date and the reason. When something breaks, the log shows what changed just before it.</p>

<h2>Know when to call for help</h2>
<p>If updates keep breaking layouts, the site slows down month after month, or nobody on the team owns the site anymore, it's time for a proper maintenance plan.</p>

<p>I look after sites after launch as part of my projects. If your WordPress site needs regular maintenance, get in touch.</p>
"""),
]

def words(h): return len(re.sub(r"<[^>]+>", " ", h).split())
def esc(s): return html.escape(s, quote=True)

def head(title, desc, url, og_type, ld, extra=""):
    return f"""<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>{esc(title)}</title>
<meta name="description" content="{esc(desc)}">
<meta name="author" content="Hendra Trisna Yadi">
<meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1">
<link rel="canonical" href="{url}">
<meta name="theme-color" content="#F5F5F3">
<meta name="color-scheme" content="light">
<script>(function(d){{d.classList.add("rv-on");try{{if(localStorage.getItem("theme")==="dark")d.setAttribute("data-theme","dark")}}catch(e){{}}}})(document.documentElement)</script>
<link rel="icon" href="/assets/favicon.svg" type="image/svg+xml">
<link rel="icon" href="/assets/favicon-64.png" type="image/png" sizes="64x64">
<link rel="apple-touch-icon" href="/assets/apple-touch-icon.png">
<link rel="manifest" href="/site.webmanifest">
<link rel="alternate" type="application/rss+xml" title="ndratris blog" href="{SITE}/blog/feed.xml">
<meta property="og:type" content="{og_type}">
<meta property="og:site_name" content="ndratris">
<meta property="og:locale" content="en_US">
<meta property="og:url" content="{url}">
<meta property="og:title" content="{esc(title)}">
<meta property="og:description" content="{esc(desc)}">
<meta property="og:image" content="{SITE}/assets/og-image.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
{extra}<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="{esc(title)}">
<meta name="twitter:description" content="{esc(desc)}">
<meta name="twitter:image" content="{SITE}/assets/og-image.jpg">
<script type="application/ld+json">
{json.dumps(ld, indent=2, ensure_ascii=False)}
</script>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Caveat:wght@500;700&family=Instrument+Serif:ital@0;1&family=Inter:wght@400;500;600&display=swap" rel="stylesheet">
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.9/dist/css/bootstrap.min.css" integrity="sha384-yEPZ7jP9S0QKiUQ0m3jjsO4ProIW7wvR9gXkI7JOGa2XVsw53Yke2bsdkBbjmmiX" crossorigin="anonymous">
<link rel="stylesheet" href="/assets/css/site.css">
</head>
<body class="page-sub">
{HEADER}
"""

def foot(): return f"""
{FOOTER}
{MODAL}
<script src="/assets/js/site.js" defer></script>
</body>
</html>
"""

AUTHOR = {"@type": "Person", "@id": f"{SITE}/#person", "name": "Hendra Trisna Yadi", "url": f"{SITE}/"}
def crumbs(items):
    return {"@type": "BreadcrumbList", "itemListElement": [
        {"@type": "ListItem", "position": i+1, "name": n, "item": u} for i,(n,u) in enumerate(items)]}

def prev_next(items, i, kind):
    """Previous / next links; items = [(href, title_html)]. Mirrors app/src/components/PrevNext.astro."""
    n = len(items); noun = "project" if kind == "project" else "article"
    if n < 2: return ""
    prev = ""
    if n > 2:
        h, t = items[(i - 1) % n]
        prev = f'<a class="pn-link" rel="prev" href="{h}"><div class="pn-label"><i class="pn-arrow" aria-hidden="true">←</i><div>Previous {noun}</div></div><div class="pn-title">{t}</div></a>'
    h, t = items[(i + 1) % n]
    return f'''        <nav class="prev-next reveal" aria-label="More {noun}s">
          {prev}
          <a class="pn-link pn-next" rel="next" href="{h}"><div class="pn-label"><div>Next {noun}</div><i class="pn-arrow" aria-hidden="true">→</i></div><div class="pn-title">{t}</div></a>
        </nav>'''

def card(p, i, hl="h2"):
    mins = max(1, round(words(p["body"]) / 220))
    return f"""      <div class="col">
      <a class="post-card h-100" href="/blog/{p['slug']}/">
        <div class="post-meta"><span class="tag">{p['tag']}</span><time datetime="{DATE}">{DATE_H}</time><span>{mins} min read</span></div>
        <{hl}>{p['title']}</{hl}>
        <p>{p['desc']}</p>
        <span class="post-more">Read article <span aria-hidden="true">→</span></span>
      </a>
      </div>"""

# Blog index
burl = f"{SITE}/blog/"
ld = {"@context": "https://schema.org", "@graph": [
  {"@type": "Blog", "@id": f"{burl}#blog", "url": burl, "name": "ndratris blog",
   "description": "Notes on web delivery, WordPress and website care by Hendra Trisna, Technical Project Manager.",
   "inLanguage": "en", "author": AUTHOR, "publisher": AUTHOR,
   "blogPost": [{"@type": "BlogPosting", "headline": p["title"], "url": f"{SITE}/blog/{p['slug']}/", "datePublished": DATE} for p in POSTS]},
  crumbs([("Home", f"{SITE}/"), ("Blog", burl)])]}
page = head("Blog: web delivery and WordPress notes | Hendra Trisna", "Practical notes on web project delivery, WordPress builds, migrations and website maintenance by Hendra Trisna, Technical Project Manager in Lombok, Indonesia.", burl, "website", ld)
page += f"""
<main id="top">
  <section class="blog-hero">
    <div class="container reveal">
      <div class="eyebrow">Blog</div>
      <h1 class="title">Notes on web <em>delivery</em></h1>
      <p class="lead">What I’ve learned about scoping, building, migrating and maintaining WordPress sites over ten years.</p>
    </div>
  </section>
  <section class="blog-list">
    <div class="container"><div class="post-grid row row-cols-1 row-cols-md-2 row-cols-lg-3" data-stagger>
{chr(10).join(card(p,i) for i,p in enumerate(POSTS))}
    </div></div>
  </section>
</main>
""" + foot()
os.makedirs(f"{ROOT}/blog", exist_ok=True)
open(f"{ROOT}/blog/index.html", "w").write(page)

# Posts
for p in POSTS:
    url = f"{SITE}/blog/{p['slug']}/"
    w = words(p["body"]); mins = max(1, round(w / 220))
    ld = {"@context": "https://schema.org", "@graph": [
      {"@type": "BlogPosting", "@id": f"{url}#article", "mainEntityOfPage": url, "url": url,
       "headline": p["title"], "description": p["desc"], "image": f"{SITE}/assets/og-image.jpg",
       "datePublished": DATE, "dateModified": DATE, "inLanguage": "en", "wordCount": w,
       "articleSection": p["tag"], "author": AUTHOR, "publisher": AUTHOR,
       "isPartOf": {"@id": f"{SITE}/blog/#blog"}},
      crumbs([("Home", f"{SITE}/"), ("Blog", f"{SITE}/blog/"), (p["title"], url)])]}
    extra = f'<meta property="article:published_time" content="{DATE}">\n<meta property="article:author" content="{SITE}/">\n<meta property="article:section" content="{esc(p["tag"])}">\n'
    pn = prev_next([(f"/blog/{x['slug']}/", x["title"]) for x in POSTS], POSTS.index(p), "post")
    page = head(f"{p['title']} | Hendra Trisna", p["desc"], url, "article", ld, extra)
    page += f"""
<main id="top">
  <article class="post">
    <div class="container post-wrap">
      <nav class="crumbs reveal" aria-label="Breadcrumb"><a href="/">Home</a><span>/</span><a href="/blog/">Blog</a></nav>
      <div class="post-head reveal">
        <span class="tag">{p['tag']}</span>
        <h1>{p['title']}</h1>
        <p class="post-lede">{p['desc']}</p>
        <div class="byline"><img src="/assets/apple-touch-icon.png" alt="" width="40" height="40"><div><b>Hendra Trisna</b><span><time datetime="{DATE}">{DATE_H}</time> · {mins} min read</span></div></div>
      </div>
      <div class="prose reveal">
{p['body'].strip()}
      </div>
      <aside class="post-cta reveal">
        <div><div class="hello">Let’s talk,</div><h2>Have a project like this?</h2><p>Tell me what you’re planning and I’ll help you scope it.</p></div>
        <a href="/#contact" class="btn btn-accent" data-contact-open>Start a conversation</a>
      </aside>
    </div>
  </article>
  <section class="blog-list more">
    <div class="container">
{pn}
    </div>
  </section>
</main>
""" + foot()
    os.makedirs(f"{ROOT}/blog/{p['slug']}", exist_ok=True)
    open(f"{ROOT}/blog/{p['slug']}/index.html", "w").write(page)

# RSS feed
items = "\n".join(f"""  <item>
    <title>{esc(p['title'])}</title>
    <link>{SITE}/blog/{p['slug']}/</link>
    <guid>{SITE}/blog/{p['slug']}/</guid>
    <pubDate>Wed, 09 Dec 2026 08:00:00 +0800</pubDate>
    <category>{esc(p['tag'])}</category>
    <description>{esc(p['desc'])}</description>
  </item>""" for p in POSTS)
open(f"{ROOT}/blog/feed.xml", "w").write(f"""<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
<channel>
  <title>ndratris blog</title>
  <link>{SITE}/blog/</link>
  <atom:link href="{SITE}/blog/feed.xml" rel="self" type="application/rss+xml"/>
  <description>Notes on web delivery, WordPress and website care by Hendra Trisna.</description>
  <language>en</language>
{items}
</channel>
</rss>
""")
# Sitemap
urls = [(f"{SITE}/", "1.0", True), (f"{SITE}/blog/", "0.8", False)] + [(f"{SITE}/blog/{p['slug']}/", "0.7", False) for p in POSTS]
body = "\n".join(f"""  <url>
    <loc>{u}</loc>
    <lastmod>{DATE}</lastmod>
    <priority>{pr}</priority>{chr(10)+'    <image:image><image:loc>'+SITE+'/assets/hendra.jpg</image:loc></image:image>' if img else ''}
  </url>""" for u,pr,img in urls)
_sitemap_disabled = (  # sitemap.xml is now built by tools/i18n (EN + ID)
f"""<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
{body}
</urlset>
""")
print("built", [p["slug"] for p in POSTS], [words(p["body"]) for p in POSTS])
