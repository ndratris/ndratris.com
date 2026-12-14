// Cleans HTML that comes from WordPress before it reaches a page. Only harmless formatting survives:
// no scripts, styles, iframes, event handlers or javascript: links, even if the CMS were ever compromised.
import sanitizeHtml from "sanitize-html";

const SCHEMES = ["http", "https", "mailto"];
const tidy = s => s.replace(/<br \/>/g, "<br>").trim();

// One line of text: <br>, <em>, <strong>, links
export const inline = s => tidy(sanitizeHtml(s || "", { allowedTags: ["br", "em", "strong", "b", "i", "a"], allowedAttributes: { a: ["href"] }, allowedSchemes: SCHEMES }));

// A blog post. Headings start at h2 (the post title is the h1); links to the CMS become site links.
export const article = (html, cmsHost) => sanitizeHtml(html || "", {
  allowedTags: ["h2", "h3", "h4", "p", "br", "ul", "ol", "li", "a", "em", "strong", "b", "i", "s", "sup", "sub", "mark", "code", "pre", "blockquote", "cite", "hr",
    "figure", "figcaption", "img", "table", "thead", "tbody", "tr", "th", "td"],
  allowedAttributes: { a: ["href", "target", "rel"], img: ["src", "alt", "width", "height"], th: ["scope", "colspan", "rowspan"], td: ["colspan", "rowspan"], ol: ["start"] },
  allowedSchemes: SCHEMES,
  transformTags: {
    h1: "h2", h5: "h4", h6: "h4",
    a: (tag, a) => {
      let href = a.href || "";
      try { const u = new URL(href); if (u.host === cmsHost) href = u.pathname + u.search + u.hash; } catch { /* relative link */ }
      const out = /^https?:/.test(href) && !href.startsWith("https://ndratris.com/");
      return { tagName: "a", attribs: out ? { href, target: "_blank", rel: "noopener" } : { href } };
    },
  },
}).replace(/<br \/>/g, "<br>").trim();
