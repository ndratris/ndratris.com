// Pulls content from headless WordPress (WPGraphQL + ACF) into src/data/cms/*.json
// and downloads the images it uses into public/assets/cms/.
//
//   WP_GRAPHQL_URL=https://cms.ndratris.com/graphql node scripts/fetch-cms.mjs
//
// Without WP_GRAPHQL_URL it does nothing and the build uses the seed files in src/data/.
// Any error stops the build, so a broken CMS never replaces the live site with an empty one.
import { mkdirSync, rmSync, writeFileSync, readFileSync } from "node:fs";
import { dirname, join, extname } from "node:path";
import { fileURLToPath } from "node:url";
import { inline, article } from "./clean.mjs";

const app = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = join(app, "src/data/cms");
const IMG = join(app, "public/assets/cms");
const API = process.env.WP_GRAPHQL_URL;

rmSync(OUT, { recursive: true, force: true });
if (!API) { console.log("WP_GRAPHQL_URL not set: building from seed content in src/data/"); process.exit(0); }
if (!/^https:\/\//.test(API) && !/^http:\/\/(localhost|127\.0\.0\.1)[:/]/.test(API)) throw new Error("WP_GRAPHQL_URL must use https");
const CMS_HOST = new URL(API).host;

async function gql(query) {
  const headers = { "Content-Type": "application/json", Accept: "application/json" };
  // Optional: WordPress application password for a read-only "builder" user, if the API is locked down
  if (process.env.WP_AUTH) headers.Authorization = "Basic " + Buffer.from(process.env.WP_AUTH).toString("base64");
  const res = await fetch(API, { method: "POST", headers, body: JSON.stringify({ query }), signal: AbortSignal.timeout(30000) });
  if (!res.ok) throw new Error(`WordPress GraphQL HTTP ${res.status}: ${(await res.text()).slice(0, 500)}`);
  const json = await res.json();
  if (json.errors?.length) throw new Error("WordPress GraphQL: " + json.errors.map(e => e.message).join("; "));
  return json.data;
}

// Images: only from the CMS host, only common image types, at most 15 MB each
mkdirSync(IMG, { recursive: true });
const IMAGE_TYPES = new Set([".jpg", ".jpeg", ".png", ".webp", ".avif", ".gif"]); // no SVG: it can contain scripts
const fetched = new Map();
async function localImage(url) {
  if (!url) return null;
  const u = new URL(url, API);
  if (u.host !== CMS_HOST) throw new Error(`Image from unexpected host: ${u.host}`);
  if (fetched.has(u.pathname)) return fetched.get(u.pathname);
  const ext = extname(u.pathname).toLowerCase();
  if (!IMAGE_TYPES.has(ext)) throw new Error(`Unexpected image type: ${u.pathname}`);
  // Keep the upload folder in the name (2026-12-photo.jpg): two uploads may share a file name
  const name = decodeURIComponent(u.pathname).replace(/^.*\/uploads\//, "").replace(/[^a-zA-Z0-9._-]/g, "-").toLowerCase();
  const res = await fetch(u, { signal: AbortSignal.timeout(60000), redirect: "error" });
  if (!res.ok) throw new Error(`Image ${u.pathname}: HTTP ${res.status}`);
  if (!/^image\//.test(res.headers.get("content-type") || "")) throw new Error(`Not an image: ${u.pathname}`);
  const buf = Buffer.from(await res.arrayBuffer());
  if (buf.length > 15e6) throw new Error(`Image too large: ${u.pathname}`);
  writeFileSync(join(IMG, name), buf);
  fetched.set(u.pathname, `/assets/cms/${name}`);
  return `/assets/cms/${name}`;
}
// Search title, description, social image and noindex: Yoast SEO first (when filled in on that item),
// then the item's own "Search" fields, then the page's default wording
async function seo(y, title, description) {
  let image = null;
  if (y?.image) {
    try { image = await localImage(y.image); }
    catch (e) { console.warn(`Yoast social image skipped (${e.message}): upload it to the WordPress media library`); }
  }
  return { title: text(y?.title) || text(title) || null, description: text(y?.description) || text(description) || null, image, noindex: !!y?.noindex };
}
// Blog post body: cleaned, with its pictures copied to the site (and loaded only when scrolled to)
async function body(html) {
  let out = article(html, CMS_HOST);
  for (const tag of new Set(out.match(/<img\b[^>]*>/g) || [])) {
    const src = tag.match(/\ssrc="([^"]+)"/)?.[1];
    // WordPress puts a resized copy in the article (photo-1024x576.jpg): use the original upload, so it stays sharp
    const url = src ? src.replace(/&amp;/g, "&") : null, full = url?.replace(/-\d+x\d+(\.[a-z]+)$/i, "$1");
    let local = null;
    if (full && full !== url) { try { local = await localImage(full); } catch { /* no original: keep the resized copy */ } }
    if (url && !local) local = await localImage(url);
    out = out.replaceAll(tag, local ? tag.replace(src, local).replace(/\s*\/?>$/, "") + `${/\salt=/.test(tag) ? "" : ' alt=""'} loading="lazy" decoding="async">` : "");
  }
  return out;
}

// ACF textarea helpers (free ACF has no repeaters, so lists are one item per line)
const lines = s => (s || "").split(/\r?\n/).map(l => l.trim()).filter(Boolean);
const pairs = (s, keys) => lines(s).map(l => { const v = l.split("|").map(x => x.trim()); return Object.fromEntries(keys.map((k, i) => [k, v[i] ?? ""])); });
// "## Phase title" starts a phase; every other line is an item ("- " optional)
const phases = s => lines(s).reduce((out, l) => {
  if (l.startsWith("#")) out.push({ title: l.replace(/^#+\s*/, ""), items: [] });
  else if (out.length) out[out.length - 1].items.push(l.replace(/^[-*]\s*/, ""));
  return out;
}, []);
// Plain text (Astro escapes it again): no tags, entities decoded
const text = s => inline(s).replace(/<br>/g, " ").replace(/<[^>]+>/g, "").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&amp;/g, "&").trim();
// ACF select fields come back as ["value"] (WPGraphQL for ACF) or "value"
const one = v => (Array.isArray(v) ? v[0] : v);
const safeUrl = u => (u && /^(https?:\/\/|\/(?!\/))/.test(u) ? u : null);

const seedHome = JSON.parse(readFileSync(join(app, "src/data/home.json"), "utf8"));
const camel = s => s.replace(/_([a-z0-9])/g, (_, c) => c.toUpperCase());
const TEXTS = Object.keys(seedHome.text);
// Fields with an Indonesian twin (name_id) in WordPress: see $bilingual in cms/ndratris-headless.php
const NOT_TRANSLATED = new Set(["linkedin_url", "maps_url", "footer_email", "ebook_link", "reviews_link", "reviews"]);
const HOME_ID = ["hello", "heading", "heading_hidden", "lead", "photo_alt", "stats", "services", "roles", "seo_title", "seo_description",
  ...TEXTS.filter(k => !NOT_TRANSLATED.has(k))];
const PROJECT_ID = ["tag", "card_text", "display_title", "summary", "context", "facts", "phases", "results", "extra_results", "results_note", "focus",
  "shot_1_caption", "shot_2_caption", "shot_3_caption", "source_label", "read_label", "logo_alt", "seo_title", "seo_description"];
const ids = list => list.map(k => camel(k + "_id")).join(" ");
const IMAGE = "node { sourceUrl mediaDetails { width height } altText }";
const data = await gql(`{
  projects(first: 100, where: { status: PUBLISH, orderby: { field: MENU_ORDER, order: ASC } }) {
    nodes { slug title menuOrder modified yoast { title description image noindex }
      projectFields { displayTitle tag style size cardText summary context facts phases results extraResults focus
        websiteUrl caseStudyUrl readMoreUrl aiSummary logoAlt logoHeight logoWhite seoTitle seoDescription inMenu sourceLabel readLabel resultsNote ${ids(PROJECT_ID)}
        ${[1, 2, 3].map(k => `shot${k} { ${IMAGE} } shot${k}Caption`).join(" ")}
        cardImage { ${IMAGE} } logo { ${IMAGE} } } } }
  posts(first: 100, where: { status: PUBLISH }) {
    nodes { slug title excerpt content date modified categories(first: 1) { nodes { name } }
      featuredImage { node { sourceUrl } } postFields { seoTitle seoDescription seoTitleId seoDescriptionId titleId excerptId contentId indonesianOnly } yoast { title description image noindex } } }
  clients(first: 100, where: { status: PUBLISH, orderby: { field: MENU_ORDER, order: ASC } }) {
    nodes { title clientFields { clientHeight clientWhite } featuredImage { ${IMAGE} } } }
  turnstileSiteKey
  homeSettings: page(id: "/home-settings/", idType: URI) { yoast { title description image noindex } homeFields { seoTitle seoDescription hello heading headingHidden lead photoAlt stats services roles contactFormId translations
    ${TEXTS.map(camel).join(" ")} ${ids(HOME_ID)}
    ${[1, 2, 3, 4].map(n => `aboutImage${n} { ${IMAGE} }`).join(" ")} heroPhoto { ${IMAGE} } shareImage { ${IMAGE} } } }
}`);

// Indonesian typed in WordPress: [English as on the page, Indonesian] pairs and whole Indonesian articles.
// tools/i18n/i18n.py splits multi-line pairs into lines, paragraphs and "a | b" cells, and uses them for /id/.
const idPairs = [], idDefaults = [], idBodies = {};
const pageTitle = t => (t.length + 16 <= 60 ? `${t} | Hendra Trisna` : t);
const plainLines = s => (s || "").split(/\r?\n/).map(l => text(l)).join("\n").trim();
const htmlLines = s => (s || "").split(/\r?\n/).map(inline).join("\n").trim();
const pair = (en, id) => { if (en && id && en.trim() && id.trim()) idPairs.push([en.trim(), id.trim()]); };

const projects = [];
for (const [i, n] of data.projects.nodes.entries()) {
  const f = n.projectFields || {};
  const logo = f.logo?.node;
  const h = Number(f.logoHeight) || 34;
  const shots = [];
  for (const k of [1, 2, 3]) {
    const s = f[`shot${k}`]?.node;
    if (s) shots.push({ src: await localImage(s.sourceUrl), alt: text(s.altText) || `${text(n.title)} website`, caption: text(f[`shot${k}Caption`]),
      width: s.mediaDetails?.width || 1440, height: s.mediaDetails?.height || 900 });
  }
  projects.push({
    slug: n.slug, name: text(n.title), title: text(f.displayTitle) || null, tag: text(f.tag),
    style: ["light", "dark", "accent"].includes(one(f.style)) ? one(f.style) : "light",
    size: ["lg", "sm", "xl"].includes(one(f.size)) ? one(f.size) : "sm",
    order: n.menuOrder ?? i, card: text(f.cardText), summary: text(f.summary), context: text(f.context),
    facts: pairs(f.facts, ["label", "value"]), phases: phases(f.phases), results: pairs(f.results, ["value", "label"]),
    extra_results: lines(f.extraResults), focus: (f.focus || "").split(",").map(x => x.trim()).filter(Boolean),
    site: safeUrl(f.websiteUrl), source: safeUrl(f.caseStudyUrl), read: safeUrl(f.readMoreUrl),
    image: await localImage(f.cardImage?.node?.sourceUrl),
    logo: logo ? { src: await localImage(logo.sourceUrl), alt: f.logoAlt || `${text(n.title)} logo`, height: h,
      width: Math.round((logo.mediaDetails?.width || h) * h / (logo.mediaDetails?.height || h)), class: f.logoWhite ? "logo-white" : null } : null,
    shots, llms: text(f.aiSummary) || null, modified: n.modified,
    menu: !!f.inMenu, sourceLabel: text(f.sourceLabel) || null, readLabel: text(f.readLabel) || null, resultsNote: text(f.resultsNote) || null,
    seo: await seo(n.yoast, f.seoTitle, f.seoDescription),
  });
  const p = projects.at(-1), idOf = k => plainLines(f[camel(k + "_id")]);
  for (const k of PROJECT_ID) if (!k.startsWith("seo_") && k !== "focus") pair(plainLines(f[camel(k)]), idOf(k));
  pair(plainLines(f.focus).replace(/\s*,\s*/g, "\n"), idOf("focus").replace(/\s*,\s*/g, "\n"));
  const t = p.title || p.name, tId = idOf("display_title") || t;
  pair(p.seo.title || pageTitle(`${t} case study`), idOf("seo_title"));
  // Fallback only, when there is no saved translation of the page title yet
  if (!p.seo.title) idDefaults.push([pageTitle(`${t} case study`), pageTitle(`Studi kasus ${tId}`)]);
  pair(p.seo.description || p.summary, idOf("seo_description") || (p.seo.description ? "" : idOf("summary")));
}
const posts = [];
for (const n of data.posts.nodes) {
  const f = n.postFields || {};
  const p = {
    slug: n.slug, title: inline(n.title), tag: inline(n.categories?.nodes?.[0]?.name || "Notes"),
    excerpt: inline(n.excerpt), content: await body(n.content), date: n.date, modified: n.modified,
    image: await localImage(n.featuredImage?.node?.sourceUrl),
    seo: await seo(n.yoast, f.seoTitle, f.seoDescription), idOnly: !!f.indonesianOnly,
  };
  posts.push(p);
  if (p.idOnly) continue; // already in Indonesian
  const tId = inline(f.titleId || ""), exId = inline(f.excerptId || ""), strip = s => text(s);
  pair(p.title, tId);
  pair(p.excerpt, exId);
  if (!p.seo.title && tId && pageTitle(strip(p.title)) !== strip(p.title)) pair(pageTitle(strip(p.title)), pageTitle(strip(tId)));
  if (p.seo.title) pair(p.seo.title, text(f.seoTitleId));
  else if (text(f.seoTitleId) && pageTitle(strip(p.title)) !== strip(p.title)) pair(pageTitle(strip(p.title)), text(f.seoTitleId));
  pair(p.seo.description || strip(p.excerpt), text(f.seoDescriptionId) || (p.seo.description ? "" : strip(exId)));
  if ((f.contentId || "").trim()) idBodies[`/blog/${n.slug}/`] = await body(f.contentId);
}
const logos = [];
for (const n of data.clients.nodes) {
  const img = n.featuredImage?.node;
  if (!img) { console.warn(`Client logo "${text(n.title)}" has no featured image: skipped`); continue; }
  const height = Math.min(48, Number(n.clientFields?.clientHeight) || 34), size = img.mediaDetails || {};
  logos.push({ name: text(n.title), src: await localImage(img.sourceUrl), height,
    width: Math.round((size.width || height) * height / (size.height || height)), class: n.clientFields?.clientWhite ? "logo-white" : null });
}
const h = data.homeSettings?.homeFields;
if (!h) throw new Error('The "Home settings" page is missing in WordPress: open the dashboard once to create it again');
const cells = (s, keys) => pairs(s, keys).map(r => Object.fromEntries(Object.entries(r).map(([k, v]) => [k, inline(v)])));
// Text left empty in WordPress keeps the wording in src/data/home.json. Lines and paragraphs stay as typed.
const texts = Object.fromEntries(TEXTS.map(k => [k, (h[camel(k)] || "").trim() ? h[camel(k)].split(/\r?\n/).map(inline).join("\n").trim() : seedHome.text[k]]));
// Reviewer photos pasted as a WordPress media link are saved with the site like every other picture
for (const u of new Set(texts.reviews.match(/https?:\/\/[^\s|]+/g) || []))
  if (new URL(u).host === CMS_HOST) texts.reviews = texts.reviews.replaceAll(u, await localImage(u));
const aboutImages = [];
for (const n of [1, 2, 3, 4]) aboutImages.push(await localImage(h[`aboutImage${n}`]?.node?.sourceUrl) || seedHome.aboutImages[n - 1]);
// Banner photo and default share image: an upload in WordPress replaces the file, cropped to the size the site expects
async function replaceAsset(img, file, width, height) {
  const local = await localImage(img?.sourceUrl);
  if (!local) return;
  const sharp = (await import("sharp")).default;
  await sharp(join(app, "public", local)).rotate().resize(width, height, { fit: "cover", position: "attention" })
    .jpeg({ quality: 84, mozjpeg: true }).toFile(join(app, "public/assets", file));
  console.log(`WordPress: ${file} replaced`);
}
await replaceAsset(h.heroPhoto?.node, "hendra.jpg", 993, 1494);
await replaceAsset(h.shareImage?.node, "og-image.jpg", 1200, 630);
const homeSeo = await seo(data.homeSettings.yoast, h.seoTitle, h.seoDescription);
for (const k of TEXTS) if (!NOT_TRANSLATED.has(k)) pair(texts[k], htmlLines(h[camel(k + "_id")]));
const home = {
  ...seedHome, text: texts, aboutImages, logos: logos.length ? logos : seedHome.logos,
  seo: { title: homeSeo.title || seedHome.seo.title, description: homeSeo.description || seedHome.seo.description, image: homeSeo.image },
  hello: inline(h.hello) || seedHome.hello, heading: inline(h.heading) || seedHome.heading,
  headingHidden: h.headingHidden ? " " + inline(h.headingHidden) : seedHome.headingHidden,
  lead: inline(h.lead) || seedHome.lead, photoAlt: text(h.photoAlt) || seedHome.photoAlt,
  stats: h.stats ? cells(h.stats, ["value", "suffix", "label", "note"]).map(s => ({ ...s, value: Number(s.value) || 0 })) : seedHome.stats,
  services: h.services ? cells(h.services, ["title", "text"]) : seedHome.services,
  roles: h.roles ? cells(h.roles, ["when", "title", "company", "text"]) : seedHome.roles,
  formId: h.contactFormId ? String(h.contactFormId).replace(/\D/g, "") : null,
  turnstileKey: data.turnstileSiteKey ? String(data.turnstileSiteKey).replace(/[^\w-]/g, "") : null,
};
pair(home.hello, inline(h.helloId)); pair(home.heading, inline(h.headingId)); pair(home.headingHidden, inline(h.headingHiddenId));
pair(home.lead, inline(h.leadId)); pair(home.photoAlt, text(h.photoAltId));
for (const k of ["stats", "services", "roles"]) pair(h[k] ? htmlLines(h[k]) : "", htmlLines(h[k + "Id"]));
pair(home.seo.title, text(h.seoTitleId)); pair(home.seo.description, text(h.seoDescriptionId));
// "English => Indonesian" lines, used by tools/i18n/i18n.py for the /id/ pages
const translations = Object.fromEntries(lines(h.translations).map(l => l.split(/\s*=>\s*/)).filter(x => x.length === 2 && x[0] && x[1]).map(x => x.map(inline)));

if (!projects.length) throw new Error("WordPress returned no projects: refusing to build an empty /work/");
if (!posts.some(p => !p.idOnly)) throw new Error("WordPress returned no posts: refusing to build an empty /blog/");
for (const p of projects) if (!/^[a-z0-9-]+$/.test(p.slug)) throw new Error(`Bad project slug: ${p.slug}`);
for (const p of posts) if (!/^[a-z0-9-]+$/.test(p.slug)) throw new Error(`Bad post slug: ${p.slug}`);

mkdirSync(OUT, { recursive: true });
writeFileSync(join(OUT, "projects.json"), JSON.stringify(projects, null, 1));
writeFileSync(join(OUT, "posts.json"), JSON.stringify(posts, null, 1));
writeFileSync(join(OUT, "home.json"), JSON.stringify(home, null, 1));
writeFileSync(join(OUT, "translations.json"), JSON.stringify(translations, null, 1));
writeFileSync(join(OUT, "id-pairs.json"), JSON.stringify(idPairs, null, 1));
writeFileSync(join(OUT, "id-bodies.json"), JSON.stringify(idBodies, null, 1));
writeFileSync(join(OUT, "id-defaults.json"), JSON.stringify(idDefaults, null, 1));
console.log(`WordPress: ${projects.length} projects, ${posts.length} posts`);
