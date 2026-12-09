// Static build of ndratris.com. Content comes from src/data (seed) or src/data/cms
// (written by scripts/fetch-cms.mjs from headless WordPress). Output: dist/
import { defineConfig } from "astro/config";

export default defineConfig({
  site: "https://ndratris.com",
  output: "static",
  trailingSlash: "always",
  build: { format: "directory", assets: "_astro" },
  // Keep markup exactly as written: the Indonesian build (tools/i18n) matches English text blocks verbatim
  compressHTML: false,
  devToolbar: { enabled: false },
});
