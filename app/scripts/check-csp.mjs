// After a build: every inline <script> in dist/ must be allowed by the CSP hash in public/.htaccess,
// otherwise the theme snippet would be blocked on the live site. Fails the build if not.
import { readFileSync, readdirSync, statSync } from "node:fs";
import { createHash } from "node:crypto";
import { join } from "node:path";
const dist = new URL("../dist/", import.meta.url).pathname;
const csp = readFileSync(new URL("../public/.htaccess", import.meta.url), "utf8");
const files = d => readdirSync(d).flatMap(f => { const p = join(d, f); return statSync(p).isDirectory() ? files(p) : p.endsWith(".html") ? [p] : []; });
const missing = new Set();
for (const f of files(dist)) {
  for (const m of readFileSync(f, "utf8").matchAll(/<script(?![^>]*\bsrc=)(?![^>]*application\/ld\+json)[^>]*>([\s\S]*?)<\/script>/g)) {
    const h = `'sha256-${createHash("sha256").update(m[1]).digest("base64")}'`;
    if (!csp.includes(h)) missing.add(h);
  }
}
if (missing.size) { console.error("Inline script not allowed by the CSP in public/.htaccess. Add:", [...missing].join(" ")); process.exit(1); }
console.log("CSP check ok");
