#!/usr/bin/env python3
"""
update_opportunities_feed.py — 공모전·지원금 통합 RSS/JSON 큐레이터

GitHub Actions(무료 스케줄 워크플로)가 매일 한국시간 06:10에 실행해
공개 RSS를 모아 정적 파일 2개를 갱신합니다.

    feeds/rss.xml            (통합 RSS 2.0)
    feeds/opportunities.json (웹 뷰어용 JSON)
    feeds/.state.json        (항목별 최초 수집 시각 — 'NEW' 표시 기준, 커밋해 두고 재사용)

표준 라이브러리만 사용합니다(urllib, xml.etree, json, email.utils ...).
외부 패키지·API 키·유료 서비스가 필요 없습니다.

사용 예
    python3 scripts/update_opportunities_feed.py --out feeds
    python3 scripts/update_opportunities_feed.py --out feeds --dry-run
    python3 scripts/update_opportunities_feed.py --selftest        # 네트워크 없이 파서·출력 검증

수집 원칙
- 제목·링크·출처·발행시각만 저장합니다. 기사 본문은 저장하지 않습니다.
- 실패한 피드는 건너뛰고 나머지로 계속합니다. 전부 실패하면 기존 파일을 덮어쓰지 않습니다.
- 같은 링크/제목은 한 번만 남깁니다.
"""
from __future__ import annotations

import argparse
import hashlib
import json
import os
import re
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET
from datetime import datetime, timezone
from email.utils import format_datetime, parsedate_to_datetime

UA = "life-tools-opportunity-curator/1.0 (+static feed; contact via site)"
TIMEOUT = 20
MAX_ITEMS = 60

# 수집할 피드. Google News RSS는 키워드 검색 결과를 RSS로 돌려주며, 장애가 적습니다.
# 다른 공식 RSS가 생기면 아래 목록에 추가하면 됩니다.
def _gnews(q: str) -> str:
    return ("https://news.google.com/rss/search?q=" + urllib.parse.quote(q) +
            "&hl=ko&gl=KR&ceid=KR:ko")

FEEDS = [
    {"name": "구글뉴스 · 공모전 모집", "url": _gnews("공모전 모집"), "cat": "공모전"},
    {"name": "구글뉴스 · 공모전 접수", "url": _gnews("공모전 접수"), "cat": "공모전"},
    {"name": "구글뉴스 · 지원사업 공고", "url": _gnews("지원사업 공고"), "cat": "지원사업"},
    {"name": "구글뉴스 · 창업 지원 모집", "url": _gnews("창업 지원사업 모집"), "cat": "지원사업"},
    {"name": "구글뉴스 · 보조금 신청", "url": _gnews("보조금 지원 신청"), "cat": "지원사업"},
]

# 제목에 이 단어가 하나도 없으면 버립니다(광고·잡음 제거).
KEEP_WORDS = ["공모", "모집", "지원", "접수", "신청", "공고", "선정", "참가"]
# 이 단어가 제목에 있으면 버립니다.
DROP_WORDS = ["부고", "인사", "프로야구", "연예", "주가", "수상작", "시상식", "채용 공고"]

CAT_RULES = [
    ("공모전", ["공모전", "공모", "콘테스트", "contest"]),
    ("지원사업", ["지원사업", "보조금", "지원금", "바우처", "융자", "펀드"]),
    ("창업", ["창업", "스타트업", "액셀러레이팅", "데모데이"]),
    ("교육·행사", ["교육", "강좌", "세미나", "포럼", "박람회", "행사"]),
]


# --------------------------------------------------------------------- 수집
def fetch(url: str) -> bytes:
    req = urllib.request.Request(url, headers={
        "User-Agent": UA,
        "Accept": "application/rss+xml, application/xml, text/xml, */*",
    })
    with urllib.request.urlopen(req, timeout=TIMEOUT) as r:
        return r.read()


def text_of(el) -> str:
    if el is None:
        return ""
    return "".join(el.itertext()).strip()


def parse_feed(raw: bytes):
    """RSS 2.0 / Atom을 공통 dict로 변환합니다."""
    root = ET.fromstring(raw)
    out = []
    # RSS 2.0
    for item in root.iter("item"):
        title = text_of(item.find("title"))
        link = text_of(item.find("link")) or text_of(item.find("guid"))
        pub = text_of(item.find("pubDate")) or text_of(item.find("date"))
        desc = text_of(item.find("description"))
        src = text_of(item.find("{http://search.yahoo.com/mrss/}credit"))
        if not src:
            m = re.search(r"<font[^>]*>([^<]+)</font>", desc)
            if m:
                src = m.group(1).strip()
        out.append({"title": title, "link": link, "published": pub,
                    "description": desc, "source": src})
    # Atom
    if not out:
        ns = "{http://www.w3.org/2005/Atom}"
        for entry in root.iter(ns + "entry"):
            link_el = entry.find(ns + "link")
            out.append({
                "title": text_of(entry.find(ns + "title")),
                "link": link_el.get("href") if link_el is not None else "",
                "published": text_of(entry.find(ns + "updated")) or text_of(entry.find(ns + "published")),
                "description": text_of(entry.find(ns + "summary")),
                "source": "",
            })
    return out


def clean(s: str) -> str:
    s = re.sub(r"<[^>]+>", "", s or "")
    s = (s.replace("&nbsp;", " ").replace("&amp;", "&").replace("&lt;", "<")
          .replace("&gt;", ">").replace("&quot;", '"').replace("&#39;", "'"))
    return re.sub(r"\s+", " ", s).strip()


def strip_source_suffix(title: str) -> str:
    """Google News 제목 끝의 ' - 출처'를 떼어 냅니다."""
    return re.sub(r"\s+-\s+[^-]{2,30}$", "", title).strip()


def parse_date(s: str):
    if not s:
        return None
    try:
        dt = parsedate_to_datetime(s)
        if dt.tzinfo is None:
            dt = dt.replace(tzinfo=timezone.utc)
        return dt
    except Exception:
        pass
    for fmt in ("%Y-%m-%dT%H:%M:%S%z", "%Y-%m-%dT%H:%M:%SZ", "%Y-%m-%d %H:%M:%S"):
        try:
            dt = datetime.strptime(s, fmt)
            return dt if dt.tzinfo else dt.replace(tzinfo=timezone.utc)
        except Exception:
            continue
    return None


def categorise(title: str, fallback: str) -> str:
    low = title.lower()
    for cat, words in CAT_RULES:
        if any(w in low for w in words):
            return cat
    return fallback or "기타"


def match_keywords(title: str):
    found = [w for w in KEEP_WORDS if w in title]
    return found[:4]


def item_id(link: str, title: str) -> str:
    key = (link or title).strip()
    return hashlib.sha1(key.encode("utf-8")).hexdigest()[:12]


def load_state(path: str) -> dict:
    try:
        with open(path, encoding="utf-8") as f:
            return json.load(f)
    except Exception:
        return {}


def save_state(path: str, state: dict) -> None:
    state = dict(sorted(state.items(), key=lambda kv: kv[1], reverse=True)[:2000])
    with open(path, "w", encoding="utf-8") as f:
        json.dump(state, f, ensure_ascii=False, indent=0)


# --------------------------------------------------------------------- 수집 실행
def collect(feeds, max_items=MAX_ITEMS, log=print):
    items, seen, errors = [], set(), []
    for fd in feeds:
        try:
            raw = fetch(fd["url"])
            rows = parse_feed(raw)
            log(f"[ok]   {fd['name']}: {len(rows)}건")
        except Exception as e:
            errors.append((fd["name"], repr(e)))
            log(f"[fail] {fd['name']}: {e}")
            continue
        for r in rows:
            title = strip_source_suffix(clean(r["title"]))
            link = (r["link"] or "").strip()
            if not title or not link:
                continue
            if any(w in title for w in DROP_WORDS):
                continue
            if not any(w in title for w in KEEP_WORDS):
                continue
            key = link.split("?")[0]
            if key in seen:
                continue
            seen.add(key)
            dt = parse_date(r["published"]) or datetime.now(timezone.utc)
            items.append({
                "id": item_id(link, title),
                "title": title,
                "link": link,
                "source": clean(r["source"]) or fd["name"].split(" · ")[-1],
                "feed": fd["name"],
                "published": dt.astimezone(timezone.utc).isoformat(timespec="seconds"),
                "category": categorise(title, fd.get("cat", "")),
                "keywords": match_keywords(title),
            })
        time.sleep(0.8)   # 예절: 피드 사이 간격
    items.sort(key=lambda x: x["published"], reverse=True)
    return items[:max_items], errors


# --------------------------------------------------------------------- 출력
def build_rss(items, site_url: str, title: str) -> str:
    now = format_datetime(datetime.now(timezone.utc))
    esc = lambda s: (str(s).replace("&", "&amp;").replace("<", "&lt;")
                     .replace(">", "&gt;").replace('"', "&quot;"))
    parts = [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">',
        '<channel>',
        f'<title>{esc(title)}</title>',
        f'<link>{esc(site_url)}</link>',
        '<description>공모전·지원사업 공개 소식을 모은 통합 피드입니다. 제목·링크만 수집합니다.</description>',
        '<language>ko</language>',
        f'<lastBuildDate>{now}</lastBuildDate>',
        f'<atom:link href="{esc(site_url.rstrip("/") + "/feeds/rss.xml")}" rel="self" type="application/rss+xml"/>',
        '<generator>update_opportunities_feed (GitHub Actions)</generator>',
    ]
    for it in items:
        try:
            pd = format_datetime(datetime.fromisoformat(it["published"]))
        except Exception:
            pd = now
        parts += [
            '<item>',
            f'<title>{esc(it["title"])}</title>',
            f'<link>{esc(it["link"])}</link>',
            f'<guid isPermaLink="false">{esc(it["id"])}</guid>',
            f'<pubDate>{pd}</pubDate>',
            f'<category>{esc(it["category"])}</category>',
            f'<description>{esc(it["source"] + " · " + it["category"])}</description>',
            '</item>',
        ]
    parts += ['</channel>', '</rss>', '']
    return "\n".join(parts)


def build_json(items, state, now_iso, site_url) -> dict:
    out = []
    for it in items:
        first = state.get(it["id"], now_iso)
        out.append({
            "id": it["id"],
            "title": it["title"],
            "link": it["link"],
            "source": it["source"],
            "feed": it["feed"],
            "published": it["published"],
            "first_seen": first,
            "category": it["category"],
            "keywords": it["keywords"],
            "is_new": first == now_iso,
        })
    return {
        "schema_version": 1,
        "generated_at": now_iso,
        "site": site_url,
        "source_note": "공개 RSS의 제목·링크만 수집합니다. 본문은 저장하지 않으며, 저작권은 각 원문에 있습니다.",
        "count": len(out),
        "items": out,
    }


def write_outputs(out_dir: str, items, state, site_url, feed_title: str) -> dict:
    os.makedirs(out_dir, exist_ok=True)
    now = datetime.now(timezone.utc)
    now_iso = now.isoformat(timespec="seconds")
    for it in items:
        state.setdefault(it["id"], now_iso)
    data = build_json(items, state, now_iso, site_url)
    rss = build_rss(items, site_url, feed_title)
    tmp_json = os.path.join(out_dir, "opportunities.json.tmp")
    tmp_rss = os.path.join(out_dir, "rss.xml.tmp")
    with open(tmp_json, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=1)
    with open(tmp_rss, "w", encoding="utf-8") as f:
        f.write(rss)
    os.replace(tmp_json, os.path.join(out_dir, "opportunities.json"))
    os.replace(tmp_rss, os.path.join(out_dir, "rss.xml"))
    save_state(os.path.join(out_dir, ".state.json"), state)
    return data


# --------------------------------------------------------------------- 셀프테스트
SAMPLE_RSS = """<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0"><channel><title>sample</title>
<item><title>2026 창업 아이디어 공모전 참가자 모집 - 예시뉴스</title>
<link>https://example.com/a</link><pubDate>Mon, 08 Dec 2026 09:00:00 +0900</pubDate>
<description>&lt;font&gt;예시뉴스&lt;/font&gt;</description></item>
<item><title>지원사업 공고: 소상공인 보조금 신청 안내</title>
<link>https://example.com/b</link><pubDate>Sun, 07 Dec 2026 10:00:00 +0900</pubDate>
<description>x</description></item>
<item><title>오늘의 프로야구 결과</title><link>https://example.com/c</link>
<pubDate>Sun, 07 Dec 2026 11:00:00 +0900</pubDate></item>
</channel></rss>"""


def selftest() -> int:
    ok = True
    rows = parse_feed(SAMPLE_RSS.encode("utf-8"))
    print(f"parse_feed: {len(rows)}건 (기대 3)")
    ok &= len(rows) == 3

    items, seen = [], set()
    for r in rows:
        t = strip_source_suffix(clean(r["title"]))
        if any(w in t for w in DROP_WORDS):
            continue
        if not any(w in t for w in KEEP_WORDS):
            continue
        items.append({
            "id": item_id(r["link"], t), "title": t, "link": r["link"],
            "source": clean(r["source"]) or "예시", "feed": "sample",
            "published": (parse_date(r["published"]) or datetime.now(timezone.utc)).isoformat(timespec="seconds"),
            "category": categorise(t, "기타"), "keywords": match_keywords(t),
        })
    print(f"filter: {len(items)}건 (기대 2) → {[i['title'][:20] for i in items]}")
    ok &= len(items) == 2
    print("category:", [i["category"] for i in items])
    ok &= items[0]["category"] in ("공모전", "지원사업")

    rss = build_rss(items, "https://example.com", "test")
    ET.fromstring(rss)
    print("rss xml: 파싱 OK")
    data = build_json(items, {}, datetime.now(timezone.utc).isoformat(timespec="seconds"), "https://example.com")
    assert data["count"] == 2
    s = json.dumps(data, ensure_ascii=False)
    json.loads(s)
    print("json: OK, count=2")
    # 날짜 파서
    print("date:", parse_date("Mon, 08 Dec 2026 09:00:00 +0900"))
    ok &= parse_date("Mon, 08 Dec 2026 09:00:00 +0900") is not None
    print("SELFTEST", "PASS" if ok else "FAIL")
    return 0 if ok else 1


# --------------------------------------------------------------------- main
def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description="공모전·지원금 통합 RSS/JSON 큐레이터")
    ap.add_argument("--out", default="feeds", help="출력 폴더 (기본: ./feeds)")
    ap.add_argument("--site", default="https://funnydudeminseok8-a11y.github.io",
                    help="사이트 기본 URL (RSS 링크·self 링크에 사용)")
    ap.add_argument("--title", default="오늘의 공모전·지원사업", help="피드 제목")
    ap.add_argument("--limit", type=int, default=MAX_ITEMS, help="최대 항목 수")
    ap.add_argument("--dry-run", action="store_true", help="파일을 쓰지 않고 결과만 출력")
    ap.add_argument("--selftest", action="store_true", help="네트워크 없이 자체 검증")
    args = ap.parse_args(argv)

    if args.selftest:
        return selftest()

    print(f"== {datetime.now().isoformat(timespec='seconds')} 수집 시작 (피드 {len(FEEDS)}개)")
    items, errors = collect(FEEDS, max_items=args.limit)
    print(f"== 수집 {len(items)}건, 실패 {len(errors)}개 피드")

    if not items:
        print("!! 항목이 0건입니다. 기존 파일을 덮어쓰지 않고 종료합니다.")
        for name, err in errors:
            print("   -", name, err)
        return 1

    if args.dry_run:
        for it in items[:15]:
            print(f" - [{it['category']}] {it['title'][:60]} | {it['source']} | {it['published'][:10]}")
        print(f"== dry-run: {len(items)}건 (파일 미기록)")
        return 0

    state = load_state(os.path.join(args.out, ".state.json"))
    data = write_outputs(args.out, items, state, args.site, args.title)
    print(f"== 기록 완료: {args.out}/opportunities.json ({data['count']}건), {args.out}/rss.xml")
    return 0


if __name__ == "__main__":
    sys.exit(main())
