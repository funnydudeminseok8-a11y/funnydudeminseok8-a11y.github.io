#!/usr/bin/env python3
"""Refresh data/daily-benefits.json: drop entries whose deadline has passed (KST) and stamp the update time.

Run daily by .github/workflows/update-daily-benefits.yml (06:15 KST = 21:15 UTC).

    python3 scripts/update_daily_benefits.py                 # update data/daily-benefits.json
    python3 scripts/update_daily_benefits.py --selftest      # run fixture checks, touch nothing
    python3 scripts/update_daily_benefits.py --date 2026-12-13   # pretend it is that day (KST)
"""
from __future__ import annotations

import argparse
import json
import os
import re
import shutil
import sys
import tempfile
from datetime import datetime, timedelta, timezone

KST = timezone(timedelta(hours=9))
DEFAULT_PATH = os.path.join("data", "daily-benefits.json")
BASE_NOTICE = ("공개된 공식 자료를 기준으로 정리한 참고용 보드입니다. "
               "마감일·금액·자격은 공고 변경이나 예산 소진으로 달라질 수 있으니 "
               "신청 전에 기관 공식 사이트에서 최신 조건을 확인하세요.")


def today_kst() -> datetime:
    return datetime.now(KST)


def prune(data: dict, now: datetime) -> tuple[dict, int]:
    """Return (new_data, removed_count). Items without a deadline, or with an unreadable one, are kept."""
    today = now.date()
    items = data.get("items") or []
    kept, removed = [], 0
    for it in items:
        dl = it.get("deadline")
        drop = False
        if isinstance(dl, str) and dl.strip():
            try:
                drop = datetime.strptime(dl.strip()[:10], "%Y-%m-%d").date() < today
            except ValueError:
                drop = False  # leave odd values for a human to fix
        if drop:
            removed += 1
        else:
            kept.append(it)

    out = dict(data)
    out["items"] = kept
    out["basisDate"] = today.isoformat()
    out["updatedAt"] = now.replace(microsecond=0).isoformat()

    prev = 0
    m = re.search(r"(\d+)\s*건을 정리", str(data.get("notice", "")))
    if m:
        prev = int(m.group(1))
    total = prev + removed
    out["notice"] = ("공개된 공식 자료를 기준으로 정리한 참고용 보드입니다. "
                     f"{today.isoformat()} 기준으로 마감이 지난 항목 {total}건을 정리했습니다. "
                     "마감일·금액·자격은 공고 변경이나 예산 소진으로 달라질 수 있으니 "
                     "신청 전에 기관 공식 사이트에서 최신 조건을 확인하세요.")
    return out, removed


def sync_html(data: dict, html_glob: str = "daily-benefits.html") -> str:
    """Keep the inline JSON copy (fallback for blocked scripts) and the footer stamp in step with the data file."""
    if not os.path.exists(html_glob):
        return "missing"
    s = open(html_glob, encoding="utf-8").read()
    block = json.dumps(data, ensure_ascii=False, indent=1)
    s2, n = re.subn(r'(<script type="application/json" id="benefitData">).*?(</script>)',
                    lambda m: m.group(1) + block + m.group(2), s, count=1, flags=re.S)
    if n == 0:
        return "no-block"
    stamp = data["updatedAt"].replace("T", " ")[:16]
    s2 = re.sub(r"최종 업데이트 \d{4}-\d{2}-\d{2}( \d{2}:\d{2})?", "최종 업데이트 " + stamp, s2)
    s2 = re.sub(r'(<p class="board-note" id="boardNote">)데이터 갱신 \d{4}-\d{2}-\d{2} \d{2}:\d{2}',
                lambda m: m.group(1) + "데이터 갱신 " + stamp, s2, count=1)
    if s2 != s:
        open(html_glob, "w", encoding="utf-8").write(s2)
        return "synced"
    return "unchanged"


def rebuild_html(root: str) -> int:
    """Regenerate daily-benefits.html from data + template so the static cards, chips,
    note and <head> metadata match the JSON the page loads (issue #40)."""
    if not os.environ.get("DAILY_BENEFITS_SKIP_BUILD"):
        builder = os.path.join(root, "tools", "build-daily-benefits.py")
        if not os.path.exists(builder):
            return 1
        import subprocess
        return subprocess.run([sys.executable, builder], cwd=root).returncode
    return 0


def run(path: str, now: datetime, sync: bool = True) -> int:
    with open(path, encoding="utf-8") as f:
        data = json.load(f)
    new, removed = prune(data, now)
    changed = new != data
    if changed:
        tmp = path + ".tmp"
        with open(tmp, "w", encoding="utf-8") as f:
            json.dump(new, f, ensure_ascii=False, indent=2)
            f.write("\n")
        os.replace(tmp, path)
    print(f"items: {len(data.get('items') or [])} -> {len(new['items'])} (removed {removed})")
    print(f"basisDate={new['basisDate']} updatedAt={new['updatedAt']}")
    print("changed" if changed else "unchanged")
    if not sync:
        return 0
    root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    html_state = sync_html(new, os.path.join(root, "daily-benefits.html"))
    print(f"inline JSON copy: {html_state}")
    rc = rebuild_html(root)
    print(f"page rebuild (static cards, note, title): {'ok' if rc == 0 else 'failed'}")
    return 0 if rc == 0 else 1


def selftest() -> int:
    tmpdir = tempfile.mkdtemp(prefix="daily-benefits-")
    path = os.path.join(tmpdir, "daily-benefits.json")
    fixture = {
        "basisDate": "2026-12-01",
        "updatedAt": "2026-12-01T06:15:00+09:00",
        "notice": "공개된 공식 자료를 기준으로 정리한 참고용 보드입니다. 2026-12-01 기준으로 마감이 지난 항목 2건을 정리했습니다.",
        "items": [
            {"id": "past", "title": "마감 지남", "deadline": "2026-12-12"},
            {"id": "today", "title": "오늘 마감", "deadline": "2026-12-13"},
            {"id": "future", "title": "미래", "deadline": "2027-01-31"},
            {"id": "open", "title": "상시", "deadline": None},
            {"id": "odd", "title": "형식 오류", "deadline": "미정"},
        ],
    }
    with open(path, "w", encoding="utf-8") as f:
        json.dump(fixture, f, ensure_ascii=False, indent=1)

    now = datetime(2026, 12, 13, 6, 15, 0, tzinfo=KST)
    data = json.load(open(path, encoding="utf-8"))
    new, removed = prune(data, now)
    ids = [i["id"] for i in new["items"]]
    checks = [
        ("past deadline dropped", removed == 1 and "past" not in ids),
        ("today's deadline kept", "today" in ids),
        ("future kept", "future" in ids),
        ("no-deadline kept", "open" in ids),
        ("unparseable deadline kept", "odd" in ids),
        ("basisDate = run date", new["basisDate"] == "2026-12-13"),
        ("updatedAt = run time (KST)", new["updatedAt"] == "2026-12-13T06:15:00+09:00"),
        ("notice count accumulates", "3건을 정리했습니다" in new["notice"]),
    ]

    # second pass on the same day must remove nothing (pruning is idempotent)
    new2, removed2 = prune(new, now)
    checks.append(("idempotent pruning", removed2 == 0 and len(new2["items"]) == len(new["items"])))

    # file runner writes a parseable file (no page sync in selftest)
    run(path, now, sync=False)
    written = json.load(open(path, encoding="utf-8"))
    checks.append(("written file is valid JSON", isinstance(written.get("items"), list)))
    checks.append(("written file pruned", len(written["items"]) == 4))

    ok = True
    for name, passed in checks:
        print(("PASS " if passed else "FAIL ") + name)
        ok = ok and passed
    shutil.rmtree(tmpdir, ignore_errors=True)
    print(f"selftest: {sum(1 for _, p in checks if p)}/{len(checks)}")
    return 0 if ok else 1


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--file", default=DEFAULT_PATH)
    ap.add_argument("--date", help="YYYY-MM-DD treated as 'today' (KST); for dry runs")
    ap.add_argument("--selftest", action="store_true")
    a = ap.parse_args()
    if a.selftest:
        return selftest()
    if a.date:
        now = datetime.strptime(a.date, "%Y-%m-%d").replace(hour=6, minute=15, tzinfo=KST)
    else:
        now = today_kst()
    if not os.path.exists(a.file):
        print(f"missing file: {a.file}", file=sys.stderr)
        return 2
    return run(a.file, now)


if __name__ == "__main__":
    sys.exit(main())
