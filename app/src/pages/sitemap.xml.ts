// English sitemap. tools/i18n then adds the /id/ pages and hreflang links.
import { projects, allPosts, posts } from "../lib/data";
import { SITE } from "../lib/util";
import { services, TEXT_UPDATED, LEGAL_UPDATED } from "../lib/services";
const today = new Date().toISOString().slice(0, 10);
const newest = posts[0]?.date.slice(0, 10) || today;
export const GET = () => {
  const urls: [string, string, string, string?][] = [
    [`${SITE}/`, today, "1.0", `${SITE}/assets/hendra.jpg`],
    [`${SITE}/blog/`, newest, "0.8"],
    ...posts.filter(p => !p.seo?.noindex).map(p => [`${SITE}/blog/${p.slug}/`, (p.modified || p.date).slice(0, 10), "0.7"] as [string, string, string]),
    [`${SITE}/work/`, today, "0.9"],
    ...services.map(([, path]) => [SITE + path, TEXT_UPDATED, "0.9", SITE + (path.includes("web-development") ? "/assets/about/remote.jpg" : `/assets${path.slice(0, -1)}.jpg`)] as [string, string, string, string]),
    [`${SITE}/contact/`, TEXT_UPDATED, "0.8"],
    ...["privacy", "cookies"].map(s => [`${SITE}/${s}/`, LEGAL_UPDATED, "0.3"] as [string, string, string]),
    ...projects.filter(p => !p.seo?.noindex).map(p => [`${SITE}/work/${p.slug}/`, (p.modified || today).slice(0, 10), "0.8", p.image ? SITE + p.image : undefined] as [string, string, string, string?]),
  ];
  const idOnly = new Set(allPosts.filter(p => p.idOnly && !p.seo?.noindex).map(p => `${SITE}/blog/${p.slug}/`));
  for (const p of allPosts) if (idOnly.has(`${SITE}/blog/${p.slug}/`)) urls.push([`${SITE}/blog/${p.slug}/`, (p.modified || p.date).slice(0, 10), "0.7"]);
  const body = urls.map(([loc, mod, pr, img]) => `  <url>${idOnly.has(loc) ? "<!--id-only-->" : ""}
    <loc>${loc}</loc>
    <lastmod>${mod}</lastmod>
    <priority>${pr}</priority>${img ? `\n    <image:image><image:loc>${img}</image:loc></image:image>` : ""}
  </url>
`).join("");
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${body}</urlset>
`, { headers: { "Content-Type": "application/xml; charset=utf-8" } });
};
