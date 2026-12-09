// RSS feed of the blog
import { posts } from "../../lib/data";
import { SITE, plain } from "../../lib/util";
const esc = (s: string) => plain(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const rfc = (iso: string) => new Date(iso.length <= 10 ? `${iso}T08:00:00+08:00` : iso).toUTCString().replace("GMT", "+0000");
export const GET = () => new Response(`<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
<channel>
  <title>ndratris blog</title>
  <link>${SITE}/blog/</link>
  <atom:link href="${SITE}/blog/feed.xml" rel="self" type="application/rss+xml"/>
  <description>Notes on web delivery, WordPress and website care by Hendra Trisna.</description>
  <language>en</language>
${posts.map(p => `  <item>
    <title>${esc(p.title)}</title>
    <link>${SITE}/blog/${p.slug}/</link>
    <guid>${SITE}/blog/${p.slug}/</guid>
    <pubDate>${rfc(p.date)}</pubDate>
    <category>${esc(p.tag)}</category>
    <description>${esc(p.excerpt)}</description>
  </item>`).join("\n")}
</channel>
</rss>
`, { headers: { "Content-Type": "application/rss+xml; charset=utf-8" } });
