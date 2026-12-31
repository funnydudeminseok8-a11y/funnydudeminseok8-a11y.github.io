/*!
 * /go/go.js — 공유 단축 링크용 UTM 리다이렉트 (라이브러리 없음 · 쿠키/저장 없음)
 *
 * 각 단축 페이지가 window.LL_GO = { name: "hub", dest: "https://..." } 를 먼저 선언하면
 *   ?s=<source>&c=<campaign>&m=<medium>
 * 을 목적지 URL의
 *   utm_source=<source>&utm_medium=<medium>&utm_campaign=<campaign>
 * 으로 붙여 이동합니다. (m 생략 시 utm_medium=referral, s 생략 시 direct, c 생략 시 단축 이름)
 * 그 밖의 쿼리 파라미터는 그대로 목적지에 넘깁니다.
 */
(function () {
  "use strict";
  var cfg = window.LL_GO || {};
  if (!cfg.dest) return;

  function clean(v, fallback, max) {
    var s = String(v == null ? "" : v).trim();
    if (!s) return fallback;
    var out;
    try {
      out = s.replace(/\s+/g, "_").replace(/[^\p{L}\p{N}_.\-]+/gu, "");
    } catch (e) {
      out = s.replace(/[^A-Za-z0-9_.\-]+/g, "");
    }
    out = out.slice(0, max || 64);
    return out || fallback;
  }

  try {
    var q = new URLSearchParams(window.location.search);
    var src = clean(q.get("s") || q.get("utm_source"), "direct", 64);
    var med = clean(q.get("m") || q.get("utm_medium"), "referral", 40);
    var cmp = clean(q.get("c") || q.get("utm_campaign"), cfg.name || "go", 80);

    var url = new URL(cfg.dest, window.location.href);
    q.forEach(function (v, k) {
      if (["s", "c", "m", "utm_source", "utm_medium", "utm_campaign"].indexOf(k) === -1) {
        url.searchParams.set(k, v);
      }
    });
    url.searchParams.set("utm_source", src);
    url.searchParams.set("utm_medium", med);
    url.searchParams.set("utm_campaign", cmp);
    window.location.replace(url.toString());
  } catch (e) {
    window.location.replace(cfg.dest);
  }
})();
