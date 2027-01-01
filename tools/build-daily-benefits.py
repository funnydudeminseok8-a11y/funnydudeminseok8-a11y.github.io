#!/usr/bin/env python3
"""daily-benefits.html 빌더.

사용법 (저장소 루트에서):
    python3 tools/build-daily-benefits.py

data/daily-benefits.json + tools/daily-benefits.tpl.html -> daily-benefits.html
- 정적 카드(검색엔진·스크립트 차단 대비)를 items 기준으로 다시 만들고
- 같은 JSON을 페이지 안에 심어 둡니다(오프라인·fetch 실패 시 대체).
페이지는 방문 시 data/daily-benefits.json을 읽어 목록을 다시 그리므로,
스크립트를 돌리지 않고 JSON만 바꿔도 목록은 갱신됩니다.
"""
import datetime
import html
import json
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = os.path.join(ROOT, "data", "daily-benefits.json")
TPL = os.path.join(ROOT, "tools", "daily-benefits.tpl.html")
OUT = os.path.join(ROOT, "daily-benefits.html")

CAT_ICON = {"지원금": "💰", "공모전": "🏆", "무료 이벤트": "🎁"}


def load_data():
    with open(DATA, encoding="utf-8") as f:
        return json.load(f)


def kst_today():
    now = datetime.datetime.now(datetime.timezone.utc) + datetime.timedelta(hours=9)
    return now.date()


def days_left(iso, today):
    if not iso:
        return None
    return (datetime.date.fromisoformat(iso) - today).days


def deadline_text(it):
    if not it.get("deadline"):
        return "상시"
    d = datetime.date.fromisoformat(it["deadline"])
    s = f"{d.year}.{d.month:02d}.{d.day:02d}"
    if it.get("time"):
        s += f' {it["time"]}'
    return s + " 마감"


def badge(it, today):
    n = days_left(it.get("deadline"), today)
    if n is None:
        return "always", "상시"
    if n < 0:
        return "closed", "마감"
    if n == 0:
        return "urgent", "D-DAY"
    return ("urgent" if n <= 3 else "soon" if n <= 7 else "open"), f"D-{n}"


def card(it, today):
    cls, label = badge(it, today)
    icon = CAT_ICON.get(it["category"], "📌")
    tags = "".join(f'<span class="tag">#{html.escape(t)}</span>' for t in it.get("tags", []))
    cav = html.escape(it.get("caveat", ""))
    cav_html = f'<p class="i-caveat">ℹ️ {cav}</p>' if cav else ""
    return f'''      <article class="item" data-cat="{html.escape(it["category"])}">
        <div class="i-head">
          <span class="cat">{icon} {html.escape(it["category"])}</span>
          <span class="dd {cls}">{label}</span>
        </div>
        <h3 class="i-title">{html.escape(it["title"])}</h3>
        <p class="i-host">{html.escape(it.get("host", ""))} · <b>{deadline_text(it)}</b></p>
        <p class="i-amount">{html.escape(it.get("amount", ""))}</p>
        <p class="i-sum">{html.escape(it.get("summary", ""))}</p>
        <p class="i-elig"><span>대상</span>{html.escape(it.get("eligibility", ""))}</p>
        {cav_html}
        <div class="i-foot">
          <div class="tags">{tags}</div>
          <a class="i-link" href="{html.escape(it["link"])}" target="_blank" rel="noopener">{html.escape(it.get("linkLabel", "공식 사이트"))} ↗</a>
        </div>
      </article>'''


def main():
    data = load_data()
    items = data["items"]
    today = kst_today()

    cards = "\n".join(card(it, today) for it in items)
    open_n = sum(1 for it in items if (days_left(it.get("deadline"), today) is None or days_left(it.get("deadline"), today) >= 0))
    week_n = sum(1 for it in items if days_left(it.get("deadline"), today) is not None and 0 <= days_left(it.get("deadline"), today) <= 7)
    cat_n = {c: sum(1 for it in items if it["category"] == c) for c in CAT_ICON}

    fallback = json.dumps(
        {"basisDate": data["basisDate"], "updatedAt": data["updatedAt"], "notice": data["notice"], "items": items},
        ensure_ascii=False,
        indent=1,
    )
    updated = data["updatedAt"].replace("T", " ")[:16]
    try:
        _y, _m = int(data["basisDate"][:4]), int(data["basisDate"][5:7])
    except Exception:
        _y, _m = today.year, today.month
    month_label = f"{_y}년 {_m}월"

    with open(TPL, encoding="utf-8") as f:
        tpl = f.read()

    out = (tpl
           .replace("{{CARDS}}", cards)
           .replace("{{FALLBACK}}", fallback)
           .replace("{{OPEN}}", str(open_n))
           .replace("{{WEEK}}", str(week_n))
           .replace("{{N_ALL}}", str(len(items)))
           .replace("{{N_BEN}}", str(cat_n["지원금"]))
           .replace("{{N_CON}}", str(cat_n["공모전"]))
           .replace("{{N_EVT}}", str(cat_n["무료 이벤트"]))
           .replace("{{BASIS}}", data["basisDate"])
           .replace("{{UPDATED}}", updated)
           .replace("{{NOTICE}}", html.escape(data["notice"]))
           .replace("{{MONTH}}", month_label))

    # 템플릿의 noindex 는 템플릿 파일 자체용 — 실제 페이지에는 전파하지 않는다
    out = out.replace('<meta name="robots" content="noindex">\n', "", 1)
    with open(OUT, "w", encoding="utf-8") as f:
        f.write(out)

    print(f"daily-benefits.html: {len(items)} items ({open_n} open, {week_n} this week), {len(out):,} bytes")


if __name__ == "__main__":
    sys.exit(main())
