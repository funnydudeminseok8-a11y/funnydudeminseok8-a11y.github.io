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
 *   affiliate.urlByLang 언어별 제휴 링크(url 보다 우선)
 *   affiliate.amazon    Amazon Associates 영문 전용 슬롯(태그 + 필수 고지 문구)
 *   contextual          주제 맞춤 Gumroad(3종)·Amazon 추천 — pages(국문) / enPages(영문)
 *   affiliate.coupang   쿠팡 파트너스 국문 전용 슬롯(추천 상품 버튼 + 공정위 필수 고지 문구)
 * 값을 비우면 그 줄은 렌더링 자체를 하지 않는다.
 * ------------------------------------------------------------------
 */
(function () {
  "use strict";

  /* ===== 설정 (여기만 채우면 됨) ===== */
  var CONFIG = {
    // 긴급 차단 스위치. true 면 어떤 페이지에서도 아무것도 표시하지 않는다.
    disabled: false,

    // 1) 후원 버튼 (Buy Me a Coffee — 2026-12-23 Stripe Connect 정산 연결 완료)
    sponsor: {
      url: "https://buymeacoffee.com/livinglab",
      // GitHub Sponsors — 2026-12-23 현재 심사 대기(Pending).
      // 승인되면 아래 githubUrl 주석을 풀면 카드의 후원 줄에 GitHub Sponsors 버튼이 바로 추가된다.
      // 승인 전에는 빈 값이라 아무 버튼도 렌더링되지 않는다.
      githubUrl: "", // 승인 후: "https://github.com/sponsors/funnydudeminseok8-a11y"
      text: {
        ko: "☕ 도움이 됐다면 커피 한 잔으로 응원하기",
        en: "☕ Buy me a coffee — keep the tools free"
      },
      githubText: {
        ko: "GitHub Sponsors",
        en: "GitHub Sponsors"
      },
      note: {
        ko: "후원은 선택입니다. 도구는 계속 무료이고, 입력한 값은 서버로 보내지 않습니다.",
        en: "Optional — every tool stays free, and nothing you type leaves your device."
      }
    },

    // 2) 광고 슬롯 1개 (scriptUrl 또는 iframeUrl 중 하나만 설정)
    // 2026-12-30 모바일 가짜 VPN 악성 리다이렉트(evolution-hub.com) 확인으로 Adsterra 비활성화
    ad: {
      scriptUrl: "", // Adsterra Native Banner 비활성화 (2026-12-30)
      iframeUrl: "", // 예: "https://www.highperformanceformat.com/xxxxxxxx/invoke.js"
      containerId: "", // Adsterra Native Banner 비활성화 (2026-12-30)
      width: 728,
      height: 90,
      label: { ko: "광고", en: "Ad" }
    },

    // 3) 관련 도구/추천 1줄 링크 (제휴)
    affiliate: {
      url: "", // 전 언어 공통. 예: "https://link.coupang.com/a/xxxxx"
      // 언어별 제휴 링크(있으면 url 보다 우선). 국문은 아래 coupang 슬롯에서 다룬다.
      urlByLang: { ko: "", en: "" },

      // 쿠팡 파트너스 — 국문 페이지 전용(영문 페이지에는 표시하지 않는다).
      // 공정위(표시광고법) 필수 고지 문구는 링크와 함께 항상 표시한다. 고지 문구가 비면 링크도 표시하지 않는다.
      coupang: {
        enabled: true,
        label: { ko: "쿠팡 추천", en: "" },
        disclosure: "이 포스팅은 쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다.",
        // 추천 상품 링크(쿠팡 파트너스 단축 URL). 상품명은 단축 URL 목적지(상품·옵션 ID)로 확인한 이름이다.
        items: [
          {
            url: "https://link.coupang.com/a/jAO4taLFu0",
            text: "휘오 다이아몬드EC 무라벨 생수, 30개, 2L"
          },
          {
            url: "https://link.coupang.com/a/jAO6l7A6mW",
            text: "미미네 오리지널 국물떡볶이 2봉 + 어묵많이 국물떡볶이 2봉 (총12인분), 570g"
          }
        ]
      },
      text: {
        ko: "", // 비우면 링크 주소의 도메인을 표시
        en: ""
      },
      label: { ko: "관련 도구", en: "Related" },

      // Amazon Associates — 영문 페이지 전용. 운영협약에 따라 고지 문구를 링크와 함께 표시한다.
      amazon: {
        enabled: true,
        tag: "livinglab20-20", // Associates 추적 태그(모든 링크에 ?tag= / &tag= 로 붙는다)
        host: "www.amazon.com",
        disclosure: "As an Amazon Associate I earn from qualifying purchases.",
        // 페이지 경로(슬러그)에 아래 키가 단어 단위로 있으면 그 카테고리의 검색 링크로 보낸다(앞에서부터 먼저 맞는 것).
        // 어느 것도 맞지 않으면 general 의 베스트셀러 링크로 보낸다.
        groups: [
          {
            keys: ["margin-of-error"],
            q: "study supplies and office stationery",
            text: { ko: "", en: "Study & office supplies on Amazon" }
          },
          {
            keys: ["health", "fitness", "calorie", "calories", "bmi", "bmr", "tdee", "glucose", "a1c",
              "insulin", "creatinine", "sodium", "qtc", "anion", "news2", "smoking", "pack-year",
              "pediatric", "hydration", "sleep", "jet-lag", "workout", "marathon", "swim",
              "korean-age", "heart", "blood", "oxygen", "apnea", "macro", "macros", "protein",
              "vitamin", "body-fat", "body-weight",
              "caffeine", "drug", "iv-drip", "body-surface-area", "nutrition", "cooper", "vo2max", "treadmill",
              "cycling", "rowing", "concept2", "relay", "riegel", "wilks", "powerlifting", "cha2ds2",
              "running", "stride", "mean-arterial", "widmark", "one-rep", "epley", "negative-split",
              "medicare", "flu-season", "hemodialysis", "ultrafiltration", "pure-tone", "sprint-capacity", "glasgow", "meld", "michaelis-menten", "indoor-co2", "capitation", "telehealth", "deductible", "out-of-pocket", "copay-card",
              "part-b", "part-d"],
            q: "fitness and health books",
            text: { ko: "", en: "Fitness & health picks on Amazon" }
          },
          {
            keys: ["code", "css", "json", "json-ld", "regex", "api", "cidr", "subnet", "hash", "sha256",
              "jwt", "uuid", "url", "base64", "csv", "markdown", "semver", "cron", "timestamp", "px-rem",
              "breakpoint", "touch-target", "wcag", "readability", "typing", "utm", "qr-code",
              "http-status", "schema", "toml", "yaml", "git", "excel", "notion", "dpi", "aspect-ratio-and-crop",
              "bitrate", "pixel", "image", "tag-manager", "workflow", "productivity", "sql",
              "javascript", "python", "privacy", "client-side",
              "ipv6", "chmod", "graphql", "csp", "utf8", "crc32", "barcode", "slug", "file-transfer",
              "backup", "raid", "ram", "dithering", "type-scale", "font-size",
              "cmyk", "hsl", "rgb", "luminance", "video", "slow-motion", "tcp", "egress", "cache-hit", "password-entropy", "mebibyte", "keyword-density",
              "habit", "ai-slop", "bounce-rate", "browser-extensions", "content-security-policy", "unit-tests", "ean-13", "ics-calendar", "disclaimers", "evergreen", "keyboard-friendly", "kibibytes", "login-walls", "mobile-first", "content-pipelines", "php", "pomodoro", "postgresql", "prompt-templates", "red-teaming", "ai-workflows", "spreadsheet", "time-zone-math", "tls-certificates", "jwts", "unicode", "embedding-vector", "dataframe", "btree", "cloudwatch", "erlang", "influencer", "ugc-usage", "splice-connector", "stepper-steps", "fiber-link", "poe-power", "canonical", "lakehouse", "redis", "autoscaling", "iops", "database-burst", "llm", "ad-server", "viewable-impression", "geo-experiment", "search-term",
              "moe", "rag", "epss", "kev", "vulnerability", "quorum", "tokens-per-word", "vocabulary-coverage", "context-window",
              "data-center", "nist",
              "actions", "cud", "dora", "otel", "spot", "stale-while-revalidate", "freshness"],
            q: "programming and productivity books",
            text: { ko: "", en: "Programming & productivity picks on Amazon" }
          },
          {
            keys: ["archery", "bow", "bowstring", "arrow", "fishing", "climbing", "rappel", "hiking",
              "backcountry", "pack-weight", "sail", "boat", "marine", "trolling", "dive", "bicycle", "bike",
              "golf", "drone", "antenna", "coax", "balun", "dipole", "yagi", "propagation", "muf", "repeater",
              "nvis", "swr", "star-trail", "focus-stacking", "time-lapse", "welding", "cnc", "3d-print",
              "laser-engrave", "pcb", "solder", "esc", "hydraulic", "pulley", "torque", "bearing", "rope",
              "lanyard", "ferrata", "propeller", "draft", "anchor-scope", "fall-factor", "gear-ratio",
              "airsoft", "ballistics", "scuba", "nitrox", "ski", "acclimatization", "fish-weight", "foraging",               "aprs", "digipeater", "vswr", "path-loss", "friis", "waveguide", "noise-floor", "capstan", "hammock", "orienteering", "river-crossing", "tipi", "radar", "slackline", "skydiving", "kitesurfing", "surf-wave", "tent-volume", "snowmaking", "sling-tension", "emergency-water", "tcg-deck", "vfr-fuel", "slip-revenue", "farriery",
              "imo"],
            q: "outdoor hobby and maker gear",
            text: { ko: "", en: "Outdoor & maker gear on Amazon" }
          },
          {
            keys: ["tax", "taxes", "money", "loan", "mortgage", "interest", "401k", "ira", "salary",
              "wage", "wages", "payroll", "budget", "credit", "debt", "pension", "refund", "insurance",
              "invoice", "refinance", "rent", "rental", "cash", "cap-rate", "break-even", "ltv", "cac",
              "mrr", "revenue", "profit", "gross-margin", "fba", "fee", "fees", "royalty", "dividend", "stock", "crypto",
              "expense", "expenses", "tip-split", "currency", "import-duty", "postage", "utility", "payback",
              "saas", "subscription", "retirement", "runway", "proration", "accrual", "hoa", "reorder-point",
              "economic-order", "freelance", "timesheet", "shift-differential", "earnings", "take-home",
              "w-2", "1099", "settler", "splitter", "closing-cost", "de-minimis", "fund", "ebitda", "pricing",
              "moq", "plate-margin",
              "apy", "apr", "bond", "cd-ladder", "depreciation", "drip-shares", "inflation", "rule-of-72",
              "wacc", "savings-goal", "net-30", "early-payment", "retainer", "burn-down", "scope-change",
              "youtube", "rpm", "inventory", "freight", "volumetric", "warehouse", "container",
              "delivery-stop", "food-cost", "down-payment", "price-per-square-foot", "security-deposit", "kelly", "markup", "stacked-discount", "two-coupon", "rent-share", "price-per-100g", "grocery", "annuity", "sharpe", "cagr", "compound-growth", "annualized-return", "ratio-split",
              "fisher-equation", "irs", "savers-match", "social-security", "black-scholes", "implied-volatility", "child-support", "employee-turnover", "coinsurance", "va-disability", "collateral", "dodd-frank", "endowment", "grat", "medicaid", "409a", "camt", "ofac", "compensation-band", "fringe-benefit", "labor-burden", "indirect-cost", "pay-range",
              "45v", "45x", "45z", "asc350", "asc480", "asc740", "asc810", "elective-pay", "energy-community", "erisa", "fbt", "gasb68", "gasb96", "gdpr", "gewerbesteuer", "investment-company", "low-income-bonus", "msr", "norway-petroleum", "nsfr", "nuclear-ptc", "1446f", "162m", "3c1", "simm", "spain-patent-box", "stablecoin", "sdlt", "340b", "retail",
              "wash-sale", "charitable", "installment", "excess-business", "461l", "6655", "fdii", "foreign-source", "section-904", "gilti", "nol", "section-382", "nubig", "section-250", "uspto", "home-sale", "eitc", "physical-presence", "related-party",
              "1031", "1256", "1446", "415", "45l", "48c", "8606", "6038", "10-k", "8-k", "agi", "nic", "deduction-phaseout", "dependent-care", "early-distribution", "fica", "firpta", "futures", "gift", "rollover", "itemize", "macrs", "medical", "ncua", "per-diem", "pfic", "solvency", "scr-standard", "senior", "ss-excess", "standard-deduction", "tbill", "transit-parking", "ubi", "uk-cgt", "uk-iht", "w4", "working-condition"],
            q: "personal finance and tax books",
            text: { ko: "", en: "Money & tax picks on Amazon" }
          },
          {
            keys: ["recipe", "recipes", "cake", "dough", "pizza", "sourdough", "espresso", "coffee", "bread",
              "bakers", "sous-vide", "turkey", "bbq", "air-fryer", "cocktail", "wine", "beer", "kombucha",
              "kimchi", "hot-sauce", "maple", "fermented", "bath-bomb", "soap", "knitting", "quilt", "sewing",
              "macram", "cross-stitch", "pottery", "kiln", "tile", "flooring", "paint", "wallpaper", "stucco",
              "plaster", "deck", "concrete", "retaining-wall", "mulch", "soil", "seed", "seeds", "garden",
              "raised-bed", "drip-irrigation", "rain-barrel", "fertilizer", "fertigation", "lime", "fruit-tree",
              "crop-yield", "grain",
              "laundry", "curtain", "rug", "room-lighting", "furniture", "appliance", "dehumidifier",
              "air-purifier", "water-heater", "water-softener", "septic", "duct", "heat-loss", "solar", "glazing",
              "chocolate", "caramel", "custard", "danish", "ice-cream", "jam", "miso", "mozzarella",
              "mushroom", "pastry", "sausage", "sauerkraut", "spice", "sugar", "tea", "vinegar", "yogurt",
              "charcuterie", "cheese", "brine", "dehydrator", "canning", "fermentation", "headspace",
              "aquaponics", "dwc", "hydroponic", "grow-light", "ppfd", "frost", "compost", "orchid",
              "succulent", "terrarium", "bonsai", "acorn", "foraged", "catering", "party", "brewing",
              "firewood", "greenhouse", "pool", "rain-volume", "rainwater", "chicken-feed", "pool-volume", "water-heating", "bookshelf", "pergola", "wardrobe", "carpet", "window-film", "topsoil",
              "dishwasher", "pond-volume", "dryer-vent", "crawl-space", "ventilation-rate", "humidification", "barrel-angels", "tincture", "paddock", "incubator", "milk-cooling", "refrigerator", "sprayer-nozzle", "enology",
              "irrigation", "watersense"],
            q: "home kitchen and garden essentials",
            text: { ko: "", en: "Home, kitchen & garden picks on Amazon" }
          },

          {
            keys: ["car", "ev", "fuel", "tire", "battery", "inverter", "compression-ratio", "road-trip",
              "mpg", "co2", "driving-range",
              "clean-vehicle"],
            q: "car accessories and EV charging gear",
            text: { ko: "", en: "Car & EV gear on Amazon" }
          },
          {
            keys: ["asphalt", "attic", "insulation", "r-value", "beam-deflection", "block-wall", "mortar",
              "rebar", "miter", "drywall", "fence", "gravel", "driveway", "grout", "gutter", "downspout",
              "lumber", "board-foot", "circuit", "pipe-flow", "reynolds", "press-brake", "ramp", "shed",
              "rafter", "shingle", "roof", "router-bit", "snow-load", "stair", "riser", "sump-pump",
              "tankless", "trench", "shoring", "voltage", "wire-gauge", "ampacity", "well-pump",
              "pressure-tank", "btu", "evaporative-cooler", "air-compressor",
              "amps", "kwh", "electricity", "resistance", "ohms", "volts", "watts", "capacitive", "inductive", "reactance", "capacitor", "parallel-resistors", "rc-cutoff", "rl-time", "lc-resonance", "rlc", "led-series", "dbm", "transformer", "three-phase", "heat-pump", "ladder", "paver", "skin-depth", "archimedes", "circular-arch", "suspension-bridge", "waterwheel", "darcy-weisbach", "poiseuille", "wind-turbine", "geodesic", "slope-gradient", "demand-charge", "vfd-sizing", "bend-deduction", "bolt-shear", "helical-spring", "injection-molding", "centrifugal-pump", "fan-affinity", "geothermal", "earthwork", "detention-basin", "hydrant", "traffic-signal", "superelevation", "sign-illumination", "blacksmith", "millwright", "wheelwright", "railroad", "groundwater", "drilling", "gear", "cryogenics", "wood-preservation", "stonemasonry", "tunneling", "oscillator", "filter", "inductor", "slating", "adc", "steel-beam", "gdt", "aia-g702", "pay-application", "construction-percent", "substantial-completion", "retainage", "interconnection",
              "compressed-air", "boiler", "breaker", "air-changes", "u-factor", "net-metering", "power-factor", "runoff", "sprinkler", "time-of-use", "water-quality", "wind-annual", "wind-shear", "osha",
              "slip-critical"],
            q: "home improvement tools and hardware",
            text: { ko: "", en: "Home improvement picks on Amazon" }
          },
          {
            keys: ["acoustic", "wavelength", "molarity", "stoichiometry", "gas-law", "nucleic", "pendulum",
              "pka", "buffer-capacity", "population-growth", "radioactive", "decay", "serial-dilution",
              "staining", "spectroscope", "grating", "barometric", "lapse", "wind-chill", "heat-index",
              "noaa", "percentage-change", "unit-length", "unit-cooking", "metric-conv", "map-scale",
              "model-scale", "hex-map", "projectile",
              "bayes", "posterior", "binomial", "poisson", "electrical-power", "expected-value",
              "newtons", "freezing-point", "gravitational", "potential-energy", "ideal-gas",
              "kinetic-energy", "moles", "momentum", "ohms-law", "avogadro", "percent-yield",
              "chemistry", "hydrogen-ion", "power-watts", "solution-mass", "wave-speed", "joules",
              "z-score", "celsius", "fahrenheit", "snow-water", "aerodynamic-drag", "antoine", "arithmetic-series", "geometric-series", "bohr", "bragg", "brewster", "chi-square", "compton", "coulomb", "cyclotron", "damping", "doppler", "escape-velocity", "faraday", "roche", "gibbs", "henderson", "heron", "hill-sphere", "hohmann", "hydrostatic", "kepler", "linear-regression", "mach", "magnetic", "magnitude", "moment-of-inertia", "nernst", "one-sample", "osmotic", "parallax", "probability-at-least", "quadratic-roots", "shannon", "stefan", "synodic", "tsiolkovsky", "van-der-waals", "vis-viva", "fourier", "heat-exchanger", "hazen", "manning", "thermal-expansion", "torricelli", "snells-law", "specific-heat", "euler-totient", "pcr", "calorimetry", "horizon", "ph-mixing", "sound-level", "rose-curve", "stirling", "arrhenius", "brahmagupta", "carnot", "conical-frustum", "ellipse-circumference", "newton-cooling", "otto-cycle", "picks-theorem", "simpsons-rule", "torus-volume", "cycloid", "parabolic-segment", "spherical-zone", "abbe", "debye", "larmor", "reuleaux", "buoyant", "centripetal", "sound-intensity", "graham", "eulerian", "point-to-line", "weighted-average", "combinations-with-repetition", "operative-temperature", "rarefied-species", "coefficient-of-relationship", "taphonomy", "dendrochronology", "glottochronology", "radiometry", "actinometry", "geodesy", "bathymetry", "hydrography", "psychoacoustics", "petrology", "sedimentology", "pyrometry", "photometry", "catoptrics", "palynology", "osteometry", "craniometry", "odontology", "onomastics", "dialectometry", "barometry", "gravimetry", "astrometry", "dioptrics", "conchology", "dactyloscopy", "stylometry", "ephemeris", "sphragistics", "ichnology", "herpetology", "paleomagnetism", "radiocarbon", "acarology", "psychophysics", "cryptanalysis", "interferometry", "chaos", "titration", "polarimetry", "spectroscopy", "salt-point", "weibull", "cohens-kappa",
              "distillation", "rf-exposure",
              "ghg", "scope-2"],
            q: "science lab supplies and reference books",
            text: { ko: "", en: "Science & lab picks on Amazon" }
          },
          {
            keys: ["guitar", "capo", "fretboard", "chord", "drum", "rudiment", "ear-training", "solfege",
              "sight-reading", "tap-tempo", "tempo", "bpm", "podcast", "lufs", "audio",
              "speaker", "decibel", "decibels", "nyquist", "sample-rate", "midi-note", "sabine", "schroeder", "sound-delay", "song-duration", "fundamental-frequency"],
            q: "music instruments and audio gear",
            text: { ko: "", en: "Music & audio gear on Amazon" }
          },
          {
            keys: ["bingo", "blackjack", "boggle", "bridge", "chess", "dice", "initiative", "turn-order",
              "maze", "rpg", "scrabble", "shuffle", "sudoku", "texas-holdem", "holdem", "poker", "backgammon", "mahjong", "cribbage", "board-game", "fantasy-ppr", "tcg-opening", "lottery"],
            q: "board games and puzzle books",
            text: { ko: "", en: "Games & puzzle picks on Amazon" }
          },
          {
            keys: ["candle", "wick", "crochet", "dye-bath", "glass-annealing", "hardcover", "lino",
              "pate-de-verre", "picture-frame", "screen-printing", "silver-clay", "upholstery", "vinyl-cut",
              "weaving", "bezel", "gemstone", "carat", "mainspring", "ring-size", "precious-metal",
              "metal-polishing", "nettle", "fiber", "bias-binding", "epoxy", "stabilizer", "heat-press", "trading-card", "offset-printing", "press-sheet", "papier-mache", "cartonnage", "sprang", "mokume-gane", "damascening", "intarsia", "copperplate-script", "papermaking", "marbling", "tailoring", "patternmaking", "flexography", "lithography", "sericulture"],
            q: "craft and hobby supplies",
            text: { ko: "", en: "Craft & hobby supplies on Amazon" }
          },
          {
            keys: ["hair-dye", "nail", "perfume", "tattoo", "foundation-shade"],
            q: "beauty and personal care",
            text: { ko: "", en: "Beauty & personal care on Amazon" }
          },
          {
            keys: ["binocular", "astronomy", "bortle", "moon", "planet", "telescope", "aerial", "photo", "screen-exposure",
              "camera", "projector", "exposure", "aperture", "hyperfocal", "crop-factor", "thin-lens", "f-number", "flash-guide", "tv-viewing"],
            q: "telescopes, binoculars and camera gear",
            text: { ko: "", en: "Astronomy & photo gear on Amazon" }
          },
          {
            keys: ["flight", "layover", "crosswind", "landing", "descent", "altimeter", "weight-and-balance",
              "density-altitude", "climb-rate", "headwind", "aircraft-wing", "sextant", "ship-metacentric"
            ],
            q: "aviation pilot gear and flight supplies",
            text: { ko: "", en: "Aviation & flight gear on Amazon" }
          },
          {
            keys: ["moving", "route-stop", "travel", "luggage", "trip-speed", "utc", "timezone", "haversine", "great-circle", "hotel", "train-journey"
            ],
            q: "travel accessories and moving supplies",
            text: { ko: "", en: "Travel & moving gear on Amazon" }
          },
          {
            keys: ["gpa", "rubric", "grade", "test-item", "score-curve", "lesson", "syllabus",
              "spaced-repetition", "date-diff", "deadline", "working-hours", "notice-period",
              "recurring-event", "meeting-room", "room-capacity", "shift-coverage", "on-call",
              "manuscript", "screenplay", "read-aloud", "audiobook", "age-exact",
              "reading-time", "study-weeks", "study", "wilson-score", "spearman", "standard-error", "meeting-cost", "flashcard",
              "date-math", "anki", "federal-holidays", "instructional-minutes", "rotating-period", "trade-show-booth", "title-iv",
              "copyright", "fmla"],
            q: "study supplies and office stationery",
            text: { ko: "", en: "Study & office supplies on Amazon" }
          },
          {
            keys: ["baby", "pet", "aquarium"],
            q: "baby and pet supplies",
            text: { ko: "", en: "Baby & pet picks on Amazon" }
          },
        ],
        general: {
          text: { ko: "", en: "Top sellers on Amazon" }
        }
      }
    },

    // 4) 문맥 맞춤 추천 (국문 56종 + 이력서 템플릿 전부, 영문은 일부 페이지)
    //    · pages(국문) / enPages(영문) 의 슬러그에 맞는 페이지에서 자체 제작 Gumroad 상품(유료, 가격 표기)과
    //      주제별 Amazon Associates 검색 링크( 태그 + 고지)를 보여 준다. 국문은 쿠팡 파트너스 줄도 함께 유지한다.
    //    · 어느 페이지에도 맞지 않으면 아무 일도 일어나지 않는다(기존 동작 그대로).
    contextual: {
      enabled: true,
      label: { ko: "이 주제에 맞는 추천", en: "Related picks" },
      gumroadLabel: { ko: "직접 만든 자료", en: "Our guides" },
      amazonLabel: { ko: "Amazon 추천", en: "Amazon" },
      amazonKoNote: "이 페이지는 Amazon Associates 제휴 활동의 일환으로, 구매 시 일정 수수료를 받을 수 있습니다.",
      // 자체 제작 Gumroad 상품 3종(무료 도구와 별개인 유료 파일).
      gumroad: {
        "a4-calendar-habit-tracker": {
          url: "https://minseokster2.gumroad.com/l/a4-calendar-habit-tracker",
          price: "$4",
          name: {
            ko: "A4 인쇄용 캘린더·습관 트래커 (편집용 HTML + PDF 안내)",
            en: "A4 Printable Calendar & Habit Tracker — Editable HTML + PDF Guide"
          }
        },
        "korea-holidays-minimum-wage-dataset": {
          url: "https://minseokster2.gumroad.com/l/korea-holidays-minimum-wage-dataset",
          price: "$7",
          name: {
            ko: "한국 공휴일 2025–2026 · 최저임금 2007–2027 데이터셋 (JSON·CSV·ICS)",
            en: "South Korea Public Holidays 2025–2026 & Minimum Wage 2007–2027 — Dataset Pack"
          }
        },
        "korean-ai-prompts-20": {
          url: "https://minseokster2.gumroad.com/l/korean-ai-prompts-20",
          price: "$3",
          name: {
            ko: "실무용 한국어 AI 프롬프트 20종 (HTML·PDF·Markdown)",
            en: "Korean Workplace AI Prompt Pack — 20 Prompts"
          }
        }
      },
      // 슬러그(확장자 제외 파일명) → 그 계산기 주제에 맞는 추천.
      pages: {
        "a4-printable-calendar-tracker": {
          why: { ko: "매달 다시 뽑아 쓰는 PDF 안내와 편집용 HTML 파일이 들어 있습니다." },
          gumroad: ["a4-calendar-habit-tracker"],
          amazon: { q: "habit tracker planner", text: { ko: "Amazon에서 종이 플래너·습관 트래커 찾기" } }
        },
        "ai-prompts": {
          why: { ko: "프롬프트 20종을 PDF·Markdown·JSON 파일로도 쓸 수 있습니다." },
          gumroad: ["korean-ai-prompts-20"],
          amazon: { q: "AI prompt books", text: { ko: "Amazon에서 AI 프롬프트 활용서 찾기" } }
        },
        "year-end-checklist": {
          why: { ko: "2027년 계획을 한 장으로 정리하는 인쇄용 캘린더·습관 트래커가 있습니다." },
          gumroad: ["a4-calendar-habit-tracker"],
          amazon: { q: "planner habit tracker", text: { ko: "Amazon에서 2027 플래너 찾기" } }
        },
        "min-wage-2027": {
          why: { ko: "2027년 최저임금과 2025–2026 공휴일을 JSON·CSV·ICS 데이터로 받을 수 있습니다." },
          gumroad: ["korea-holidays-minimum-wage-dataset"],
          amazon: { q: "personal finance books", text: { ko: "Amazon에서 재테크·세금 도서 찾기" } }
        },
        "juhyu-annual-leave-calculator": {
          why: { ko: "2027 최저임금·공휴일 데이터가 JSON·CSV 파일로 정리돼 있습니다." },
          gumroad: ["korea-holidays-minimum-wage-dataset"],
          amazon: { q: "human resources books", text: { ko: "Amazon에서 인사·노무 도서 찾기" } }
        },
        "electricity-calculator": {
          why: { ko: "사용량을 확인했다면 절전형 난방·가습 가전을 비교해 보세요." },
          amazon: { q: "space heater", text: { ko: "Amazon에서 온풍기·가습기 찾기" } }
        },
        "winter-electricity-tiers": {
          why: { ko: "난방 가전을 늘리기 전에 전력 소비를 비교해 보세요." },
          amazon: { q: "energy efficient space heater", text: { ko: "Amazon에서 절전형 난방 가전 찾기" } }
        },
        "gas-bill-estimator": {
          why: { ko: "도시가스 요금을 줄이는 단열·보온 용품을 비교해 보세요." },
          amazon: { q: "window insulation kit", text: { ko: "Amazon에서 단열·보온 용품 찾기" } }
        },
        "mvno-plan-finder": {
          why: { ko: "알뜰폰 요금제를 고르고 있다면 자급제 단말기·유심도 함께 비교해 보세요." },
          amazon: { q: "unlocked smartphones", text: { ko: "Amazon에서 자급제 단말기 찾기" } }
        },
        "2027-health-insurance-nps-calculator": {
          why: { ko: "보험료·연금 부담을 줄이려면 소득·납입 계획을 함께 점검해 보세요." },
          amazon: { q: "personal finance books", text: { ko: "Amazon에서 재테크·세금 도서 찾기" } }
        },
        "health-dependent-2027": {
          why: { ko: "피부양자 자격과 보험료를 정리한 안내서를 함께 보면 좋습니다." },
          amazon: { q: "health insurance books", text: { ko: "Amazon에서 건강보험 안내서 찾기" } }
        },
        "jeonwolse-conversion": {
          why: { ko: "월세와 전세를 비교할 때 임대차 계약·세금 안내서가 도움이 됩니다." },
          amazon: { q: "real estate investing books", text: { ko: "Amazon에서 부동산·임대차 도서 찾기" } }
        },
        "housing-loan-calc": {
          why: { ko: "대출 한도를 계산했다면 상환 계획을 세울 때 참고할 책을 살펴보세요." },
          amazon: { q: "mortgage books", text: { ko: "Amazon에서 주택담보대출 도서 찾기" } }
        },
        "acquisition-tax-calculator": {
          why: { ko: "취득세를 계산했다면 이사·입주 준비물과 부동산·세금 도서를 함께 살펴보세요." },
          amazon: { q: "real estate investing books", text: { ko: "Amazon에서 부동산·세금 도서 찾기" } }
        },
        "pension-makeup-calc": {
          why: { ko: "추납 후 노후 현금흐름을 점검할 때 참고할 은퇴 설계 도서." },
          amazon: { q: "retirement planning books", text: { ko: "Amazon에서 은퇴·연금 설계 도서 찾기" } }
        },
        "pension-irp-tax-credit": {
          why: { ko: "연금저축·IRP 세액공제를 최대한 받으려면 납입 계획을 함께 보세요." },
          amazon: { q: "retirement planning books", text: { ko: "Amazon에서 연금·은퇴 설계 도서 찾기" } }
        },
        "card-deduction-split": {
          why: { ko: "12월 소득공제를 정리한 뒤 내년 소비 계획을 세워 보세요." },
          amazon: { q: "personal finance books", text: { ko: "Amazon에서 재테크·세금 도서 찾기" } }
        },
        "year-end-deduction-sim": {
          why: { ko: "의료비·교육비·기부금 공제를 정리할 때 참고할 세금 안내서." },
          amazon: { q: "tax planning books", text: { ko: "Amazon에서 세금·연말정산 도서 찾기" } }
        },
        "gifticon-refund-calculator": {
          why: { ko: "환불 대신 다음 유효기한을 관리하려면 상품권·선물 정리 용품을 살펴보세요." },
          amazon: { q: "gift card organizer", text: { ko: "Amazon에서 상품권 정리용품 찾기" } }
        },
        "car-tax-annual": {
          why: { ko: "1월 연납 할인을 챙겼다면 차량 관리 용품도 함께 살펴보세요." },
          amazon: { q: "car accessories", text: { ko: "Amazon에서 차량 용품 찾기" } }
        },
        "unemployment-benefit": {
          why: { ko: "실업급여를 받는 동안 다음 일자리를 준비할 때 참고할 구직 안내서." },
          amazon: { q: "job search books", text: { ko: "Amazon에서 구직·커리어 도서 찾기" } }
        },
        "font-pair-css-studio": {
          why: { ko: "폰트 조합을 정했으면 타이포그래피·디자인 도서로 더 다듬어 보세요." },
          amazon: { q: "typography design books", text: { ko: "Amazon에서 타이포그래피·디자인 도서 찾기" } },
        },
        "greeting-card-image-maker": {
          why: { ko: "인사말 카드를 만들었다면 카드·문구류도 함께 살펴보세요." },
          amazon: { q: "greeting cards stationery", text: { ko: "Amazon에서 카드·문구류 찾기" } },
        },
        "thumbnail-og-maker": {
          why: { ko: "썸네일을 만들었다면 콘텐츠 제작·유튜브 도서로 이어서 보세요." },
          amazon: { q: "content creation youtube books", text: { ko: "Amazon에서 콘텐츠·유튜브 도서 찾기" } },
        },
        "kr-public-holidays-min-wage": {
          why: { ko: "공휴일·최저임금 데이터를 JSON·CSV·ICS 파일로 한 번에 받을 수 있습니다." },
          gumroad: ["korea-holidays-minimum-wage-dataset"],
          amazon: { q: "personal finance books", text: { ko: "Amazon에서 재테크·세금 도서 찾기" } },
        },
        "wifi-qr-poster-generator": {
          why: { ko: "와이파이 포스터를 붙였다면 공유기·네트워크 용품도 비교해 보세요." },
          amazon: { q: "wifi router accessories", text: { ko: "Amazon에서 공유기·네트워크 용품 찾기" } },
        },
        "simple-receipt-statement-maker": {
          why: { ko: "영수증·거래명세서 업무에 쓸 한국어 AI 프롬프트 20종이 있습니다." },
          gumroad: ["korean-ai-prompts-20"],
          amazon: { q: "small business accounting books", text: { ko: "Amazon에서 소규모 사업·세무 도서 찾기" } },
        },
        "shortform-source-finder": {
          why: { ko: "콘텐츠 기획·요약에 쓸 한국어 AI 프롬프트 20종이 있습니다." },
          gumroad: ["korean-ai-prompts-20"],
          amazon: { q: "content marketing books", text: { ko: "Amazon에서 콘텐츠 마케팅 도서 찾기" } },
        },
        "fancy-text-spacer": {
          why: { ko: "인스타·SNS 꾸미기와 함께 쓸 콘텐츠 제작 도서를 살펴보세요." },
          amazon: { q: "social media content books", text: { ko: "Amazon에서 SNS·콘텐츠 도서 찾기" } },
        },
        "cc0-sfx-pack": {
          why: { ko: "효과음을 썼다면 영상·오디오 장비도 살펴보세요." },
          amazon: { q: "podcast audio equipment", text: { ko: "Amazon에서 영상·오디오 장비 찾기" } },
        },
        "excel-sheets-cheatsheet": {
          why: { ko: "엑셀·보고서 업무에 쓸 한국어 AI 프롬프트 20종이 있습니다." },
          gumroad: ["korean-ai-prompts-20"],
          amazon: { q: "excel spreadsheet books", text: { ko: "Amazon에서 엑셀·스프레드시트 도서 찾기" } },
        },
        "polite-message-templates": {
          why: { ko: "문자·이메일 문장을 다듬는 한국어 AI 프롬프트 20종이 있습니다." },
          gumroad: ["korean-ai-prompts-20"],
          amazon: { q: "communication skills books", text: { ko: "Amazon에서 커뮤니케이션 도서 찾기" } },
        },
        "outing-weather-check": {
          why: { ko: "외출 준비물을 챙겼다면 계절 용품도 함께 살펴보세요." },
          amazon: { q: "outdoor weather gear", text: { ko: "Amazon에서 외출·계절 용품 찾기" } },
        },
        "waste-disposal-guide": {
          why: { ko: "분리배출·정리 용품을 비교해 보세요." },
          amazon: { q: "recycling bins storage", text: { ko: "Amazon에서 분리수거·정리 용품 찾기" } },
        },
        "resume-template-guide": {
          why: { ko: "자기소개·이력서 문장을 다듬는 한국어 AI 프롬프트 20종이 있습니다." },
          gumroad: ["korean-ai-prompts-20"],
          amazon: { q: "resume writing books", text: { ko: "Amazon에서 이력서·취업 도서 찾기" } },
        },
        "google-form-grader-guide": {
          why: { ko: "설문·채점 업무에 쓸 한국어 AI 프롬프트 20종이 있습니다." },
          gumroad: ["korean-ai-prompts-20"],
          amazon: { q: "google apps script books", text: { ko: "Amazon에서 업무 자동화 도서 찾기" } },
        },
        "opportunities-feed": {
          why: { ko: "공모전·사업계획서에 참고할 도서를 살펴보세요." },
          amazon: { q: "grant writing proposal books", text: { ko: "Amazon에서 제안서·공모전 도서 찾기" } },
        },
        "dday": {
          why: { ko: "다가오는 날짜를 한 장에 정리하는 인쇄용 캘린더·습관 트래커가 있습니다." },
          gumroad: ["a4-calendar-habit-tracker"],
          amazon: { q: "planner calendar 2027", text: { ko: "Amazon에서 2027 플래너·캘린더 찾기" } },
        },
        "interest": {
          why: { ko: "금리를 비교했다면 재테크·금융 도서로 이어서 보세요." },
          amazon: { q: "personal finance books", text: { ko: "Amazon에서 재테크·금융 도서 찾기" } },
        },
        "bonus-calculator": {
          why: { ko: "성과급을 받았다면 재테크·절세 도서를 함께 보세요." },
          amazon: { q: "personal finance books", text: { ko: "Amazon에서 재테크·절세 도서 찾기" } },
        },
        "savings-goal-planner": {
          why: { ko: "저축 목표를 매달 체크하는 인쇄용 캘린더·습관 트래커가 있습니다." },
          gumroad: ["a4-calendar-habit-tracker"],
          amazon: { q: "budget planner", text: { ko: "Amazon에서 가계부·플래너 찾기" } },
        },
        "game-2048": {
          why: { ko: "머리를 식힐 퍼즐·두뇌 게임 책도 살펴보세요." },
          amazon: { q: "puzzle books brain games", text: { ko: "Amazon에서 퍼즐·두뇌 게임 책 찾기" } },
        },
        "game-memory": {
          why: { ko: "기억력 게임을 좋아한다면 카드·퍼즐 게임도 살펴보세요." },
          amazon: { q: "memory card games", text: { ko: "Amazon에서 기억력·카드 게임 찾기" } },
        },
        "tax-type-test": {
          why: { ko: "유형을 확인했다면 세금·연말정산 도서로 이어서 보세요." },
          amazon: { q: "tax planning books", text: { ko: "Amazon에서 세금·연말정산 도서 찾기" } },
        },
        "daily-benefits": {
          why: { ko: "지원금 마감일을 달력에 적어 두는 인쇄용 캘린더·습관 트래커가 있습니다." },
          gumroad: ["a4-calendar-habit-tracker"],
          amazon: { q: "personal finance books", text: { ko: "Amazon에서 재테크·지원금 도서 찾기" } },
        },
        "regional-youth-subsidies": {
          why: { ko: "주거 지원금을 알아봤다면 주거·재테크 도서를 함께 보세요." },
          amazon: { q: "personal finance books", text: { ko: "Amazon에서 주거·재테크 도서 찾기" } },
        },
        "salary-net-2026": {
          why: { ko: "2027 최저임금과 2025–2026 공휴일을 JSON·CSV·ICS 데이터로 받을 수 있습니다." },
          gumroad: ["korea-holidays-minimum-wage-dataset"],
          amazon: { q: "personal finance books", text: { ko: "Amazon에서 재테크·세금 도서 찾기" } },
        },
        "freelancer-33-refund": {
          why: { ko: "프리랜서 종합소득세·사업 도서를 함께 보세요." },
          amazon: { q: "freelance business tax books", text: { ko: "Amazon에서 프리랜서·세금 도서 찾기" } },
        },
        "rent-tax-credit": {
          why: { ko: "월세 세액공제를 챙겼다면 세금·재테크 도서로 이어서 보세요." },
          amazon: { q: "tax planning books", text: { ko: "Amazon에서 세금·연말정산 도서 찾기" } },
        },
        "deposit-vs-installment": {
          why: { ko: "예금·적금을 비교했다면 재테크·금융 도서를 함께 보세요." },
          amazon: { q: "personal finance books", text: { ko: "Amazon에서 재테크·금융 도서 찾기" } },
        },
        "severance-pay": {
          why: { ko: "근로 계산에 쓰는 2027 최저임금 데이터가 JSON·CSV로 정리돼 있습니다." },
          gumroad: ["korea-holidays-minimum-wage-dataset"],
          amazon: { q: "human resources books", text: { ko: "Amazon에서 노무·인사 도서 찾기" } },
        },
        "child-allowance-2027": {
          why: { ko: "육아 가계에 참고할 도서를 살펴보세요." },
          amazon: { q: "parenting finance books", text: { ko: "Amazon에서 육아·가계 도서 찾기" } },
        },
        "gift-tax-calc-2027": {
          why: { ko: "증여세 계산 후 세금·절세 도서를 함께 보세요." },
          amazon: { q: "tax planning books", text: { ko: "Amazon에서 세금·절세 도서 찾기" } },
        },
        "overseas-stock-tax": {
          why: { ko: "해외주식 세금을 계산했다면 투자·세금 도서를 함께 보세요." },
          amazon: { q: "investing tax books", text: { ko: "Amazon에서 해외주식·세금 도서 찾기" } },
        },
        "isa-pension-tax": {
          why: { ko: "ISA·연금 전환을 확인했다면 은퇴 설계 도서를 함께 보세요." },
          amazon: { q: "retirement planning books", text: { ko: "Amazon에서 은퇴·연금 설계 도서 찾기" } },
        },
        "kpass-climate-compare": {
          why: { ko: "교통비 환급을 비교했다면 출퇴근·교통 용품도 살펴보세요." },
          amazon: { q: "commuter accessories", text: { ko: "Amazon에서 출퇴근·교통 용품 찾기" } },
        },
        "vat-margin-calculator": {
          why: { ko: "사업 보고서·거래처 메일에 쓸 한국어 AI 프롬프트 20종이 있습니다." },
          gumroad: ["korean-ai-prompts-20"],
          amazon: { q: "small business accounting books", text: { ko: "Amazon에서 소규모 사업·세무 도서 찾기" } },
        },
        "resume-template": {
          why: { ko: "자기소개·이력서 문장을 다듬는 한국어 AI 프롬프트 20종이 있습니다." },
          gumroad: ["korean-ai-prompts-20"],
          amazon: { q: "resume writing books", text: { ko: "Amazon에서 이력서·취업 도서 찾기" } },
        }
      },
      // 영문 페이지 전용 Gumroad 문맥 추천(슬러그 키). Amazon 제휴 줄은 기존 그룹 매칭이 그대로 담당한다.
      enPages: {
        "korean-age-man-nai-calculator": {
          why: { en: "South Korea's public holidays (2025–2026) and minimum wage (2007–2027) in JSON, CSV and ICS — ready to reuse." },
          gumroad: ["korea-holidays-minimum-wage-dataset"]
        },
        "date-diff-workdays-en": {
          why: { en: "A printable A4 monthly calendar and 6-habit tracker — edit the HTML or save a PDF." },
          gumroad: ["a4-calendar-habit-tracker"]
        },
        "notice-period-date-counter": {
          why: { en: "A printable A4 monthly calendar and 6-habit tracker — edit the HTML or save a PDF." },
          gumroad: ["a4-calendar-habit-tracker"]
        },
        "syllabus-date-mapper": {
          why: { en: "A printable A4 monthly calendar and 6-habit tracker — edit the HTML or save a PDF." },
          gumroad: ["a4-calendar-habit-tracker"]
        },
        "study-weeks-needed": {
          why: { en: "A printable A4 monthly calendar and 6-habit tracker — edit the HTML or save a PDF." },
          gumroad: ["a4-calendar-habit-tracker"]
        },
        "study-pages-per-day": {
          why: { en: "A printable A4 monthly calendar and 6-habit tracker — edit the HTML or save a PDF." },
          gumroad: ["a4-calendar-habit-tracker"]
        },
        "66-day-habit-window-research": {
          why: { en: "A printable A4 monthly calendar and 6-habit tracker to run the habit window — edit the HTML or print a PDF." },
          gumroad: ["a4-calendar-habit-tracker"]
        },
        "how-many-days-until-2027-date-math": {
          why: { en: "A printable A4 monthly calendar and 6-habit tracker — edit the HTML or save a PDF." },
          gumroad: ["a4-calendar-habit-tracker"]
        },
        "us-federal-holidays-2027": {
          why: { en: "A printable A4 monthly calendar and 6-habit tracker — edit the HTML or save a PDF." },
          gumroad: ["a4-calendar-habit-tracker"]
        },
        "free-ics-calendar-feeds-growth-channel": {
          why: { en: "A printable A4 monthly calendar and 6-habit tracker — edit the HTML or save a PDF." },
          gumroad: ["a4-calendar-habit-tracker"]
        },
        "south-korea-minimum-wage-2027": {
          why: { en: "South Korea's public holidays (2025–2026) and minimum wage (2007–2027) in JSON, CSV and ICS — ready to reuse." },
          gumroad: ["korea-holidays-minimum-wage-dataset"]
        }
      }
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

  /* ===== Amazon Associates (영문 전용) ===== */
  // 태그·호스트를 안전한 문자만 남겨 검증한다(빈 값이면 아무것도 표시하지 않는다).
  function amazonConf() {
    var a = CONFIG.affiliate && CONFIG.affiliate.amazon;
    if (!a || !a.enabled) return null;
    var tag = String(a.tag || "").replace(/[^A-Za-z0-9._-]/g, "");
    if (!tag) return null;
    var host = String(a.host || "www.amazon.com").replace(/[^A-Za-z0-9.-]/g, "");
    if (!host) return null;
    return { tag: tag, host: host, cfg: a };
  }

  // 판단 재료: 페이지 경로(슬러그). 제목·설명 문구는 오탐이 많아 쓰지 않는다.
  function pageHaystack() {
    var p = (window.location && window.location.pathname) || "";
    return p.toLowerCase();
  }

  // 키워드는 '단어 단위'로만 본다("fee"가 "feed"에, "rent"가 "current"에 걸리지 않게).
  // 키 안의 '-'는 하이픈/공백 어느 쪽과도 맞춘다(예: take-home ↔ take home).
  var keyReCache = {};
  function keyRe(k) {
    if (keyReCache[k]) return keyReCache[k];
    var body = String(k)
      .split("-")
      .map(function (p) { return p.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); })
      .join("[- ]?");
    var re = new RegExp("(^|[^a-z0-9])" + body + "([^a-z0-9]|$)");
    keyReCache[k] = re;
    return re;
  }

  // 영문 페이지만 대상. 페이지 성격에 맞는 Amazon 검색·베스트셀러 링크를 돌려준다.
  function amazonTarget(lg) {
    if (lg !== "en") return null;
    var a = amazonConf();
    if (!a) return null;
    var base = "https://" + a.host;
    var hay = pageHaystack();
    var groups = a.cfg.groups || [];
    for (var i = 0; i < groups.length; i++) {
      var keys = groups[i].keys || [];
      for (var j = 0; j < keys.length; j++) {
        var k = String(keys[j] || "").toLowerCase();
        if (k && keyRe(k).test(hay)) {
          return {
            url: base + "/s?k=" + encodeURIComponent(groups[i].q) + "&tag=" + a.tag,
            text: groups[i].text
          };
        }
      }
    }
    return { url: base + "/gp/bestsellers/?tag=" + a.tag, text: a.cfg.general && a.cfg.general.text };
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

  /* ===== 쿠팡 파트너스 (국문 전용) ===== */
  // 국문 페이지에만 표시한다. 고지 문구나 유효한 상품 링크가 없으면 아무것도 표시하지 않는다.
  function coupangTarget(lg) {
    if (lg !== "ko") return null;
    var c = CONFIG.affiliate && CONFIG.affiliate.coupang;
    if (!c || !c.enabled) return null;
    var disclosure = typeof c.disclosure === "string" ? c.disclosure.replace(/^\s+|\s+$/g, "") : "";
    if (!disclosure) return null;
    var list = Array.isArray(c.items) ? c.items : [];
    var items = [];
    for (var i = 0; i < list.length; i++) {
      var it = list[i] || {};
      var url = safeUrl(it.url);
      var text = typeof it.text === "string" ? it.text.replace(/^\s+|\s+$/g, "") : "";
      if (url && text) items.push({ url: url, text: text });
    }
    if (!items.length) return null;
    return { items: items, disclosure: disclosure, label: c.label };
  }

  /* ===== 문맥 맞춤 추천 (국문 56종 + 이력서 템플릿 · 영문 일부) ===== */
  // 지금 페이지의 후보 키. 일반 페이지는 슬러그(파일명, 확장자 제외),
  // 디렉터리 index 페이지(/resume-template/, /en/ 등)는 상위 폴더명을 돌려준다.
  function pageKeys() {
    var p = (window.location && window.location.pathname) || "";
    var parts = p.split("/");
    var last = parts.pop() || "";
    try { last = decodeURIComponent(last); } catch (e) {}
    last = last.toLowerCase();
    var keys = [];
    if (last && !/^index\.html?$/i.test(last)) {
      keys.push(last.replace(/\.html?$/i, ""));
    } else {
      var parent = parts.pop() || "";
      try { parent = decodeURIComponent(parent); } catch (e2) {}
      parent = parent.toLowerCase();
      if (parent) keys.push(parent);
    }
    return keys;
  }

  // 이 페이지가 문맥 추천 대상이면 표시할 항목(검증된 URL·문구만)을 돌려준다. 아니면 null.
  function contextualTarget(lg) {
    var c = CONFIG.contextual;
    if (!c || !c.enabled) return null;
    var pages = lg === "en" ? (c.enPages || {}) : (c.pages || {});
    var keys = pageKeys();
    var def = null;
    for (var ki = 0; ki < keys.length; ki++) {
      if (Object.prototype.hasOwnProperty.call(pages, keys[ki])) { def = pages[keys[ki]] || {}; break; }
    }
    if (!def) return null;

    var gum = [];
    var gmap = c.gumroad || {};
    var ids = Array.isArray(def.gumroad) ? def.gumroad : [];
    for (var i = 0; i < ids.length; i++) {
      var g = gmap[ids[i]];
      if (!g) continue;
      var gurl = safeUrl(g.url);
      var gname = pick(g.name, lg);
      if (!gurl || !gname) continue;
      gum.push({ url: gurl, text: gname + (g.price ? " · " + g.price : "") });
    }

    var amz = null;
    if (lg === "ko" && def.amazon && typeof def.amazon.q === "string" && def.amazon.q.replace(/^\s+|\s+$/g, "")) {
      var ac = amazonConf();
      if (ac) {
        amz = {
          url: "https://" + ac.host + "/s?k=" + encodeURIComponent(def.amazon.q) + "&tag=" + ac.tag,
          text: pick(def.amazon.text, lg) || def.amazon.q,
          disclosure: String(ac.cfg.disclosure || "")
        };
      }
    }
    if (!gum.length && !amz) return null;
    return {
      why: pick(def.why, lg),
      gumroad: gum,
      amazon: amz,
      gumroadLabel: c.gumroadLabel,
      amazonLabel: c.amazonLabel,
      amazonKoNote: c.amazonKoNote || ""
    };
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
    // 제휴: 언어별 지정 → 전 언어 공통 → (영문) Amazon Associates 순으로 하나만 쓴다.
    var affUrl = safeUrl(pick(CONFIG.affiliate.urlByLang, lg) || CONFIG.affiliate.url);
    var affText = CONFIG.affiliate.text;
    var affDisclosure = "";
    if (!affUrl) {
      var amz = amazonTarget(lg);
      if (amz) {
        affUrl = safeUrl(amz.url);
        affText = amz.text;
        if (affUrl) affDisclosure = String(CONFIG.affiliate.amazon.disclosure || "");
      }
    }
    var rows = [];

    var sponsorGithub = safeUrl(CONFIG.sponsor.githubUrl);
    if (sponsorUrl || sponsorGithub) {
      var sRow = el("div", "pk-money__row pk-money__row--sponsor");
      if (sponsorUrl) {
        var sLink = el("a", "pk-money__btn", pick(CONFIG.sponsor.text, lg));
        sLink.href = sponsorUrl;
        sLink.target = "_blank";
        sLink.rel = "noopener noreferrer";
        sRow.appendChild(sLink);
      }
      if (sponsorGithub) {
        var ghLink = el("a", "pk-money__btn pk-money__btn--gh", pick(CONFIG.sponsor.githubText, lg) || "GitHub Sponsors");
        ghLink.href = sponsorGithub;
        ghLink.target = "_blank";
        ghLink.rel = "noopener noreferrer";
        sRow.appendChild(ghLink);
      }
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

    // 문맥 맞춤 추천(국문 56종·영문 일부)과 쿠팡 파트너스(국문 전용)는 함께 보여 준다.
    // 쿠팡 파트너스 대가성 고지 문구는 링크와 함께 항상 표시한다.
    var ctx = contextualTarget(lg);
    var cg = coupangTarget(lg);

    if (ctx) {
      if (ctx.gumroad.length) {
        var gRow = el("div", "pk-money__row pk-money__row--context pk-money__row--gumroad");
        var gLabel = pick(ctx.gumroadLabel, lg);
        if (gLabel) gRow.appendChild(el("span", "pk-money__tag", gLabel));
        var gPicks = el("span", "pk-money__picks");
        for (var gi = 0; gi < ctx.gumroad.length; gi++) {
          var gLink = el("a", "pk-money__pick", ctx.gumroad[gi].text);
          gLink.href = ctx.gumroad[gi].url;
          gLink.target = "_blank";
          gLink.rel = "noopener noreferrer";
          gPicks.appendChild(gLink);
        }
        gRow.appendChild(gPicks);
        if (ctx.why) gRow.appendChild(el("span", "pk-money__why", ctx.why));
        rows.push(gRow);
      }
      if (ctx.amazon) {
        var mRow = el("div", "pk-money__row pk-money__row--context pk-money__row--amazon");
        var mLabel = pick(ctx.amazonLabel, lg);
        if (mLabel) mRow.appendChild(el("span", "pk-money__tag", mLabel));
        var mLink = el("a", "pk-money__link", ctx.amazon.text);
        mLink.href = ctx.amazon.url;
        mLink.target = "_blank";
        mLink.rel = "sponsored nofollow noopener noreferrer";
        mRow.appendChild(mLink);
        if (ctx.amazon.disclosure) {
          mRow.appendChild(el("span", "pk-money__disclosure", ctx.amazon.disclosure + (ctx.amazonKoNote ? " " + ctx.amazonKoNote : "")));
        }
        if (ctx.why && !ctx.gumroad.length) mRow.appendChild(el("span", "pk-money__why", ctx.why));
        rows.push(mRow);
      }
    }

    if (cg) {
      var cRow = el("div", "pk-money__row pk-money__row--coupang");
      var cLabel = pick(cg.label, lg);
      if (cLabel) cRow.appendChild(el("span", "pk-money__tag", cLabel));
      var cPicks = el("span", "pk-money__picks");
      for (var ci = 0; ci < cg.items.length; ci++) {
        var cLink = el("a", "pk-money__pick", cg.items[ci].text);
        cLink.href = cg.items[ci].url;
        cLink.target = "_blank";
        cLink.rel = "sponsored nofollow noopener noreferrer";
        cPicks.appendChild(cLink);
      }
      cRow.appendChild(cPicks);
      // 쿠팡 파트너스 필수 고지(표시광고법): 추천 링크 바로 아래에 함께 표시한다.
      cRow.appendChild(el("span", "pk-money__disclosure", cg.disclosure));
      rows.push(cRow);
    }

    if (affUrl) {
      var fRow = el("div", "pk-money__row pk-money__row--aff");
      fRow.appendChild(el("span", "pk-money__tag", pick(CONFIG.affiliate.label, lg)));
      var fLink = el("a", "pk-money__link", pick(affText, lg) || hostOf(affUrl));
      fLink.href = affUrl;
      fLink.target = "_blank";
      fLink.rel = "sponsored nofollow noopener noreferrer";
      fRow.appendChild(fLink);
      // Amazon Associates 운영협약 필수 고지: 제휴 링크 바로 아래에 함께 표시한다.
      if (affDisclosure) fRow.appendChild(el("span", "pk-money__disclosure", affDisclosure));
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
