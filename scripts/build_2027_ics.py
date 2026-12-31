#!/usr/bin/env python3
"""Build calendar/kr-2027-holidays-deadlines.ics (RFC 5545).

Sources (repo-local, both verified against primary official sources):
  - datasets/kr-holidays-2025-2027.json  -> 2027 관공서 공휴일 (우주항공청 2027년 월력요항)
  - data/daily-benefits.json              -> 마감일이 2026-12-31 이후인 항목만

Run from the repository root:
    python3 scripts/build_2027_ics.py
"""
import datetime as dt
import json
import os
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
HOLIDAYS_JSON = ROOT / "datasets" / "kr-holidays-2025-2027.json"
BENEFITS_JSON = ROOT / "data" / "daily-benefits.json"
OUT = ROOT / "calendar" / "kr-2027-holidays-deadlines.ics"

CUTOFF = dt.date(2026, 12, 31)  # 이 날짜 "이후" 마감분만 포함
SITE = "funnydudeminseok8-a11y.github.io"


def esc(text: str) -> str:
    """Escape a TEXT value per RFC 5545 §3.3.11."""
    text = str(text).replace("\r\n", "\n").replace("\r", "\n")
    return (
        text.replace("\\", "\\\\")
        .replace(";", "\\;")
        .replace(",", "\\,")
        .replace("\n", "\\n")
    )


def fold(line: str) -> str:
    """Fold a content line to <= 75 octets (UTF-8 safe)."""
    out = []
    cur = ""
    limit = 75
    for ch in line:
        if len((cur + ch).encode("utf-8")) > limit:
            out.append(cur)
            cur = " " + ch
            limit = 75
        else:
            cur += ch
    out.append(cur)
    return "\r\n".join(out)


def ymd(d: dt.date) -> str:
    return d.strftime("%Y%m%d")


def build() -> str:
    holidays = json.loads(HOLIDAYS_JSON.read_text(encoding="utf-8"))
    benefits = json.loads(BENEFITS_JSON.read_text(encoding="utf-8"))

    now = dt.datetime.now(dt.timezone.utc).strftime("%Y%m%dT%H%M%SZ")

    lines = [
        "BEGIN:VCALENDAR",
        "VERSION:2.0",
        "PRODID:-//Living Lab//KR 2027 Holidays and Deadlines//KO",
        "CALSCALE:GREGORIAN",
        "METHOD:PUBLISH",
        "X-WR-CALNAME:대한민국 2027 공휴일·마감 캘린더",
        "X-WR-CALDESC:2027년 관공서 공휴일(우주항공청 2027년 월력요항)과 2026-12-31 기준 마감이 남은 신청 일정. 생활지식 연구소(무료·출처 표기).",
        "X-WR-TIMEZONE:Asia/Seoul",
        "REFRESH-INTERVAL;VALUE=DURATION:PT12H",
        "X-PUBLISHED-TTL:PT12H",
    ]

    events = []
    for h in holidays["holidays"]:
        if h["year"] != 2027:
            continue
        d = dt.date.fromisoformat(h["date"])
        kind = h.get("kind", "공휴일")
        note = h.get("note") or ""
        desc_parts = [f"2027년 {kind}", f"요일: {h.get('day_of_week', '')}요일"]
        if h.get("substitute_of"):
            desc_parts.append(f"대체 대상: {h['substitute_of']}")
        if note:
            desc_parts.append(note)
        if h.get("statute"):
            desc_parts.append(f"근거: {h['statute']}")
        desc_parts.append("출처: 우주항공청 「2027년 월력요항」(공고 제2026-0078호)")
        uid = f"kr-2027-holiday-{ymd(d)}@{SITE}"
        events.append(
            (
                d,
                [
                    "BEGIN:VEVENT",
                    f"UID:{uid}",
                    f"DTSTAMP:{now}",
                    f"DTSTART;VALUE=DATE:{ymd(d)}",
                    f"DTEND;VALUE=DATE:{ymd(d + dt.timedelta(days=1))}",
                    f"SUMMARY:{esc(h['name'])}",
                    f"DESCRIPTION:{esc(' · '.join(desc_parts))}",
                    f"CATEGORIES:{esc(kind)}",
                    "TRANSP:TRANSPARENT",
                    "END:VEVENT",
                ],
            )
        )

    deadline_count = 0
    for item in benefits.get("items", []):
        dl = item.get("deadline")
        if not dl:
            continue
        d = dt.date.fromisoformat(dl)
        if d <= CUTOFF:
            continue
        deadline_count += 1
        desc_parts = [
            f"주관: {item.get('host', '')}",
            item.get("summary", ""),
        ]
        if item.get("eligibility"):
            desc_parts.append(f"대상: {item['eligibility']}")
        if item.get("caveat"):
            desc_parts.append(f"주의: {item['caveat']}")
        if item.get("link"):
            desc_parts.append(f"신청·확인: {item['link']}")
        desc_parts.append("출처: 생활지식 연구소 지원금 보드(2026-12-31 기준). 신청 전 공식 사이트 최신 공고 확인.")
        ev = [
            "BEGIN:VEVENT",
            f"UID:kr-2027-deadline-{item.get('id', ymd(d))}@{SITE}",
            f"DTSTAMP:{now}",
            f"DTSTART;VALUE=DATE:{ymd(d)}",
            f"DTEND;VALUE=DATE:{ymd(d + dt.timedelta(days=1))}",
            f"SUMMARY:{esc('마감: ' + item.get('title', ''))}",
            f"DESCRIPTION:{esc(' · '.join(p for p in desc_parts if p))}",
        ]
        if item.get("link"):
            ev.append(f"URL:{item['link']}")
        ev += ["CATEGORIES:마감", "TRANSP:OPAQUE", "END:VEVENT"]
        events.append((d, ev))

    events.sort(key=lambda x: x[0])
    for _, ev in events:
        lines.extend(ev)

    lines.append("END:VCALENDAR")
    text = "\r\n".join(fold(l) for l in lines) + "\r\n"
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_bytes(text.encode("utf-8"))
    print(f"wrote {OUT} — {len(events)} events ({len(events) - deadline_count} holidays, {deadline_count} deadlines), {len(text.encode('utf-8'))} bytes")
    return text


if __name__ == "__main__":
    build()
