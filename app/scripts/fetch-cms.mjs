// Pulls content from headless WordPress (WPGraphQL + ACF) into src/data/cms/*.json
// and downloads the images it uses into public/assets/cms/.
//
//   WP_GRAPHQL_URL=https://cms.ndratris.com/graphql node scripts/fetch-cms.mjs
//
// Without WP_GRAPHQL_URL it does nothing and the build uses the seed files in src/data/.
// Any error stops the build, so a broken CMS never replaces the live site with an empty one.
import { mkdirSync, rmSync, writeFileSync, readFileSync } from "node:fs";
import { dirname, join, basename, extname } from "node:path";
import { fileURLToPath } from "node:url";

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
  if (!res.ok) throw new Error(`WordPress GraphQL HTTP ${res.status}`);
  const json = await res.json();
  if (json.errors?.length) throw new Error("WordPress GraphQL: " + json.errors.map(e => e.message).join("; "));
  return json.data;
}

// Images: only from the CMS host, only common image types, at most 15 MB each
mkdirSync(IMG, { recursive: true });
const IMAGE_TYPES = new Set([".jpg", ".jpeg", ".png", ".webp", ".avif", ".svg", ".gif"]);
async function localImage(url) {
  if (!url) return null;
  const u = new URL(url);
  if (u.host !== CMS_HOST) throw new Error(`Image from unexpected host: ${u.host}`);
  const ext = extname(u.pathname).toLowerCase();
  if (!IMAGE_TYPES.has(ext)) throw new Error(`Unexpected image type: ${u.pathname}`);
  const name = basename(u.pathname).replace(/[^a-zA-Z0-9._-]/g, "-");
  const res = await fetch(u, { signal: AbortSignal.timeout(60000) });
  if (!res.ok) throw new Error(`Image ${u.pathname}: HTTP ${res.status}`);
  const buf = Buffer.from(await res.arrayBuffer());
  if (buf.length > 15e6) throw new Error(`Image too large: ${u.pathname}`);
  writeFileSync(join(IMG, name), buf);
  return `/assets/cms/${name}`;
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
const text = s => (s || "").replace(/<[^>]+>/g, "").replace(/&#8217;/g, "’").replace(/&#8216;/g, "‘").replace(/&#8220;/g, "“").replace(/&#8221;/g, "”").replace(/&#8211;/g, "–").replace(/&#038;|&amp;/g, "&").replace(/&nbsp;/g, " ").trim();
// ACF select fields come back as ["value"] (WPGraphQL for ACF) or "value"
const one = v => (Array.isArray(v) ? v[0] : v);
const safeUrl = u => (u && /^(https?:\/\/|\/)/.test(u) ? u : null);

const IMAGE = "node { sourceUrl mediaDetails { width height } altText }";
const data = await gql(`{
  projects(first: 100, where: { status: PUBLISH, orderby: { field: MENU_ORDER, order: ASC } }) {
    nodes { slug title menuOrder
      projectFields { displayTitle tag style size cardText summary context facts phases results extraResults focus
        websiteUrl caseStudyUrl readMoreUrl aiSummary logoAlt logoHeight logoWhite
        cardImage { ${IMAGE} } logo { ${IMAGE} } } } }
  posts(first: 100, where: { status: PUBLISH }) {
    nodes { slug title excerpt content date categories(first: 1) { nodes { name } } } }
  homeSettings: page(id: "/home-settings/", idType: URI) { homeFields { seoTitle seoDescription hello heading headingHidden lead photoAlt stats services roles contactFormId } }
}`);

const projects = [];
for (const [i, n] of data.projects.nodes.entries()) {
  const f = n.projectFields || {};
  const logo = f.logo?.node;
  const h = Number(f.logoHeight) || 34;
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
    llms: text(f.aiSummary) || null,
  });
}
const posts = data.posts.nodes.map(n => ({
  slug: n.slug, title: n.title, tag: n.categories?.nodes?.[0]?.name || "Notes",
  excerpt: text(n.excerpt), content: n.content || "", date: n.date,
}));
const seedHome = JSON.parse(readFileSync(join(app, "src/data/home.json"), "utf8"));
const h = data.homeSettings?.homeFields;
const home = h ? {
  ...seedHome,
  seo: { title: text(h.seoTitle) || seedHome.seo.title, description: text(h.seoDescription) || seedHome.seo.description },
  hello: h.hello || seedHome.hello, heading: h.heading || seedHome.heading, headingHidden: h.headingHidden ?? seedHome.headingHidden,
  lead: h.lead || seedHome.lead, photoAlt: text(h.photoAlt) || seedHome.photoAlt,
  stats: h.stats ? pairs(h.stats, ["value", "suffix", "label", "note"]).map(s => ({ ...s, value: Number(s.value) || 0 })) : seedHome.stats,
  services: h.services ? pairs(h.services, ["title", "text"]) : seedHome.services,
  roles: h.roles ? pairs(h.roles, ["when", "title", "company", "text"]) : seedHome.roles,
  formId: h.contactFormId ? String(h.contactFormId).replace(/\D/g, "") : null,
} : seedHome;

if (!projects.length) throw new Error("WordPress returned no projects: refusing to build an empty /work/");
if (!posts.length) throw new Error("WordPress returned no posts: refusing to build an empty /blog/");
for (const p of projects) if (!/^[a-z0-9-]+$/.test(p.slug)) throw new Error(`Bad project slug: ${p.slug}`);
for (const p of posts) if (!/^[a-z0-9-]+$/.test(p.slug)) throw new Error(`Bad post slug: ${p.slug}`);

mkdirSync(OUT, { recursive: true });
writeFileSync(join(OUT, "projects.json"), JSON.stringify(projects, null, 1));
writeFileSync(join(OUT, "posts.json"), JSON.stringify(posts, null, 1));
writeFileSync(join(OUT, "home.json"), JSON.stringify(home, null, 1));
console.log(`WordPress: ${projects.length} projects, ${posts.length} posts`);
