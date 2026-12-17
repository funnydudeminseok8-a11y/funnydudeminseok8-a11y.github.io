/*!
 * assets/monetize.js — 비침입형(거부감 없는) 단일 수익화 슬롯
 * ------------------------------------------------------------------
 * 원칙
 *  - 팝업 · 팝언더 · 전면광고 · 떠다니는 플로팅 배너 없음.
 *  - 본문/계산 결과 아래, 푸터 바로 위에 1단 카드 하나만 둔다.
 *  - CONFIG 의 url 이 모두 비어 있으면 DOM 을 전혀 건드리지 않는다
 *    (빈 박스, 여백, 깨진 영역이 생기지 않음).
 *
 * 사용법: 아래 CONFIG 의 빈 문자열만 채우면 그 항목부터 바로 표시된다.
 *   sponsor.url   후원(Buy Me a Coffee / Ko-fi) 링크
 *   ad.scriptUrl  광고 스크립트 주소(Adsterra·AdSense 등) 또는
 *   ad.iframeUrl  광고 네트워크가 주는 iframe 주소
 *   affiliate.url 제휴 링크(쿠팡 파트너스 / Amazon 등) 1줄
 * 값을 비우면 그 줄은 렌더링 자체를 하지 않는다.
 * ------------------------------------------------------------------
 */
(function () {
  "use strict";

  /* ===== 설정 (여기만 채우면 됨) ===== */
  var CONFIG = {
    // 긴급 차단 스위치. true 면 어떤 페이지에서도 아무것도 표시하지 않는다.
    disabled: false,

    // 1) 후원 버튼 1개
    sponsor: {
      url: "https://buymeacoffee.com/livinglab", // 예: "https://buymeacoffee.com/funnydude"
      text: {
        ko: "☕ 이 도구가 도움이 됐다면 커피 한 잔",
        en: "Buy me a coffee"
      },
      note: {
        ko: "후원은 선택입니다. 도구는 계속 무료입니다.",
        en: "Optional — the tool stays free."
      }
    },

    // 2) 광고 슬롯 1개 (scriptUrl 또는 iframeUrl 중 하나만 설정)
    ad: {
      scriptUrl: "https://bauval.org/21/e3e68f139cacb73544b86270a3d7eab1", // Adsterra Native Banner
      iframeUrl: "", // 예: "https://www.highperformanceformat.com/xxxxxxxx/invoke.js"
      containerId: "container-e3e68f139cacb73544b86270a3d7eab1", // Adsterra Native Banner 컨테이너 div id
      width: 728,
      height: 90,
      label: { ko: "광고", en: "Ad" }
    },

    // 3) 관련 도구/추천 1줄 링크
    affiliate: {
      url: "", // 예: "https://link.coupang.com/a/xxxxx"
      text: {
        ko: "", // 비우면 링크 주소의 도메인을 표시
        en: ""
      },
      label: { ko: "관련 도구", en: "Related" }
    }
  };

  /* ===== 내부 도우미 ===== */
  function lang() {
    var l = (document.documentElement.getAttribute("lang") || "ko").toLowerCase();
    return l.indexOf("en") === 0 ? "en" : "ko";
  }

  // 문자열 또는 {ko, en} 객체에서 현재 언어 문구를 고른다.
  function pick(v, lg) {
    if (v && typeof v === "object") {
      var s = v[lg];
      if (typeof s !== "string") s = v[lg === "ko" ? "en" : "ko"];
      return typeof s === "string" ? s : "";
    }
    return typeof v === "string" ? v : "";
  }

  // http(s) 주소만 허용한다. 그 밖의 값은 무시(빈 값 취급).
  function safeUrl(u) {
    if (typeof u !== "string") return "";
    u = u.replace(/^\s+|\s+$/g, "");
    return /^https?:\/\/[^\s]+$/i.test(u) ? u : "";
  }

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text) n.appendChild(document.createTextNode(text));
    return n;
  }

  function hostOf(url) {
    var m = /^https?:\/\/([^\/?#]+)/i.exec(url);
    return m ? m[1].replace(/^www\./i, "") : url;
  }

  // 이 스크립트 옆의 monetize.css 주소(상대경로 그대로 계산).
  function cssHref() {
    var s = document.currentScript, i, list;
    if (!s || !s.src) {
      list = document.getElementsByTagName("script");
      for (i = list.length - 1; i >= 0; i--) {
        if (/monetize\.js(?:\?|$)/.test(list[i].src || "")) { s = list[i]; break; }
      }
    }
    if (!s || !s.src) return "";
    return s.src.replace(/monetize\.js(?:\?[^#]*)?$/, "monetize.css");
  }

  function ensureCss() {
    if (document.querySelector("link[data-pk-money-css]")) return;
    var href = cssHref();
    if (!href) return;
    var link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = href;
    link.setAttribute("data-pk-money-css", "");
    (document.head || document.documentElement).appendChild(link);
  }

  // 삽입 위치: 마지막 footer 바로 위 → 없으면 마지막 main 끝 → 없으면 body 끝.
  function anchor() {
    var footers = document.querySelectorAll("footer");
    if (footers.length) {
      var f = footers[footers.length - 1];
      if (f.parentNode) return { parent: f.parentNode, before: f };
    }
    var mains = document.querySelectorAll("main");
    if (mains.length) return { parent: mains[mains.length - 1], before: null };
    return { parent: document.body, before: null };
  }

  /* ===== 카드 만들기 ===== */
  // 구분선은 "화면에 실제로 보이는 줄" 사이에만 그린다(숨은 줄 뒤 첫 줄에 선이 남지 않게).
  function paintDividers(card) {
    var rows = card.querySelectorAll(".pk-money__row");
    var seen = false;
    var visible = 0;
    for (var i = 0; i < rows.length; i++) {
      var r = rows[i];
      var vis = !r.hidden && r.style.display !== "none";
      if (vis && seen) r.className = r.className.replace(/\s*pk-money__row--sep/, "") + " pk-money__row--sep";
      else r.className = r.className.replace(/\s*pk-money__row--sep/, "");
      if (vis) { seen = true; visible++; }
    }
    // 보이는 줄이 하나도 없으면 빈 카드도 남기지 않는다.
    card.hidden = visible === 0;
  }

  function build(lg) {
    var sponsorUrl = safeUrl(CONFIG.sponsor.url);
    var adScript = safeUrl(CONFIG.ad.scriptUrl);
    var adFrame = safeUrl(CONFIG.ad.iframeUrl);
    var affUrl = safeUrl(CONFIG.affiliate.url);
    var rows = [];

    if (sponsorUrl) {
      var sRow = el("div", "pk-money__row pk-money__row--sponsor");
      var sLink = el("a", "pk-money__btn", pick(CONFIG.sponsor.text, lg));
      sLink.href = sponsorUrl;
      sLink.target = "_blank";
      sLink.rel = "noopener noreferrer";
      sRow.appendChild(sLink);
      var sNote = pick(CONFIG.sponsor.note, lg);
      if (sNote) sRow.appendChild(el("span", "pk-money__note", sNote));
      rows.push(sRow);
    }

    if (adScript || adFrame) {
      var aRow = el("div", "pk-money__row pk-money__row--ad");
      // 광고가 실제로 로드된 뒤에만 이 줄을 보여 준다(차단·오프라인일 때 빈 '광고' 줄이 남지 않게).
      aRow.hidden = true;
      aRow.appendChild(el("span", "pk-money__tag", pick(CONFIG.ad.label, lg)));
      var slot = el("div", "pk-money__ad");
      if (CONFIG.ad.containerId) slot.id = String(CONFIG.ad.containerId);
      var reveal = function () {
        aRow.hidden = false;
        var box = aRow.parentNode;
        if (box) paintDividers(box);
      };
      if (adFrame) {
        var fr = document.createElement("iframe");
        fr.src = adFrame;
        fr.width = String(CONFIG.ad.width || 728);
        fr.height = String(CONFIG.ad.height || 90);
        // 숨긴 줄 안의 lazy iframe 은 로드되지 않으므로 eager 로 둔다(로드되면 줄을 보여 준다).
        fr.setAttribute("frameborder", "0");
        fr.setAttribute("scrolling", "no");
        fr.setAttribute("referrerpolicy", "no-referrer-when-downgrade");
        fr.title = pick(CONFIG.ad.label, lg);
        fr.addEventListener("load", reveal);
        slot.appendChild(fr);
      } else {
        // 광고 스크립트가 컨테이너 안에 실제 광고 요소(iframe 등)를 넣은 뒤에만 줄을 보여 준다.
        // (스크립트 로드 이벤트만으로는 광고가 비어 있을 수 있어, DOM 변화를 함께 지켜본다.)
        var hasAd = function () {
          var kids = slot.children;
          for (var k = 0; k < kids.length; k++) {
            if (kids[k].tagName !== "SCRIPT") return true;
          }
          // 일부 광고 스크립트는 컨테이너 옆(같은 줄)에 직접 넣기도 한다.
          return !!aRow.querySelector("iframe, ins, img, canvas, video, a, div:not(.pk-money__ad)");
        };
        var check = function () { if (hasAd()) reveal(); };
        var sc = document.createElement("script");
        sc.async = true;
        sc.src = adScript;
        // Adsterra 공식 태그와 동일: Cloudflare Rocket Loader 우회 + 높은 로드 우선순위.
        sc.setAttribute("data-cfasync", "false");
        sc.setAttribute("fetchpriority", "high");
        sc.setAttribute("data-pk-money-ad", "");
        sc.addEventListener("load", check);
        slot.appendChild(sc);
        if (typeof MutationObserver !== "undefined") {
          new MutationObserver(check).observe(aRow, { childList: true, subtree: true });
        }
      }
      aRow.appendChild(slot);
      rows.push(aRow);
    }

    if (affUrl) {
      var fRow = el("div", "pk-money__row pk-money__row--aff");
      fRow.appendChild(el("span", "pk-money__tag", pick(CONFIG.affiliate.label, lg)));
      var fLink = el("a", "pk-money__link", pick(CONFIG.affiliate.text, lg) || hostOf(affUrl));
      fLink.href = affUrl;
      fLink.target = "_blank";
      fLink.rel = "sponsored nofollow noopener noreferrer";
      fRow.appendChild(fLink);
      rows.push(fRow);
    }

    if (!rows.length) return null;

    var card = el("aside", "pk-money");
    card.setAttribute("aria-label", lg === "en" ? "Site support" : "사이트 운영 안내");
    var box = el("div", "pk-money__card");
    for (var i = 0; i < rows.length; i++) box.appendChild(rows[i]);
    card.appendChild(box);
    paintDividers(card);
    return card;
  }

  /* ===== 실행 ===== */
  function init() {
    try {
      if (CONFIG.disabled) return;
      if (window.top !== window.self) return; // 광고 iframe 안에서는 표시하지 않음
      if (document.querySelector(".pk-money, [data-pk-money-done]")) return;
      var lg = lang();
      var card = build(lg);
      if (!card) return; // 설정이 모두 비어 있음 → 아무것도 하지 않음
      var pos = anchor();
      if (!pos.parent) return;
      ensureCss();
      document.documentElement.setAttribute("data-pk-money-done", "");
      if (pos.parent === document.body) card.className += " pk-money--body";
      pos.parent.insertBefore(card, pos.before || null);
    } catch (e) {
      /* 어떤 이유로든 실패하면 조용히 아무것도 표시하지 않는다. */
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
