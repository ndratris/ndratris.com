import os, re, json, html, sys
sys.path.insert(0, os.path.dirname(__file__))
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
SITE = "https://ndratris.com"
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
esc = lambda s: html.escape(s, quote=True)
AUTHOR = {"@type": "Person", "@id": f"{SITE}/#person", "name": "Hendra Trisna Yadi", "url": f"{SITE}/"}

def head(title, desc, url, og_type, ld, image):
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
<meta property="og:type" content="{og_type}">
<meta property="og:site_name" content="ndratris">
<meta property="og:locale" content="en_US">
<meta property="og:url" content="{url}">
<meta property="og:title" content="{esc(title)}">
<meta property="og:description" content="{esc(desc)}">
<meta property="og:image" content="{image}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="{esc(title)}">
<meta name="twitter:description" content="{esc(desc)}">
<meta name="twitter:image" content="{image}">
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
def foot(): return f"\n{FOOTER}\n{MODAL}\n<script src=\"/assets/js/site.js\" defer></script>\n</body>\n</html>\n"
LOGOS={"quantifeed":("quantifeed.png",693,120,34),"bbase":("bbase.png",121,120,34),"articus-finance":("articus.png",465,120,34),"kandahemp":("kanda-hemp-seeds.png",463,120,34),"good-city-foundation":("good-city-foundation.png",486,164,34,"logo-white"),"the-bow-index":("bbase.png",121,120,34)}
# The Bow Index is part of bbase International Design Group, so it shows the parent logo
LOGO_ALT={"the-bow-index":"bbase Design Group logo"}
def logo_html(p):
    if p["slug"] not in LOGOS: return ""
    f,w,h,H,*c=LOGOS[p["slug"]]
    cls=f' class="{c[0]}"' if c else ''
    return f'<div class="case-logo"><img{cls} src="/assets/clients/{f}" alt="{esc(LOGO_ALT.get(p["slug"], p["name"] + " logo"))}" width="{round(w*H/h)}" height="{H}" decoding="async"></div>\n          '
def crumbs(items): return {"@type": "BreadcrumbList", "itemListElement": [{"@type": "ListItem", "position": i+1, "name": n, "item": u} for i,(n,u) in enumerate(items)]}

T = "https://www.taksudigital.com/about-us/case-studies/"
ROLE = "Web development, project management & basic SEO"
P = [
 dict(slug="quantifeed", name="Quantifeed", tag="Fintech · Hong Kong", style="dark", img="quantifeed.jpg", size="lg",
  summary="A redesigned B2B website for a wealth-management fintech, with a page for each core solution and lead forms throughout, plus ongoing maintenance.",
  card="New B2B website for a wealth-management fintech, launched in 3 months, plus ongoing maintenance and three new language sections.",
  facts=[("Client","Quantifeed"),("Industry","B2B fintech, wealth management"),("Markets","Hong Kong, Singapore, UK, Australia"),("Services","Website design & development, web management & maintenance"),("My role",ROLE),("Delivered with","Taksu Digital")],
  site="https://www.quantifeed.com/", source=T+"quantifeed-fintech-b2b-website-development-and-design",
  context="Quantifeed is a B2B fintech company focused on wealth management. Its old website no longer reflected the business, so the brief was a new design, a clearer structure with a page for each core solution, and more enquiries from visitors.",
  phases=[("Website build",["A new design and site structure, with a page for each core solution.","An Insights (blog) section the team can update without a developer.","Mobile-optimised layouts throughout.","Built with Elementor and moved onto Elementor Cloud hosting.","A careers page with job listings the team manages themselves.","Lead forms on every solution page and the contact page, with lead-source tracking.","Training videos and guides so the team can edit content and features."]),
          ("Ongoing care",["New language sections added as subfolders of the existing site.","Uptime monitoring with email alerts if the site goes down.","Monthly plugin updates and audits.","A staging site for structured testing before every deployment.","Management of the Elementor Cloud hosting."])],
  results=[("3 months","from kickoff to the new site going live"),("3","core languages added to the site"),("0","website downtime during maintenance"),("24h","to resolve minor bugs")],
  extra_results=["Faster page loads than the previous site.","A simpler structure that makes each solution easier to find."],
  focus=["Website redesign","Elementor","Lead capture","Multilingual","Staging & deployment","Maintenance"]),
 dict(slug="bbase", name="bbase Design Group", tag="Eyewear · Hong Kong", style="light", img="bbase.jpg", size="lg",
  summary="Migrating an eyewear designer, manufacturer and distributor from a hard-coded website to WordPress, then looking after it month to month.",
  card="Moved an eyewear designer and manufacturer from a hard-coded site to WordPress, with ongoing maintenance and hosting for Asia.",
  facts=[("Client","bbase Design Group"),("Industry","Eyewear design, manufacturing & distribution"),("Based in","Hong Kong"),("Markets","Asia Pacific and worldwide"),("Services","Website redesign & migration, website maintenance"),("My role",ROLE),("Delivered with","Taksu Digital")],
  site="https://bbase.com.hk/", source=T+"eyewear-designer-manufacturer-and-distributor-website-migration-and-redesign",
  context="bbase Design Group designs, manufactures and distributes eyewear around the world from Hong Kong. Its website was hard-coded, so every change needed a developer. The goal was a site the team could manage themselves, with a clearer structure for visitors.",
  phases=[("Migration & rebuild",["Moved the site from hard-coded pages to WordPress for easy management.","Expanded the menu so visitors find what they need faster.","Added password-protected PDF downloads.","Built an Insights section for publishing and browsing articles.","Mobile-optimised layouts throughout.","Training and a guide for managing content and features."]),
          ("Ongoing care",["Hosting in Hong Kong for fast access in Hong Kong, internationally and in Mainland China.","Monthly reviews of page speed and CMS performance.","Monthly updates to WordPress core and plugins.","New pages and layouts as the business needed them.","Regular design updates to the homepage.","Third-party integrations such as a flipbook document viewer.","Daily automated uptime monitoring."])],
  results=[], extra_results=[],
  focus=["Hard-coded to WordPress","Information architecture","Protected downloads","Hosting for Asia","Performance reviews","Maintenance"]),
 dict(slug="the-bow-index", name="The Bow Index", tag="Sustainable materials · B2B", style="light", img="bowindex.jpg", size="sm",
  summary="A brand-new, SEO-ready website for a sustainable-materials brand for eyewear and packaging, part of bbase International Design Group.",
  card="A new SEO-ready site for a sustainable eyewear-materials brand. Organic search traffic grew 24× in 7 months.",
  facts=[("Client","The Bow Index"),("Industry","Sustainable materials for eyewear & packaging, B2B"),("Based in","Hong Kong"),("Markets","Asia Pacific and worldwide"),("Services","Website design & development, SEO, maintenance"),("My role",ROLE),("Delivered with","Taksu Digital")],
  site="https://www.thebowindex.com/", source=T+"the-bow-index-b2b-eyewear-sustainable-materials-website-development-design-seo",
  context="The Bow Index creates environmentally friendly materials for eyewear and packaging, and is part of bbase International Design Group. As a new brand, it needed a website to build its online presence globally and speak to business buyers.",
  phases=[("Design & build",["Turned the design into the live site, following the brand guidelines.","Presented the materials and explained the brand's circular-economy approach to eyewear.","Shaped the site around a B2B buyer's journey.","Built SEO-ready product landing pages with best-practice metadata.","Tuned the build for fast page loads."]),
          ("Ongoing care",["New pages and content added as needed.","Uptime monitoring with email alerts.","Monthly plugin updates and audits.","Hosting management, with a staging site for testing before deployment."])],
  results=[("24×","organic search traffic in 7 months (Sep 2019 to Mar 2020)"),("0","website downtime"),("24h","to resolve minor bugs")],
  extra_results=["Built to the brand guidelines, with SEO-ready pages and fast load times."],
  focus=["New brand website","B2B journey","SEO-ready pages","Page speed","Maintenance"]),
 dict(slug="articus-finance", name="Articus Finance", title="Articus Finance: HubSpot to WordPress migration", tag="Finance · London", style="accent", img="articus.jpg", size="sm",
  summary="Moving a London mortgage broker from HubSpot CMS to WordPress and onto a new .com domain without losing traffic, then adding country-specific sections for international clients.",
  card="HubSpot to WordPress migration and a new .com domain for a London mortgage broker, with traffic held steady.",
  facts=[("Client","Articus Finance"),("Industry","Property finance & mortgage broking"),("Based in","London, UK"),("Markets","UK, Europe, MENA & USA"),("Services","Website migration, web design & maintenance, basic SEO"),("My role",ROLE),("Delivered with","Taksu Digital")],
  site=None, source=T+"articus-finance-property-mortgage-broker-google-search-and-display-paid-ads",
  context="Articus Finance is a London-based mortgage broker specialising in property finance and insurance for high-net-worth clients worldwide. As a newer brand, it wanted regular, relevant enquiries from its website, which meant a more flexible platform and pages tailored to clients in different countries.",
  phases=[("Migration",["Migrated the website from HubSpot CMS to WordPress.","Moved the site from a .co.uk to a new .com domain.","Moved it to a new, faster web host."]),
          ("International structure",["Added country subfolder URLs to reach visitors in specific countries.","Added localised content to each country section.","Added testimonials to the main pages, pulled in from the company's Google Maps reviews."]),
          ("SEO & care",["Optimised metadata on the main SEO landing pages.","Regular maintenance to keep the site free of downtime and bugs."])],
  results=[], extra_results=["Users and traffic held steady through the platform and domain migration.","Visitors from specific countries land on localised pages.","New features released quickly.","High uptime, with no display errors."],
  focus=["HubSpot to WordPress","Domain migration","Hosting move","Country subfolders","Localised content","Metadata"],
  read="/blog/hubspot-to-wordpress-migration-checklist/"),
 dict(slug="kandahemp", name="KandaHemp", tag="E-commerce", style="light", img="kandahemp.jpg", size="sm",
  summary="WordPress and WooCommerce delivery for an online retailer, from technical planning to issue resolution and performance optimisation.",
  card="Directed WordPress & WooCommerce delivery, issue resolution and performance optimisation for an online retailer.",
  facts=[("Client","KandaHemp"),("Industry","E-commerce / retail"),("Platform","WordPress + WooCommerce"),("My role",ROLE)],
  site="https://kandahemp.com/", source=None,
  context="KandaHemp sells online, so the store has to stay fast and keep taking orders after every plugin and WooCommerce update. The work covered building the shop and maintaining it afterwards.",
  phases=[("What I delivered",["Directed WordPress and WooCommerce delivery, starting with technical planning.","Coordinated implementation with the development team.","Resolved issues affecting the store and its customers.","Looked after ongoing website maintenance.","Led the performance work to make the store faster."])],
  results=[], extra_results=[],
  focus=["WooCommerce","Technical planning","Issue resolution","Maintenance","Performance"]),
 dict(slug="good-city-foundation", name="Good City Foundation", tag="Non-profit · Asia & Africa", style="dark", img="good-city-foundation.jpg", size="xl",
  summary="As a freelancer, I led the web development team behind the website of Good City Foundation, a non-profit that connects resources and talent between emerging cities across Asia and Africa.",
  card="As a freelancer, led the web development team for a non-profit that supports emerging cities across Asia and Africa.",
  facts=[("Client","Good City Foundation"),("Organisation","Non-governmental, non-profit development organisation"),("Focus","Emerging cities in Asia and Africa"),("My role","Project Team Lead, web development"),("Engagement","Freelance")],
  site="https://www.goodcityfoundation.org/", source=None,
  context="Good City Foundation is a non-governmental, non-profit development organisation that helps local governments, startups and businesses in emerging cities, with a focus on Asia and Africa. Its website presents programmes such as the Future City Summit and PPP By Youth, its network of partner cities, and its reports and videos.",
  phases=[("What I led",["Led the web development team as a freelance project lead.","Turned the foundation's requests into scoped, prioritised tasks for the developers.","Coordinated the team through build, review and release.","Kept the foundation updated on progress, timelines and decisions."])],
  results=[], extra_results=[],
  focus=["Team leadership","Web development","Non-profit","Freelance"]),
]
# Display order and grid sizes (6-column grid: lg=3, sm=2, xl=6)
ORDER = [("quantifeed","lg"),("articus-finance","lg"),("good-city-foundation","xl"),("bbase","sm"),("the-bow-index","sm"),("kandahemp","sm")]
_by = {p["slug"]: p for p in P}
P = [dict(_by[s], size=z) for s,z in ORDER]
assert len(P) == len(_by)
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

def card(p, cls=None, hl="h3"):
    cls = cls or p["size"]
    col = {"lg":"col-12 col-lg-6","sm":"col-12 col-lg-4","xl":"col-12"}[cls]
    return f"""        <div class="{col}">
        <article class="card {cls} {'dark' if p['style']=='dark' else 'accent' if p['style']=='accent' else ''} h-100 reveal"{(' data-img data-bg="/assets/work/'+p['img']+'"') if p['img'] else ''}>
          <span class="tag">{esc(p['tag'])}</span>
          <{hl}><a class="card-link" href="/work/{p['slug']}/">{esc(p['name'])}</a></{hl}>
          <p>{esc(p['card'])}</p>
          <span class="card-more">View case study <span aria-hidden="true">→</span></span>
        </article>
        </div>"""

def list_card(p):
    """Card on /work/, in the same style as the blog cards. Mirrors app/src/components/ProjectListCard.astro."""
    return f"""      <div class="col">
      <article class="post-card h-100">
        <div class="post-meta"><span class="tag">{esc(p['tag'])}</span></div>
        <h2><a class="card-link" href="/work/{p['slug']}/">{esc(p['name'])}</a></h2>
        <p>{esc(p['card'])}</p>
        <span class="post-more">View case study <span aria-hidden="true">→</span></span>
      </article>
      </div>"""

# Work index
url = f"{SITE}/work/"
ld = {"@context":"https://schema.org","@graph":[
  {"@type":"CollectionPage","@id":f"{url}#page","url":url,"name":"Projects led by Hendra Trisna","inLanguage":"en","about":AUTHOR,
   "mainEntity":{"@type":"ItemList","itemListElement":[{"@type":"ListItem","position":i+1,"url":f"{SITE}/work/{p['slug']}/","name":p.get('title',p['name'])} for i,p in enumerate(P)]}},
  crumbs([("Home",f"{SITE}/"),("Work",url)])]}
sizes = ["lg","lg","sm","sm","sm"]
page = head("Projects & case studies | Hendra Trisna, Technical Project Manager", "Case studies of web projects led by Hendra Trisna: fintech, eyewear, sustainable materials, mortgage broking, e-commerce and non-profit websites for clients in Hong Kong, the UK, APAC and beyond.", url, "website", ld, f"{SITE}/assets/og-image.jpg")
page += f"""
<main id="top">
  <section class="blog-hero">
    <div class="container reveal">
      <div class="eyebrow">Selected work</div>
      <h1 class="title">Projects I’ve <em>led</em></h1>
      <p class="lead">Fintech, eyewear, sustainable materials, finance, e-commerce and non-profit work, for clients in Hong Kong, the UK, APAC and beyond. Most were delivered with the team at Taksu Digital, where I handled web development, project management and basic SEO. For Good City Foundation, I led the web development team as a freelancer.</p>
    </div>
  </section>
  <section class="blog-list">
    <div class="container"><div class="post-grid row row-cols-1 row-cols-md-2 row-cols-lg-3" data-stagger>
{chr(10).join(list_card(p) for p in P)}
    </div></div>
  </section>
</main>
""" + foot()
os.makedirs(f"{ROOT}/work", exist_ok=True)
open(f"{ROOT}/work/index.html","w").write(page)

for i,p in enumerate(P):
    url = f"{SITE}/work/{p['slug']}/"; t = p.get("title", p["name"])
    img = f"{SITE}/assets/work/{p['img']}" if p['img'] else f"{SITE}/assets/og-image.jpg"
    pn = prev_next([(f"/work/{x['slug']}/", esc(x.get("title", x["name"]))) for x in P], i, "project")
    ld = {"@context":"https://schema.org","@graph":[
      {"@type":"CreativeWork","@id":f"{url}#case","url":url,"name":f"{t} case study","headline":f"{t}: case study",
       "description":p["summary"],"image":img,"inLanguage":"en","genre":"Case study","keywords":", ".join(p["focus"]),
       "author":AUTHOR,"creator":AUTHOR,"about":{"@type":"Thing","name":t}},
      crumbs([("Home",f"{SITE}/"),("Work",f"{SITE}/work/"),(t,url)])]}
    facts = "\n".join(f'          <div><dt>{esc(k)}</dt><dd>{esc(v)}</dd></div>' for k,v in p["facts"])
    phases = "\n".join(f"""          <div class="case-block reveal">
            {'<h2 class="eyebrow">What we delivered</h2>' if j==0 else ''}
            <h3 class="case-h">{esc(t2)}</h3>
            <ul class="case-list">
{chr(10).join('              <li>'+esc(x)+'</li>' for x in items)}
            </ul>
          </div>""" for j,(t2,items) in enumerate(p["phases"]))
    res = ""
    if p["results"] or p["extra_results"]:
        stats = "".join(f'<div class="case-stat"><b>{esc(n)}</b><span>{esc(l)}</span></div>' for n,l in p["results"])
        extra = "".join(f"<li>{esc(x)}</li>" for x in p["extra_results"])
        res = f"""          <div class="case-block reveal">
            <h2 class="eyebrow">Results</h2>
            {('<div class="case-stats" data-stagger>'+stats+'</div>') if stats else ''}
            {('<ul class="case-list">'+extra+'</ul>') if extra else ''}
            <p class="case-note">Team results from the Taksu Digital case study, limited to the web and SEO work.</p>
          </div>"""
    focus = "".join(f"<span>{esc(x)}</span>" for x in p["focus"])
    links = ""
    if p.get("site"): links += f'<a class="btn btn-ghost" href="{p["site"]}" target="_blank" rel="noopener">Visit website ↗</a>'
    if p.get("source"): links += f'<a class="btn btn-ghost" href="{p["source"]}" target="_blank" rel="noopener">Taksu Digital case study ↗</a>'
    if p.get("read"): links += f'<a class="btn btn-ghost" href="{p["read"]}">Read my migration checklist</a>'
    page = head(f"{t} case study | Hendra Trisna", p["summary"], url, "article", ld, img)
    page += f"""
<main id="top">
  <article class="case">
    <section class="case-hero">
      <div class="container">
        <nav class="crumbs reveal" aria-label="Breadcrumb"><a href="/">Home</a><span>/</span><a href="/work/">Work</a></nav>
        <div class="case-intro reveal">
          <span class="tag">{esc(p['tag'])}</span>
          <h1>{esc(t)}</h1>
          <p>{esc(p['summary'])}</p>
        </div>
      </div>
    </section>

    <section class="case-body">
      <div class="container"><div class="row case-grid">
        <div class="col-lg-auto case-side">
        <aside class="case-facts reveal">
          {logo_html(p)}<dl>
{facts}
          </dl>
          <div class="case-links">{links}</div>
        </aside>
        </div>
        <div class="col-lg">
        <div class="case-main">
          <div class="case-block reveal">
            <h2 class="eyebrow">The context</h2>
            <p class="case-lead">{esc(p['context'])}</p>
          </div>
{phases}
{res}
          <div class="case-block reveal">
            <h2 class="eyebrow">How I ran it</h2>
            <ol class="case-steps" data-stagger>
              <li><b>Understand the goal.</b> Clarify what the business needs and agree on priorities with stakeholders.</li>
              <li><b>Scope it clearly.</b> Turn requests into tasks with acceptance criteria the team can build and test.</li>
              <li><b>Build and coordinate.</b> Develop the site and keep designers, developers and the client aligned with regular updates.</li>
              <li><b>QA before launch.</b> Test functionality, responsiveness, speed and SEO basics before anything goes live.</li>
              <li><b>Launch and support.</b> Check release readiness, deploy, then monitor and improve.</li>
            </ol>
          </div>
          <div class="case-block reveal">
            <h2 class="eyebrow">Focus areas</h2>
            <div class="chips">{focus}</div>
          </div>
        </div>
        </div>
      </div></div>
    </section>

    <section class="case-nav">
      <div class="container">
{pn}
        <aside class="post-cta reveal">
          <div><div class="hello">Let’s talk,</div><h2>Planning something similar?</h2><p>Tell me about your project and I’ll help you scope it.</p></div>
          <a href="/#contact" class="btn btn-accent" data-contact-open>Start a conversation</a>
        </aside>
      </div>
    </section>
  </article>
</main>
""" + foot()
    os.makedirs(f"{ROOT}/work/{p['slug']}", exist_ok=True)
    open(f"{ROOT}/work/{p['slug']}/index.html","w").write(page)
# Keep the home page cards in sync with the case studies
home = open(f"{ROOT}/index.html").read()
g0 = home.index('<div class="work-grid row">') + len('<div class="work-grid row">')
g1 = home.index('      </div>\n    </div>\n  </section>', g0)
home = home[:g0] + "\n" + "\n".join(card(p) for p in P) + "\n" + home[g1:]
open(f"{ROOT}/index.html","w").write(home)
print("ok", [p["slug"] for p in P])
