export const SITE = "https://ndratris.com";
export const AUTHOR = { "@type": "Person", "@id": `${SITE}/#person`, name: "Hendra Trisna Yadi", url: `${SITE}/` };
export const crumbs = (items: [string, string][]) => ({
  "@type": "BreadcrumbList",
  itemListElement: items.map(([name, item], i) => ({ "@type": "ListItem", position: i + 1, name, item })),
});
// JSON-LD that is safe inside <script>: "<" is escaped so CMS text can never close the tag
export const jsonLd = (ld: unknown) => JSON.stringify(ld, null, 2).replace(/</g, "\\u003c");
export const words = (html: string) => html.replace(/<[^>]+>/g, " ").split(/\s+/).filter(Boolean).length;
export const readMins = (html: string) => Math.max(1, Math.round(words(html) / 220));
const MONTHS = ["January","February","March","April","May","June","July","August","September","October","November","December"];
export const humanDate = (iso: string) => { const [y, m, d] = iso.slice(0, 10).split("-").map(Number); return `${d} ${MONTHS[m - 1]} ${y}`; };
// HTML partials copied from the original static pages
const raw = import.meta.glob("../partials/*.html", { eager: true, query: "?raw", import: "default" }) as Record<string, string>;
export const partial = (name: string) => raw[`../partials/${name}.html`];
// Google tag (loads Google Analytics) on every page. Its inline part and Google's addresses are allowed in the CSP in public/.htaccess.
const GOOGLE_TAG = `<script async src="https://www.googletagmanager.com/gtm.js?id=GTM-PRZQGFNB"></script>
<script>
  window.dataLayer = window.dataLayer || [];
  function gtag(){dataLayer.push(arguments);}
  gtag('js', new Date());
</script>`;
export const ASSETS = `<link rel="stylesheet" href="/assets/css/fonts.css">
<link rel="stylesheet" href="/assets/css/bootstrap.min.css">
<link rel="stylesheet" href="/assets/css/site.css">
${GOOGLE_TAG}`;
export const THEME_BOOT = `(function(d){d.classList.add("rv-on");try{if(localStorage.getItem("theme")==="dark")d.setAttribute("data-theme","dark")}catch(e){}})(document.documentElement)`;
// Plain text from WordPress HTML (titles, excerpts): drop tags and decode entities; Astro re-escapes on output
const NAMED: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", hellip: "…", ndash: "–", mdash: "—", lsquo: "‘", rsquo: "’", ldquo: "“", rdquo: "”" };
export const plain = (s: string) => s.replace(/<[^>]+>/g, "")
  .replace(/&#(x[0-9a-f]+|\d+);/gi, (_, n) => String.fromCodePoint(n[0].toLowerCase() === "x" ? parseInt(n.slice(1), 16) : Number(n)))
  .replace(/&([a-z]+);/gi, (m, n) => NAMED[n.toLowerCase()] ?? m).trim();
// Search results cut titles at about 60 characters: the name is added only when it fits
export const pageTitle = (t: string) => (t.length + 16 <= 60 ? `${t} | Hendra Trisna` : t);
export const escapeHtml = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
// Links typed in WordPress: site paths, anchors, http(s), mailto and tel only
export const safeHref = (href: string) => /^(https?:\/\/|\/|#|mailto:|tel:)/i.test(href.trim()) && !/["<>\s]/.test(href.trim()) ? href.trim() : "#";
export const plainText = (s: string) => s.replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#0?39;|&rsquo;/g, "’").trim();
