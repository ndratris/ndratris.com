#!/usr/bin/env python3
"""Write app/src/data/seed-id.json: the Indonesian for every WordPress field, from tools/i18n/id.json.

  python3 tools/i18n/seed_id.py

cms/import-seed.php reads it and fills the Indonesian boxes next to each English field,
so the current translations move into WordPress. A field is filled only when every part of it is translated.
"""
import json, os, re, sys

sys.path.insert(0, os.path.dirname(__file__))
import i18n

DATA = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "app", "src", "data")
D = i18n.load()
# Pieces of longer translations with the same markup on both sides ("<b>Years</b> in web development")
PIECES = {}
for en, idv in D.exact.items():
    a, b = i18n.TOKEN.split(en), i18n.TOKEN.split(idv)
    tags = lambda x: [re.sub(r'href="/id/', 'href="/', t) for t in x if t.startswith("<")]
    if len(a) == len(b) and tags(a) == tags(b):
        for x, y in zip(a, b):
            if not x.startswith("<") and i18n.has_words(x):
                PIECES.setdefault(i18n.norm(x), i18n.norm(y))
# Text the /id/ pages already show unchanged (names, "Blog", "Lombok, Indonesia"...): fine to keep as it is
SAME = set()
for d, _, files in os.walk(os.path.join(DATA, "..", "..", "dist", "id")):
    for f in files:
        if f.endswith(".html"):
            body = open(os.path.join(d, f)).read()
            body = re.sub(r"<(script|style|svg)\b.*?</\1>", "", body, flags=re.S)
            SAME.update(i18n.norm(t) for t in re.split(r"<[^>]+>", body) if t.strip())
amp = lambda s: re.sub(r"&(?!#?\w+;)", "&amp;", s)


def tr(v):
    """Indonesian for an English field value, or None"""
    v = (v or "").strip()
    if not i18n.has_words(v):
        return v
    if re.match(r"(/|#|https?://|mailto:|tel:)\S*$", v):
        return v
    k = i18n.norm(amp(v))
    if k in D:
        return D[k]
    if k in PIECES:
        return PIECES[k]
    if i18n.piece(k, D) is not None:
        return i18n.piece(k, D)
    if k in SAME:
        return v
    for sep, joiner in ((r"\n\s*\n", "\n\n"), (r"\n", "\n"), (r" \| ", " | "), (r", ", ", ")):
        parts = re.split(sep, v)
        if len(parts) > 1:
            out = []
            for x in parts:
                lead = i18n.LEAD.match(x.strip()).group(0) if i18n.LEAD.match(x.strip()) else ""
                y = tr(x.strip()[len(lead):])
                if y is None:
                    return None
                out.append(lead + y)
            return joiner.join(out)
    return None


def join(rows, keys):
    return "\n".join(" | ".join(str(r[k]) for k in keys) for r in rows)


def fill(fields):
    out = {}
    for k, v in fields.items():
        t = tr(v) if (v or "").strip() else None
        if t is not None and t != (v or "").strip():
            out[k + "_id"] = t
    return out


home = json.load(open(os.path.join(DATA, "home.json")))
projects = json.load(open(os.path.join(DATA, "projects.json")))
posts = json.load(open(os.path.join(DATA, "posts.json")))

h = {"seo_title": home["seo"]["title"], "seo_description": home["seo"]["description"], "hello": home["hello"], "heading": home["heading"],
     "heading_hidden": home["headingHidden"], "lead": home["lead"], "photo_alt": home["photoAlt"],
     "stats": join(home["stats"], ["value", "suffix", "label", "note"]), "services": join(home["services"], ["title", "text"]),
     "roles": join(home["roles"], ["when", "title", "company", "text"])}
h.update({k: v for k, v in home["text"].items() if k not in ("linkedin_url", "maps_url")})
out = {"home": fill(h), "projects": {}, "posts": {}}

for p in projects:
    f = {"tag": p["tag"], "card_text": p["card"], "display_title": p.get("title") or "", "summary": p["summary"], "context": p["context"],
         "facts": join(p["facts"], ["label", "value"]),
         "phases": "\n".join("## " + ph["title"] + "\n- " + "\n- ".join(ph["items"]) for ph in p["phases"]),
         "results": join(p["results"], ["value", "label"]), "extra_results": "\n".join(p["extra_results"]), "focus": ", ".join(p["focus"]),
         "results_note": p.get("resultsNote") or "", "source_label": p.get("sourceLabel") or "", "read_label": p.get("readLabel") or "",
         "logo_alt": (p.get("logo") or {}).get("alt", ""), "project_seo_title": (p.get("seo") or {}).get("title") or "",
         "project_seo_description": (p.get("seo") or {}).get("description") or ""}
    for i, s in enumerate(p["shots"]):
        f[f"shot_{i + 1}_caption"] = s["caption"]
    out["projects"][p["slug"]] = fill(f)

for p in posts:
    f = fill({"title": p["title"], "excerpt": p["excerpt"]})
    missing = set()
    body = i18n.translate(p["content"], D, missing)
    if not missing:
        f["content_id"] = re.sub(r'(\shref=")/id/', r"\1/", body)
    out["posts"][p["slug"]] = f

json.dump(out, open(os.path.join(DATA, "seed-id.json"), "w"), ensure_ascii=False, indent=1)
count = len(out["home"]) + sum(map(len, out["projects"].values())) + sum(map(len, out["posts"].values()))
print(count, "Indonesian fields -> app/src/data/seed-id.json")
print("home: not translated:", sorted(k for k in h if h[k] and k + "_id" not in out["home"] and i18n.has_words(str(h[k]))))
for slug, f in out["projects"].items():
    print(slug, "missing:", sorted(k for k in ["tag", "card_text", "summary", "context", "facts", "phases", "results", "focus"] if k + "_id" not in f))
for slug, f in out["posts"].items():
    print(slug, sorted(f))
