#!/usr/bin/env python3
"""Build repos/github-pages/en/*.html from Muse English webtools (selection of 20)."""
import os
import re
import sys

SRC = os.environ.get("WEBTOOLS_EN_SRC", "repos/pikkle-muse/outbox/muse/files/webtools-en")
DST = os.environ.get("EN_HUB_DST", os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "en"))
BASE = "https://funnydudeminseok8-a11y.github.io/en/"

FILES = [
    "compound-interest-en.html",
    "mortgage-amortization-en.html",
    "401k-retirement-en.html",
    "freelance-hourly-rate-calc-en.html",
    "invoice-simple-en.html",
    "amazon-fba-margin-en.html",
    "tip-split-en.html",
    "percentage-change-en.html",
    "bmi-bmr-tdee-en.html",
    "calorie-macro-tdee-planner.html",
    "json-formatter-en.html",
    "csv-to-json-en.html",
    "regex-tester-en.html",
    "base64-url-en.html",
    "hash-sha256-en.html",
    "uuid-passgen-en.html",
    "qr-code-gen-en.html",
    "markdown-preview-en.html",
    "date-diff-workdays-en.html",
    "age-exact-en.html",
]

# sample-text replacements so no example.com placeholder is left in content
SAMPLE_FIX = {
    "invoice-simple-en.html": [
        ('value="hello@example.com"', 'value="hello@yourstudio.com"'),
        ('value="client@example.com"', 'value="billing@yourclient.com"'),
    ],
    "regex-tester-en.html": [
        ("ada@example.com", "ada@company.com"),
        ("grace@sample.org", "grace@company.com"),
    ],
    "qr-code-gen-en.html": [
        ("https://example.com", "https://funnydudeminseok8-a11y.github.io/en/"),
    ],
    "markdown-preview-en.html": [
        ("[link](https://example.com)", "[link](https://www.wikipedia.org)"),
    ],
}

NAV = (
    '<div style="max-width:960px;margin:0 auto;padding:0 18px;font-size:.85rem">'
    '<a href="index.html" style="color:#5b6470;text-decoration:none">&larr; All English tools</a>'
    "</div>\n"
)

FOOTLINKS = (
    '<p><a href="privacy.html">Privacy policy</a> &middot; '
    '<a href="index.html">All English tools</a> &middot; '
    '<a href="../index.html" hreflang="ko" lang="ko">한국어 도구</a></p>\n'
)


def add_head_tags(s):
    canonical = None
    m = re.search(r'<link rel="canonical" href="([^"]*)"\s*>', s)
    if m:
        canonical = m.group(1)
    if canonical is None:
        m = re.search(r"(<meta property=\"og:type\"[^>]*>)", s)
        if m:
            s = s.replace(m.group(1), m.group(1) + '\n<link rel="canonical" href="__CANON__">', 1)
        else:
            m = re.search(r'(<meta name="description"[^>]*>)', s)
            s = s.replace(m.group(1), m.group(1) + '\n<link rel="canonical" href="__CANON__">', 1)
    # og:url / site_name / locale
    if 'property="og:url"' not in s:
        s = s.replace('<link rel="canonical" href="__CANON__">',
                      '<link rel="canonical" href="__CANON__">\n'
                      '<meta property="og:url" content="__CANON__">\n'
                      '<meta property="og:site_name" content="Life Tools — free browser tools">\n'
                      '<meta property="og:locale" content="en_US">', 1)
        if 'property="og:url"' not in s:  # canonical tag already existed
            s = re.sub(r'(<link rel="canonical" href="[^"]*"\s*>)',
                       lambda mm: mm.group(1) + '\n<meta property="og:url" content="__CANON__">\n'
                       '<meta property="og:site_name" content="Life Tools — free browser tools">\n'
                       '<meta property="og:locale" content="en_US">', s, count=1)
    return s


def build_one(name):
    s = open(os.path.join(SRC, name), encoding="utf-8").read()
    slug = name
    url = BASE + slug

    for old, new in SAMPLE_FIX.get(name, []):
        s = s.replace(old, new)

    # page-level bug / layout fixes applied on the published copy
    if name == "calorie-macro-tdee-planner.html":
        # calc38() ran before $ / fmtN were defined ("$ is not defined" on load)
        s = s.replace("\ncalc38();\n</script>\n", "\n</script>\n", 1)
        _i = s.rfind("</script>")
        s = s[: _i] + "calc38();\n" + s[_i:]
    if name == "qr-code-gen-en.html":
        # 512px canvas forced horizontal scroll on a 390px screen
        s = s.replace("canvas.qr{display:block;margin:12px auto;border:8px solid #fff;border-radius:4px;background:#fff}",
                      "canvas.qr{display:block;margin:12px auto;border:8px solid #fff;border-radius:4px;background:#fff;max-width:100%;height:auto}", 1)
    if name in ("date-diff-workdays-en.html", "age-exact-en.html"):
        # local-midnight dates rendered with toISOString() shift back a day in UTC- timezones
        helper = ("function isoD(d){var y=d.getFullYear(),m=('0'+(d.getMonth()+1)).slice(-2),"
                  "dd=('0'+d.getDate()).slice(-2);return y+'-'+m+'-'+dd;}\n")
        s = s.replace("function calculate(){", helper + "function calculate(){", 1)
        s = re.sub(r"\b([A-Za-z_$][\w$]*)\.toISOString\(\)\.slice\(0,10\)", r"isoD(\1)", s)

    s = add_head_tags(s)
    s = re.sub(r'<link rel="canonical" href="[^"]*"\s*>', '<link rel="canonical" href="__CANON__">', s, count=1)
    s = re.sub(r'<meta property="og:url" content="[^"]*">', '<meta property="og:url" content="__CANON__">', s, count=1)
    s = s.replace("__CANON__", url)

    # ad slot marker after header
    if "AD-SLOT-A" not in s:
        m = re.search(r"</header>\s*", s)
        if m:
            s = s[:m.end()] + '\n<!-- AD-SLOT-A: AdSense ad slot (below header) -->\n' + s[m.end():]

    # back-to-hub nav after header
    if "All English tools</a></div>" not in s:
        m = re.search(r"</header>\s*", s)
        s = s[:m.end()] + "\n" + NAV + s[m.end():]

    # footer links
    s = s.replace("</footer>", FOOTLINKS + "</footer>", 1)

    # leftovers check
    problems = []
    if "[TO CONFIRM]" in s:
        problems.append("TO CONFIRM")
    if "example.com" in s:
        problems.append("example.com")
    if "QuickCalc" in s:
        problems.append("QuickCalc")
    if url not in s:
        problems.append("canonical missing")
    os.makedirs(DST, exist_ok=True)
    with open(os.path.join(DST, slug), "w", encoding="utf-8") as f:
        f.write(s)
    return slug, problems


if __name__ == "__main__":
    os.makedirs(DST, exist_ok=True)
    bad = []
    for n in FILES:
        slug, problems = build_one(n)
        print(f"{slug}\t{'OK' if not problems else 'ISSUES: ' + ','.join(problems)}")
        if problems:
            bad.append((slug, problems))
    print(f"\n{len(FILES) - len(bad)}/{len(FILES)} clean")
    sys.exit(1 if bad else 0)
