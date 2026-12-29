#!/usr/bin/env python3
"""Build the Indonesian (/id/) version of the site from the English pages.

  python3 tools/i18n/i18n.py extract   # list English text blocks with no translation yet
  python3 tools/i18n/i18n.py build     # write /id/ pages, hreflang links, language switch, sitemap

Translations live in tools/i18n/id.json as {"English block": "Indonesian block"}.
A "block" is a run of text plus inline markup (a, em, strong, span, br...) between
block-level tags, so a sentence with a link or <em> is translated as one piece.
Run it after the blog and work page generators, since they rewrite the English pages.
"""
import html, json, os, re, sys

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
# --root DIR builds into another folder, e.g. the Astro output: i18n.py build --root app/dist
if "--root" in sys.argv:
    _i = sys.argv.index("--root"); ROOT = os.path.abspath(sys.argv[_i + 1]); del sys.argv[_i:_i + 2]
SITE = "https://ndratris.com"
DICT = os.path.join(os.path.dirname(__file__), "id.json")
INLINE = {"a", "em", "strong", "b", "i", "span", "br", "code", "small", "abbr", "sup", "sub", "mark", "time", "s", "u"}
SKIP = {"script", "style", "svg"}
ATTRS = ("alt", "aria-label", "title", "placeholder")
META = {"description", "og:title", "og:description", "twitter:title", "twitter:description", "og:image:alt", "twitter:image:alt"}
TOKEN = re.compile(r"(<!--.*?-->|<[^>]+>)", re.S)


def pages():
    out = []
    for d, dirs, files in os.walk(ROOT):
        rel = os.path.relpath(d, ROOT)
        if rel.split(os.sep)[0] in (".git", "id", "tools", "docs", "assets", "app", "cms", "node_modules", "_astro"):
            dirs[:] = []
            continue
        if "index.html" in files:
            out.append(os.path.join(d, "index.html"))
    return sorted(out)


def path_of(f):
    rel = os.path.relpath(os.path.dirname(f), ROOT)
    return "/" if rel == "." else f"/{rel}/"


def tag_name(tok):
    m = re.match(r"</?\s*([a-zA-Z0-9-]+)", tok)
    return m.group(1).lower() if m else None


def units(tokens):
    """Yield (start, end) token ranges that form translatable text blocks."""
    skip = 0
    start = None
    for i, tok in enumerate(tokens):
        is_tag = tok.startswith("<")
        name = tag_name(tok) if is_tag and not tok.startswith("<!") else None
        if is_tag and name in SKIP:
            if tok.startswith("</"):
                skip = max(0, skip - 1)
            elif not tok.endswith("/>"):
                skip += 1
            if start is not None:
                yield start, i
                start = None
            continue
        if skip:
            continue
        if not is_tag or (name in INLINE):
            if start is None:
                start = i
            continue
        if start is not None:
            yield start, i
            start = None
    if start is not None:
        yield start, len(tokens)


def has_words(s):
    text = html.unescape(re.sub(r"<[^>]+>", "", s))
    return re.search(r"[A-Za-z]{2,}", text) is not None


def norm(s):
    return " ".join(s.split())


def collect(src):
    """Return list of English strings found in a page (blocks + attributes)."""
    found = []
    tokens = TOKEN.split(src)
    for a, b in units(tokens):
        key = norm("".join(tokens[a:b]))
        if key and has_words(key):
            found.append(key)
    for tok in tokens:
        if not tok.startswith("<") or tok.startswith("<!"):
            continue
        for at in ATTRS:
            m = re.search(rf'\s{at}="([^"]*)"', tok)
            if m and has_words(m.group(1)):
                found.append(norm(m.group(1)))
        if tag_name(tok) == "meta":
            nm = re.search(r'\s(?:name|property)="([^"]+)"', tok)
            ct = re.search(r'\scontent="([^"]*)"', tok)
            if nm and ct and nm.group(1) in META and has_words(ct.group(1)):
                found.append(norm(ct.group(1)))
    for m in re.finditer(r'<script type="application/ld\+json">(.*?)</script>', src, re.S):
        def walk(o, k=None):
            if isinstance(o, dict):
                for kk, v in o.items():
                    walk(v, kk)
            elif isinstance(o, list):
                for v in o:
                    walk(v, k)
            elif isinstance(o, str) and k in ("name", "headline", "description", "jobTitle", "alternativeHeadline", "genre", "keywords", "about", "text") and has_words(o) and not o.startswith("http"):
                found.append(norm(o))
        walk(json.loads(m.group(1)))
    return found


def load():
    D = json.load(open(DICT)) if os.path.exists(DICT) else {}
    # Astro writes apostrophes as &#39; where Python wrote &#x27;: accept both spellings
    D.update({k.replace("&#x27;", "&#39;"): v.replace("&#x27;", "&#39;") for k, v in D.items() if "&#x27;" in k})
    # Translations typed in WordPress (Site content -> Indonesian), saved by app/scripts/fetch-cms.mjs. They win.
    cms = os.path.join(os.path.dirname(__file__), "..", "..", "app", "src", "data", "cms", "translations.json")
    if os.path.exists(cms):
        D.update(json.load(open(cms)))
    # Indonesian boxes in WordPress (next to each English field): they win over everything above
    typed = {}
    for en, idv in cms_json("id-pairs.json", []):
        expand(en, idv, typed)
    D.update(typed)
    # WordPress turns straight quotes into curly ones, "--" into dashes and so on: match those too
    plain = {}
    for k, v in D.items():
        plain.setdefault(canon(k), v)
    plain.update({canon(k): v for k, v in typed.items()})
    for en, idv in cms_json("id-defaults.json", []):  # used only where nothing else translates it
        if canon(en) not in plain:
            D[norm(en)] = plain[canon(en)] = norm(idv)
    # Category labels are saved as "Fintech · Hong Kong" and shown as "Fintech, Hong Kong"
    for k, v in list(D.items()):
        if " · " in k and len(k) < 80:
            twin = k.replace(" · ", ", ")
            if canon(twin) not in plain:
                D[twin] = plain[canon(twin)] = v.replace(" · ", ", ")
    d = Dictionary(D, plain)
    d.typed = {canon(k) for k in typed}
    return d


def cms_json(name, default):
    p = os.path.join(os.path.dirname(__file__), "..", "..", "app", "src", "data", "cms", name)
    return json.load(open(p)) if os.path.exists(p) else default


LEAD = re.compile(r"^(#+|[-*])\s*")


def expand(en, idv, out):
    """An English field and its Indonesian twin, as pairs: the whole value, then its paragraphs,
    lines ("## " and "- " markers dropped) and "a | b" cells when both sides have the same number."""
    amp = lambda x: re.sub(r"&(?!#?\w+;)", "&amp;", x.strip())
    en, idv = amp(en), amp(idv)
    if not en or not idv:
        return
    if norm(en) != norm(idv):  # a copy of the English adds nothing, and must not hide a real translation
        out[norm(en)] = norm(idv)
    for sep in (r"\r?\n\s*\r?\n", r"\r?\n"):
        a, b = re.split(sep, en), re.split(sep, idv)
        if len(a) > 1 and len(a) == len(b):
            for x, y in zip(a, b):
                expand(LEAD.sub("", x.strip()), LEAD.sub("", y.strip()), out)
            return
    a, b = en.split(" | "), idv.split(" | ")
    if len(a) > 1 and len(a) == len(b):
        for x, y in zip(a, b):
            expand(x, y, out)


MONTHS = dict(zip("January February March April May June July August September October November December".split(),
                  "Januari Februari Maret April Mei Juni Juli Agustus September Oktober November Desember".split()))


def piece(k, D):
    """Indonesian for one piece of text inside a block, or None"""
    if k in D:
        return D[k]
    m = re.fullmatch(r"(\d{1,2}) (\w+) (\d{4})", k)
    if m and m.group(2) in MONTHS:
        return f"{m.group(1)} {MONTHS[m.group(2)]} {m.group(3)}"
    if k.startswith("· "):  # "· 4 min read"
        rest = piece(k[2:], D)
        return rest and "· " + rest
    m = re.fullmatch(r"(\d+) (.+)", k)  # "4 min read"
    if m and m.group(2) in D:
        return f"{m.group(1)} {D[m.group(2)]}"
    return None


def canon(s):
    s = re.sub(r"&(?:#39|#x27|apos|#8217|#8216|rsquo|lsquo);|[\u2018\u2019]", "'", s)
    s = re.sub(r"&(?:quot|#34|#8220|#8221|ldquo|rdquo);|[\u201c\u201d]", '"', s)
    s = re.sub(r"&(?:#8211|#8212|ndash|mdash);|[\u2013\u2014]", "-", s)
    s = s.replace("\u2026", "...").replace("&#8230;", "...").replace("\u00a0", " ").replace("&nbsp;", " ")
    s = s.replace("&#038;", "&amp;")
    # links: what counts is where they go, not target/rel
    s = re.sub(r' (?:target|rel)="[^"]*"', "", re.sub(r"<br\s*/>", "<br>", s))
    return norm(s)


class Dictionary:
    def __init__(self, exact, plain):
        self.exact, self.plain, self.typed = exact, plain, set()

    def __contains__(self, k):
        return k in self.exact or canon(k) in self.plain

    def __getitem__(self, k):
        return self.exact[k] if k in self.exact else self.plain[canon(k)]

    @property
    def untagged(self):
        """The same pairs with tags taken out, for plain-text search data (rebuilt if pairs were added)."""
        if getattr(self, "_untagged_n", -1) != len(self.exact):
            strip = lambda t: norm(re.sub(r"<[^>]+>", "", t))
            self._untagged = {strip(k): strip(v) for k, v in self.exact.items() if "<" in k}
            self._untagged_n = len(self.exact)
        return self._untagged


def localise_href(h):
    if not h.startswith("/") or h.startswith("//"):
        return h
    if h.startswith(("/assets/", "/id/", "/tools/")) or re.search(r"\.(xml|txt|webmanifest|svg|png|jpg|ico|json)$", h.split("#")[0]):
        return h
    return "/id" + h


def localise_url(u):
    if not u.startswith(SITE + "/"):
        return u
    p = u[len(SITE):]
    if p.startswith(("/assets/", "/id/")) or "#person" in p or "#website" in p or re.search(r"\.(xml|txt|png|jpg)$", p):
        return u
    return SITE + "/id" + p


def switch_html(path, lang):
    en, idp = path, "/id" + path
    cur = lambda l: ' aria-current="true"' if l == lang else ""
    return (f'<div class="lang-switch" role="group" aria-label="{"Bahasa" if lang == "id" else "Language"}">'
            f'<a href="{en}" hreflang="en" lang="en"{cur("en")}>EN</a>'
            f'<a href="{idp}" hreflang="id" lang="id"{cur("id")}>ID</a></div>')


def alternates(path):
    return (f'<link rel="alternate" hreflang="en" href="{SITE}{path}">\n'
            f'<link rel="alternate" hreflang="id" href="{SITE}/id{path}">\n'
            f'<link rel="alternate" hreflang="x-default" href="{SITE}{path}">\n')


def set_alternates(src, path):
    src = re.sub(r'<link rel="alternate" hreflang="[^"]+" href="[^"]+">\n', "", src)
    return src.replace("</head>", alternates(path) + "</head>", 1)


def set_switch(src, path, lang):
    return re.sub(r'<div class="lang-switch".*?</div>', lambda m: switch_html(path, lang), src, count=1, flags=re.S)


def translate(src, D, missing):
    tokens = TOKEN.split(src)
    out = list(tokens)
    for a, b in units(tokens):
        raw = "".join(tokens[a:b])
        key = norm(raw)
        if not key or not has_words(key) or 'hreflang="' in key:
            continue
        # Each piece of text in the block (a menu, a date line...), or None if one has no translation
        new = {}
        for j in range(a, b):
            t = tokens[j]
            if t.startswith("<") or not has_words(t):
                continue
            rep = piece(norm(t), D)
            if rep is None and key in D and norm(t) in D[key]:
                rep = norm(t)  # the same in both languages, e.g. a name or "LinkedIn ↗"
            if rep is None:
                new = None
                break
            new[j] = t[: len(t) - len(t.lstrip())] + rep + t[len(t.rstrip()):]
        # A piece typed in an Indonesian box in WordPress beats an older translation of the whole block
        # (only when that piece's Indonesian isn't already in the block's translation)
        typed_piece = new and canon(key) not in D.typed and any(
            canon(norm(tokens[j])) in D.typed and (key not in D or norm(new[j]) not in D[key]) for j in new)
        if key in D and not typed_piece:
            lead = raw[: len(raw) - len(raw.lstrip())]
            trail = raw[len(raw.rstrip()):]
            out[a] = lead + D[key] + trail
            for j in range(a + 1, b):
                out[j] = ""
        elif new:
            for j, t in new.items():
                out[j] = t
        else:
            missing.add(key)
    out = TOKEN.split("".join(out))
    for i, tok in enumerate(out):
        if not tok.startswith("<") or tok.startswith("<!"):
            continue
        def attr(m):
            v = norm(m.group(2))
            if m.group(1) in ATTRS and has_words(v) and v != "Language":
                if v in D:
                    return f' {m.group(1)}="{D[v]}"'
                missing.add(v)
            return m.group(0)
        tok = re.sub(r'\s(alt|aria-label|title|placeholder)="([^"]*)"', attr, tok)
        if tag_name(tok) == "meta":
            nm = re.search(r'\s(?:name|property)="([^"]+)"', tok)
            if nm and nm.group(1) in META:
                def ct(m):
                    v = norm(m.group(1))
                    if v in D:
                        return f' content="{D[v]}"'
                    missing.add(v)
                    return m.group(0)
                tok = re.sub(r'\scontent="([^"]*)"', ct, tok)
        out[i] = tok
    page = "".join(out)
    return re.sub(r'(\shref=")([^"]+)(")', lambda m: m.group(1) + localise_href(m.group(2)) + m.group(3), page)


def translate_ld(src, D, missing):
    def fix(m):
        data = json.loads(m.group(1))
        def walk(o, k=None):
            if isinstance(o, dict):
                return {kk: walk(v, kk) for kk, v in o.items()}
            if isinstance(o, list):
                return [walk(v, k) for v in o]
            if isinstance(o, str):
                if k == "inLanguage":
                    return "id"
                if o.startswith(SITE):
                    return localise_url(o)
                if k in ("name", "headline", "description", "jobTitle", "alternativeHeadline", "genre", "keywords", "about", "text") and has_words(o):
                    if norm(o) in D:
                        return D[norm(o)]
                    # Search data holds plain text; the page text it comes from may have bold or links
                    if norm(o) in D.untagged:
                        return D.untagged[norm(o)]
                    missing.add(norm(o))
            return o
        return '<script type="application/ld+json">' + json.dumps(walk(data), ensure_ascii=False, separators=(",", ":")) + "</script>"
    return re.sub(r'<script type="application/ld\+json">(.*?)</script>', fix, src, flags=re.S)


BODY = re.compile(r"<!--id-body-->.*?<!--/id-body-->", re.S)
# Finished pages carry no HTML comments (section notes, the article markers)
unmark = lambda s: re.sub(r"[ \t]*<!--(?!\[if).*?-->[ \t]*\n?", "", s, flags=re.S)


# Posts marked "Indonesian only" (see app/src/lib/data.ts): their cards and search data stay out of the English pages,
# and their own page exists under /id/ only.
ONLY = re.compile(r"<!--id-only-->.*?<!--/id-only-->", re.S)
ONLY_PAGE = "<!--id-only-page-->"


def drop_id_only(src):
    def fix(m):
        def walk(o):
            if isinstance(o, dict):
                return {k: walk(v) for k, v in o.items()}
            if isinstance(o, list):
                return [walk(v) for v in o if not (isinstance(v, dict) and v.get("inLanguage") == "id")]
            return o
        return '<script type="application/ld+json">' + json.dumps(walk(json.loads(m.group(1))), ensure_ascii=False, separators=(",", ":")).replace("<", "\\u003c") + "</script>"
    return re.sub(r'<script type="application/ld\+json">(.*?)</script>', fix, ONLY.sub("", src), flags=re.S)


def build():
    D = load()
    bodies = cms_json("id-bodies.json", {})  # whole Indonesian articles typed in WordPress
    missing, already = set(), set()
    for f in pages():
        path = path_of(f)
        en = open(f).read()
        only = ONLY_PAGE in en
        if only:
            os.remove(f)
            if not os.listdir(os.path.dirname(f)):
                os.rmdir(os.path.dirname(f))
        else:
            en = set_alternates(set_switch(en, path, "en"), path)
            open(f, "w").write(unmark(drop_id_only(en) if ONLY.search(en) else en))
        src = BODY.sub("<!--id-body-->\x00<!--/id-body-->", en, count=1) if path in bodies else en
        for card in ONLY.findall(en):  # already Indonesian
            already.update(collect(card))
            for t in map(norm, TOKEN.split(card)):
                if t and not t.startswith("<") and piece(t, D) is None:
                    D.exact[t] = t
        idp = translate_ld(translate(src, D, set() if only else missing), D, set() if only else missing)
        if path in bodies:
            body = re.sub(r'(\shref=")([^"]+)(")', lambda m: m.group(1) + localise_href(m.group(2)) + m.group(3), bodies[path])
            idp = idp.replace("\x00", body, 1)
        idp = idp.replace('<html lang="en">', '<html lang="id">', 1)
        idp = idp.replace('<meta property="og:locale" content="en_US">', '<meta property="og:locale" content="id_ID">\n<meta property="og:locale:alternate" content="en_US">', 1)
        idp = re.sub(r'(<link rel="canonical" href=")([^"]+)(")', lambda m: m.group(1) + localise_url(m.group(2)) + m.group(3), idp)
        idp = re.sub(r'(<meta property="og:url" content=")([^"]+)(")', lambda m: m.group(1) + localise_url(m.group(2)) + m.group(3), idp)
        idp = set_switch(idp, path, "id")
        if only:  # no English version: the EN link goes to the English blog
            idp = idp.replace(f'<a href="{path}" hreflang="en"', '<a href="/blog/" hreflang="en"', 1)
        out = os.path.join(ROOT, "id", os.path.relpath(f, ROOT))
        os.makedirs(os.path.dirname(out), exist_ok=True)
        open(out, "w").write(unmark(idp))
    sitemap()
    missing -= already
    if missing:
        print(f"{len(missing)} strings still in English:")
        for m in sorted(missing):
            print("  -", m[:140])
    print("built", len(pages()), "pages + /id/ copies")


def sitemap():
    p = os.path.join(ROOT, "sitemap.xml")
    s = open(p).read()
    blocks = [b for b in re.findall(r"  <url>.*?</url>\n", s, re.S) if "<loc>" + SITE + "/id/" not in b]
    out = []
    for b in blocks:
        b = re.sub(r'    <xhtml:link [^>]+/>\n', "", b)
        loc = re.search(r"<loc>([^<]+)</loc>", b).group(1)
        path = loc[len(SITE):]
        alt = (f'    <xhtml:link rel="alternate" hreflang="en" href="{SITE}{path}"/>\n'
               f'    <xhtml:link rel="alternate" hreflang="id" href="{SITE}/id{path}"/>\n'
               f'    <xhtml:link rel="alternate" hreflang="x-default" href="{SITE}{path}"/>\n')
        if "<!--id-only-->" in b:
            out.append(b.replace("<!--id-only-->", "").replace(f"<loc>{loc}</loc>", f"<loc>{SITE}/id{path}</loc>"))
            continue
        en = b.replace("  </url>", alt + "  </url>")
        idb = en.replace(f"<loc>{loc}</loc>", f"<loc>{SITE}/id{path}</loc>")
        idb = re.sub(r"\s*<image:image>.*?</image:image>", "", idb, flags=re.S)
        out += [en, idb]
    head = s[: s.index("  <url>")]
    if "xmlns:xhtml" not in head:
        head = head.replace('<urlset ', '<urlset xmlns:xhtml="http://www.w3.org/1999/xhtml" ', 1)
    open(p, "w").write(head + "".join(out) + "</urlset>\n")


def extract():
    D = load()
    seen, order = set(), []
    for f in pages():
        for s in collect(open(f).read()):
            if s not in seen:
                seen.add(s)
                order.append((path_of(f), s))
    todo = [(p, s) for p, s in order if s not in D]
    json.dump({s: "" for _, s in todo}, open(os.path.join(os.path.dirname(__file__), "todo.json"), "w"), ensure_ascii=False, indent=1)
    print(len(order), "strings,", len(todo), "untranslated -> tools/i18n/todo.json")


if __name__ == "__main__":
    {"extract": extract, "build": build}[sys.argv[1] if len(sys.argv) > 1 else "build"]()
