/*!
 * /go/go.js — 공유 단축 링크용 UTM 리다이렉트 + GA4 클릭 이벤트 (라이브러리 없음)
 *
 * 각 단축 페이지가 window.LL_GO = { name: "hub", dest: "https://..." } 를 먼저 선언하면
 *   ?s=<source>&c=<campaign>&m=<medium>
 * 을 목적지 URL의
 *   utm_source=<source>&utm_medium=<medium>&utm_campaign=<campaign>
 * 으로 붙여 이동합니다. (m 생략 시 utm_medium=referral, s 생략 시 direct, c 생략 시 단축 이름)
 * 그 밖의 쿼리 파라미터는 그대로 목적지에 넘깁니다.
 *
 * 이동 직전에 GA4(측정 ID G-EQYFV85K9M)로 go_redirect 이벤트
 * (slug·source·medium·campaign·destination)를 보냅니다.
 * gtag의 event_callback 또는 250ms fallback 타이머 중 먼저 끝나는 쪽에서 이동하므로
 * 집계 때문에 늘어나는 지연은 최대 250ms입니다.
 * 250ms 안에 gtag.js(googletagmanager.com)가 로드되지 않아 이벤트가 전송되지 못한 경우에만
 * GA4 collect(g/collect) 비콘으로 직접 보내고 이동합니다.
 */
(function () {
  "use strict";
  var cfg = window.LL_GO || {};
  if (!cfg.dest) return;

  var GA_ID = "G-EQYFV85K9M";
  var GA_ENDPOINT = "https://www.google-analytics.com/g/collect";
  var REDIRECT_TIMEOUT_MS = 250;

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

  var redirected = false;
  function redirectTo(target) {
    if (redirected) return;
    redirected = true;
    window.location.replace(target);
  }

  // gtag.js가 제때 로드되지 않았을 때만 쓰는 GA4 직접 비콘 (GA4 측정 프로토콜 g/collect)
  function gaBeacon(params) {
    try {
      if (!navigator.sendBeacon) return;
      var m = document.cookie.match(/_ga=GA\d+\.\d+\.(\d+\.\d+)/);
      var cid = m ? m[1] : String(Math.floor(Math.random() * 1e10)) + "." + Math.floor(Date.now() / 1000);
      var pairs = [
        ["v", "2"], ["tid", GA_ID], ["cid", cid],
        ["en", "go_redirect"],
        ["ep.slug", params.slug], ["ep.source", params.source],
        ["ep.medium", params.medium], ["ep.campaign", params.campaign],
        ["ep.destination", params.destination],
        ["dl", window.location.href], ["dt", document.title],
        ["ul", navigator.language || "en"], ["_s", "1"]
      ];
      var qs = pairs.map(function (p) {
        return encodeURIComponent(p[0]) + "=" + encodeURIComponent(p[1]);
      }).join("&");
      navigator.sendBeacon(GA_ENDPOINT + "?" + qs);
    } catch (e) { /* 비콘 실패해도 이동은 계속 */ }
  }

  function trackAndRedirect(dest, params) {
    if (typeof window.gtag !== "function") {
      redirectTo(dest);
      return;
    }
    var done = false;
    function finish() {
      if (done) return;
      done = true;
      // gtag.js가 로드되지 않아 gtag 이벤트가 전송되지 못한 경우에만 직접 비콘
      if (!window.google_tag_manager) gaBeacon(params);
      redirectTo(dest);
    }
    try {
      window.gtag("event", "go_redirect", {
        slug: params.slug,
        source: params.source,
        medium: params.medium,
        campaign: params.campaign,
        destination: params.destination,
        transport_type: "beacon",
        event_callback: finish
      });
    } catch (e) {
      finish();
      return;
    }
    window.setTimeout(finish, REDIRECT_TIMEOUT_MS);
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
    var dest = url.toString();
    trackAndRedirect(dest, {
      slug: cfg.name || "go",
      source: src,
      medium: med,
      campaign: cmp,
      destination: dest
    });
  } catch (e) {
    redirectTo(cfg.dest);
  }
})();
