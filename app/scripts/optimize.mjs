// Runs after `astro build`, on dist/ only:
//  1. Bootstrap: keep only the CSS the built pages and site.js actually use.
//  2. Photos: WebP copies of every JPEG/PNG photo (full size and 700px wide). Pages get data-bg-set /
//     data-photo attributes so site.js picks WebP at the right size; the original JPEG stays as fallback.
import { readFileSync, writeFileSync, readdirSync, statSync, existsSync } from "node:fs";
import { join, extname } from "node:path";
import { PurgeCSS } from "purgecss";
import sharp from "sharp";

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
const PHOTO_DIRS = ["assets/work", "assets/about", "assets/cms"].map(d => join(dist, d)).filter(existsSync);
const photos = [...PHOTO_DIRS.flatMap(d => walk(d, [".jpg", ".jpeg", ".png"])), join(dist, "assets/hendra.jpg")].filter(existsSync);
const SMALL = 700;
const sets = {}; let saved = 0;
for (const file of photos) {
  const rel = "/" + file.slice(dist.length);
  const base = rel.replace(/\.(jpe?g|png)$/i, "");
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

for (const p of pages) {
  let s = readFileSync(p, "utf8");
  const o = s;
  s = s.replace(/data-bg="([^"]+)"/g, (m, url) => sets[url] ? `${m} data-bg-set="${sets[url]}"` : m);
  if (sets["/assets/hendra.jpg"]) {
    s = s.replace('id="heroPhoto"', 'id="heroPhoto" data-photo="/assets/hendra.webp"')
         .replace('<link rel="preload" as="image" href="/assets/hendra.jpg" fetchpriority="high">',
                  '<link rel="preload" as="image" href="/assets/hendra.webp" type="image/webp" fetchpriority="high">');
  }
  if (s !== o) writeFileSync(p, s);
}
// Hero photo is a CSS background: browsers that understand image-set() get WebP, the rest keep the JPEG
if (sets["/assets/hendra.jpg"]) {
  const cssPath = join(dist, "assets/css/site.css");
  const ws = 'image-set(url("/assets/hendra.webp") type("image/webp"), url("/assets/hendra.jpg") type("image/jpeg"))';
  writeFileSync(cssPath, readFileSync(cssPath, "utf8") + `\n@supports (background-image: ${ws}) { .hero-photo{background-image:${ws}} }\n`);
}
