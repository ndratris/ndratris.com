// Copies the shared static files into public/ before each build or dev run:
// site assets from the repo root, Bootstrap CSS and the self-hosted fonts.
import { cpSync, mkdirSync, readFileSync, writeFileSync, rmSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const app = join(dirname(fileURLToPath(import.meta.url)), "..");
const root = join(app, "..");
const pub = join(app, "public");
const nm = join(app, "node_modules");

rmSync(join(pub, "assets"), { recursive: true, force: true });
cpSync(join(root, "assets"), join(pub, "assets"), { recursive: true, filter: s => !s.endsWith(".gitkeep") });
cpSync(join(root, "site.webmanifest"), join(pub, "site.webmanifest"));
cpSync(join(nm, "bootstrap/dist/css/bootstrap.min.css"), join(pub, "assets/css/bootstrap.min.css"));

// Fonts: latin subset only, same families and weights as the Google Fonts link they replace
const LATIN = readFileSync(join(nm, "@fontsource/inter/400.css"), "utf8").match(/inter-latin-400-normal \*\/[^}]*unicode-range:([^;]*)/)[1].trim();
const FONTS = [
  ["Caveat", "caveat", 500, "normal"], ["Caveat", "caveat", 700, "normal"],
  ["Instrument Serif", "instrument-serif", 400, "normal"], ["Instrument Serif", "instrument-serif", 400, "italic"],
  ["Inter", "inter", 400, "normal"], ["Inter", "inter", 500, "normal"], ["Inter", "inter", 600, "normal"],
];
mkdirSync(join(pub, "assets/fonts"), { recursive: true });
const css = FONTS.map(([family, pkg, w, style]) => {
  const file = `${pkg}-latin-${w}-${style}.woff2`;
  cpSync(join(nm, "@fontsource", pkg, "files", file), join(pub, "assets/fonts", file));
  return `@font-face{font-family:"${family}";font-style:${style};font-weight:${w};font-display:swap;src:url(/assets/fonts/${file}) format("woff2");unicode-range:${LATIN}}`;
}).join("\n");
writeFileSync(join(pub, "assets/css/fonts.css"), css + "\n");
console.log("public/ ready");
