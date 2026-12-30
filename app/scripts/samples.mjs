// Last build step: each client sample in /samples goes to the site root (samples/bungalow-demo -> /bungalow-demo/)
// as it is, outside the site's own pages: no sitemap, no Indonesian copy, no analytics. The .htaccess in
// each sample keeps it out of search engines.
// CSS and JS are kept by browsers for a year (public/.htaccess), so each gets a name made from its content.
import { cpSync, existsSync, readFileSync, writeFileSync, readdirSync, rmSync } from "node:fs";
import { createHash } from "node:crypto";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildSync } from "esbuild";

const from = fileURLToPath(new URL("../../samples/", import.meta.url));
const dist = fileURLToPath(new URL("../dist/", import.meta.url));
const samples = existsSync(from) ? readdirSync(from, { withFileTypes: true }).filter(d => d.isDirectory()).map(d => d.name) : [];
for (const name of samples) {
  const dir = join(dist, name), page = join(dir, "index.html");
  if (existsSync(dir)) throw new Error(`Sample ${name}: the site already has a page at /${name}/`);
  cpSync(join(from, name), dir, { recursive: true, filter: s => !s.endsWith(".DS_Store") });
  let html = readFileSync(page, "utf8");
  if (/<script(?![^>]*\bsrc=)/.test(html)) throw new Error(`Sample ${name}: inline scripts are blocked by the CSP in public/.htaccess`);
  html = html.replace(/((?:href|src)=")([\w-]+)\.(css|js)"/g, (m, attr, file, ext) => {
    // One minified file, with the @imports of a stylesheet folded in
    const code = buildSync({ entryPoints: [join(dir, `${file}.${ext}`)], bundle: true, minify: true, write: false, external: ["*.woff2"] }).outputFiles[0].text;
    const out = `${file}.${createHash("sha256").update(code).digest("hex").slice(0, 10)}.${ext}`;
    writeFileSync(join(dir, out), code);
    return `${attr}${out}"`;
  });
  writeFileSync(page, html);
  for (const f of readdirSync(dir)) if (/^[\w-]+\.(css|js)$/.test(f)) rmSync(join(dir, f));
  console.log(`Sample ready: /${name}/`);
}
