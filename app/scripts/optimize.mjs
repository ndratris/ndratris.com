// Runs after `astro build`, on dist/ only:
//  1. Bootstrap: keep only the CSS the built pages and site.js actually use.
//  2. Photos: WebP copies of every JPEG/PNG photo (full size and 700px wide). Pages get data-bg-set /
//     data-photo attributes so site.js picks WebP at the right size; the original JPEG stays as fallback.
//  3. Logos: small WebP copies (twice the size they are shown at, for sharp screens).
//  4. CSS and JS: one minified file each, named after its content so browsers can keep it for a year.
import { readFileSync, writeFileSync, readdirSync, statSync, existsSync, rmSync } from "node:fs";
import { createHash } from "node:crypto";
import { join, extname } from "node:path";
import { PurgeCSS } from "purgecss";
import sharp from "sharp";
import { transformSync } from "esbuild";

const dist = new URL("../dist/", import.meta.url).pathname;
const walk = (d, ext) => readdirSync(d).flatMap(f => { const p = join(d, f); return statSync(p).isDirectory() ? walk(p, ext) : ext.includes(extname(p).toLowerCase()) ? [p] : []; });
const pages = walk(dist, [".html"]);
const kb = n => (n / 1024).toFixed(1) + " KB";

// 1. Bootstrap
const bsPath = join(dist, "assets/css/bootstrap.min.css");
const before = statSync(bsPath).size;
const [purged] = await new PurgeCSS().purge({
  css: [bsPath],
  content: [...pages, join(dist, "assets/js/site.js")],
  safelist: { standard: [/^visually-hidden/], greedy: [/^row-cols-/] },
});
writeFileSync(bsPath, `/*! Bootstrap v5.3.9 (https://getbootstrap.com/) | MIT License | unused rules removed at build */\n${purged.css}`);
console.log(`Bootstrap CSS ${kb(before)} -> ${kb(statSync(bsPath).size)}`);

// 2. Photos (logos and icons are small PNGs and stay as they are)
const PHOTO_DIRS = ["assets/work", "assets/about", "assets/services", "assets/cms"].map(d => join(dist, d)).filter(existsSync);
const photos = [...PHOTO_DIRS.flatMap(d => walk(d, [".jpg", ".jpeg", ".png"])), join(dist, "assets/hendra.jpg")].filter(existsSync);
const SMALL = 700;
const sets = {}, original = {}; let saved = 0; // original: WebP copy -> the file it was made from
for (const file of photos) {
  const rel = "/" + file.slice(dist.length);
  // The file type stays in the name of PNG copies: a logo (name.png) and a screenshot (name.jpg) may share a name
  // and a code from the content, so a changed picture gets a new address and no browser shows its old copy
  // (the hero photo keeps its plain name: the page head and the CSS below use it)
  const code = file.endsWith("assets/hendra.jpg") ? "" : "." + createHash("sha256").update(readFileSync(file)).digest("hex").slice(0, 8);
  const base = rel.replace(/\.jpg$/i, "").replace(/\.(jpeg|png)$/i, "-$1") + code;
  if (original[`${base}.webp`]) throw new Error(`${rel} and ${original[`${base}.webp`]} would get the same WebP copy`);
  original[`${base}.webp`] = rel;
  const img = sharp(file); const { width } = await img.metadata();
  const full = await img.clone().webp({ quality: 78, effort: 5 }).toBuffer();
  writeFileSync(join(dist, base + ".webp"), full);
  const set = [`${base}.webp ${width}w`];
  if (width > SMALL * 1.3) {
    writeFileSync(join(dist, `${base}-${SMALL}.webp`), await img.clone().resize({ width: SMALL }).webp({ quality: 78, effort: 5 }).toBuffer());
    set.unshift(`${base}-${SMALL}.webp ${SMALL}w`);
  }
  saved += statSync(file).size - full.length;
  sets[rel] = set.join(", ");
}
console.log(`Photos: ${photos.length} converted to WebP, full-size copies ${kb(saved)} smaller in total`);

// 3. Logos
const logoDir = join(dist, "assets/clients");
const LOGO_MAX = 100; // px tall; the largest is shown at 46
let logoSaved = 0;
for (const file of existsSync(logoDir) ? walk(logoDir, [".png"]) : []) {
  const img = sharp(file); const { height } = await img.metadata();
  const buf = await img.resize({ height: Math.min(height, LOGO_MAX) }).webp({ quality: 90, alphaQuality: 90, effort: 6 }).toBuffer();
  if (buf.length >= statSync(file).size) continue;
  writeFileSync(file.replace(/\.png$/, ".webp"), buf);
  logoSaved += statSync(file).size - buf.length;
  const rel = "/" + file.slice(dist.length);
  sets[rel] = `${rel.replace(/\.png$/, ".webp")} ${LOGO_MAX}w`;
}
console.log(`Logos: ${kb(logoSaved)} smaller`);

for (const p of pages) {
  let s = readFileSync(p, "utf8");
  const o = s;
  s = s.replace(/data-bg="([^"]+)"/g, (m, url) => sets[url] ? `${m} data-bg-set="${sets[url]}"` : m);
  if (sets["/assets/hendra.jpg"]) {
    s = s.replace('id="heroPhoto"', 'id="heroPhoto" data-photo="/assets/hendra.webp"')
         .replace('<link rel="preload" as="image" href="/assets/hendra.jpg" fetchpriority="high">',
                  '<link rel="preload" as="image" href="/assets/hendra.webp" type="image/webp" fetchpriority="high">');
  }
  // <img> tags (logos, pictures in blog posts): the WebP copy, full size
  s = s.replace(/(<img\b[^>]*\ssrc=")(\/assets\/[^"]+)(")/g, (m, a, url, b) => sets[url] ? a + sets[url].split(", ").pop().split(" ")[0] + b : m);
  // Screenshots (they have a sizes attribute): phones get the smaller copy
  s = s.replace(/(<img\b[^>]*?\ssrc="([^"]+)")([^>]*\ssizes=")/g, (m, a, url, b) => {
    const set = sets[original[url]];
    return set?.includes(", ") ? `${a} srcset="${set}"${b}` : m;
  });
  if (s !== o) writeFileSync(p, s);
}
// Hero photo is a CSS background: browsers that understand image-set() get WebP, the rest keep the JPEG
if (sets["/assets/hendra.jpg"]) {
  const cssPath = join(dist, "assets/css/site.css");
  const ws = 'image-set(url("/assets/hendra.webp") type("image/webp"), url("/assets/hendra.jpg") type("image/jpeg"))';
  writeFileSync(cssPath, readFileSync(cssPath, "utf8") + `\n@supports (background-image: ${ws}) { .hero-photo{background-image:${ws}} }\n`);
}

// 4. CSS and JS bundles
const hash = s => createHash("sha256").update(s).digest("hex").slice(0, 10);
const cssFiles = ["fonts", "bootstrap.min", "site"].map(f => join(dist, `assets/css/${f}.css`));
const css = transformSync(cssFiles.map(f => readFileSync(f, "utf8")).join("\n"), { loader: "css", minify: true, legalComments: "inline" }).code;
const jsFile = join(dist, "assets/js/site.js");
const js = transformSync(readFileSync(jsFile, "utf8"), { loader: "js", minify: true, target: "es2022" }).code;
const cssUrl = `/assets/css/site.${hash(css)}.css`, jsUrl = `/assets/js/site.${hash(js)}.js`;
const oldCss = cssFiles.reduce((n, f) => n + statSync(f).size, 0), oldJs = statSync(jsFile).size;
for (const f of [...cssFiles, jsFile]) rmSync(f);
writeFileSync(join(dist, cssUrl), css);
writeFileSync(join(dist, jsUrl), js);
// The two fonts every page shows first
const preload = ["instrument-serif-latin-400-normal", "inter-latin-400-normal"]
  .map(f => `<link rel="preload" as="font" type="font/woff2" href="/assets/fonts/${f}.woff2" crossorigin>`).join("\n");
for (const p of pages) {
  const s = readFileSync(p, "utf8");
  const out = s.replace(/(?:<link rel="stylesheet" href="\/assets\/css\/[^"]+">\s*)+/, `${preload}\n<link rel="stylesheet" href="${cssUrl}">\n`)
    .replace('src="/assets/js/site.js"', `src="${jsUrl}"`);
  if (!out.includes(cssUrl) || !out.includes(jsUrl) || /href="\/assets\/css\/(?:fonts|bootstrap|site)\.(?:min\.)?css"/.test(out)) throw new Error(`CSS or JS link not found in ${p}`);
  writeFileSync(p, out);
}
console.log(`CSS ${kb(oldCss)} in 3 files -> ${kb(css.length)} in 1; JS ${kb(oldJs)} -> ${kb(js.length)}`);
