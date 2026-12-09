#!/bin/sh
# Rebuild the whole site: blog, work pages, then the Indonesian (/id/) copies.
# Works from any folder: it finds the site from its own location.
set -e
SITE="$(cd "$(dirname "$0")/.." && pwd)"
python3 "$SITE/tools/site/blog.py"
python3 "$SITE/tools/site/work.py"
python3 "$SITE/tools/i18n/i18n.py" build
