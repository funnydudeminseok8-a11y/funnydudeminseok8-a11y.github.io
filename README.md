# 생활 도구 (life-tools)

설치도 회원가입도 없이 브라우저에서 바로 쓰는 **무료 생활 계산기·체크리스트·테스트·프롬프트·미니게임 22종**입니다.
모든 페이지가 단일 HTML 파일(인라인 CSS/JS)로 되어 있고, 외부 라이브러리·CDN·서버·API를 쓰지 않습니다.

- 라이브: https://funnydudeminseok8-a11y.github.io/
- 저장소: https://github.com/funnydudeminseok8-a11y/funnydudeminseok8-a11y.github.io

## 구성

| 파일 | 도구 | 하는 일 |
|---|---|---|
| `index.html` | 랜딩 | 22개 도구 카드 목록, 이용 방법, FAQ |
| `dday.html` | D-day 계산기 | D-·D+ 계산, 100일~2000일 기념일 날짜, 기념일 저장(localStorage), 링크 공유 |
| `interest.html` | 예적금·복리 이자 계산기 | 예금/적금, 단리·연복리·월복리, 이자소득세(15.4/9.5/0%) 반영 세후 만기 수령액, 연도별 표, 금리 +0.1~1.0%p 시나리오 |
| `electricity-calculator.html` | 겨울 전기요금 계산기 | 한전 주택용(저압) 누진제 청구액, 온풍기·전기히터·전기장판·가습기 추가 요금, 도시가스 비교 |
| `gifticon-refund-calculator.html` | 기프티콘 환불 계산기 | 만료 후 환불액(5만원 이하 90%·초과 95%·적립금 100%), 소멸 금액, 5년 청구 기한 |
| `game-2048.html` | 2048 숫자 합치기 | 4×4 퍼즐, 키보드·스와이프·드래그, 점수/최고점, 한 수 되돌리기 |
| `game-memory.html` | 카드 짝 맞추기 | 12·16·20장 3단계, 타이머·시도 횟수·최고 기록, 2초 미리보기 |
| `tax-type-test.html` | 연말정산·절약 유형 테스트 | 5문항 → 4유형 결과 카드(준비력·절약 실행력 점수), 유형별 할 일 3가지·읽을거리·도구, 결과 복사/링크 공유 |
| `daily-benefits.html` | 오늘의 지원금·공모전 보드 | 지원금 10·공모전 5·무료 이벤트 9건, D-day 자동 계산·마감 임박순 정렬, 분류 필터, `data/daily-benefits.json`으로 갱신 |
| `ai-prompts.html` | 실무용 AI 프롬프트 20종 | 문서·이메일·엑셀·요약·회의·행정 6개 카테고리, 검색·필터, 원클릭 복사(clipboard + fallback) |
| `privacy.html` | 개인정보처리방침 | 개인정보 미수집, localStorage, 향후 AdSense 쿠키 고지 |
| `salary-net-2026.html` | 연봉 실수령액·4대보험 계산기 | 2026년 요율(국민연금 4.75%·건강보험 3.595%·장기요양 13.14%·고용보험 0.9%), 소득세·지방소득세 추정, 부양가족·비과세 반영 |
| `min-wage-2027.html` | 2027 최저임금·주휴수당 계산기 | 2027년 시급 10,700원(고용노동부고시 제2026-60호), 월 209시간 환산, 주휴수당, 4대보험 공제 |
| `freelancer-33-refund.html` | 프리랜서 3.3% 환급 계산기 | 경비율·인적공제·표준세액공제 반영 종합소득세, 3%+0.3% 기납부와 비교해 환급/추납 추정 |
| `card-deduction-split.html` | 12월 카드 소득공제 계산기 | 총급여 25% 문턱, 공제율·한도(2026년 자녀 수별 한도), 12월 신용 vs 체크 배분 비교 |
| `rent-tax-credit.html` | 월세 세액공제 계산기 | 2026년 귀속 1,000만원·2027년 지급분 1,400만원 한도, 15/17%, 배우자 추가공제와 부부 합산 한도 |
| `car-tax-annual.html` | 자동차세 1월 연납 계산기 | 334/365×5%≈4.58% 공제, 3·6·9월 공제율 표, 양도·폐차 환급 안내 |
| `gas-bill-estimator.html` | 도시가스 요금 계산기 | 서울 주택용 22.5268원/MJ·기본료 1,250원·보정계수 0.9940, 부가세 10%까지 산식 계산 |
| `winter-electricity-tiers.html` | 겨울 전기요금 누진 계산기 | 200·400kWh 문턱 진입 경고, 1,000kWh 초과 슈퍼유저, 난방가전 추가 요금 |
| `jeonwolse-conversion.html` | 전월세 전환율 계산기 | 기준금리 3.25%+2%p와 연 10% 중 낮은 상한(5.25%), 제시 월세 초과 판정 |
| `deposit-vs-installment.html` | 예금 vs 적금 세후 비교 | 같은 금리에서 정기예금·정기적금의 세전/세후 이자(15.4%)와 수익률 비교 |

그 밖에 `robots.txt`, `sitemap.xml`, `404.html`, `.nojekyll`, `data/daily-benefits.json`이 있습니다.

## 오늘의 지원금 보드 갱신 방법

`daily-benefits.html`의 목록은 `data/daily-benefits.json` 한 파일에서 나옵니다.

1. `data/daily-benefits.json`의 `items` 배열에 항목을 추가하거나 수정합니다.
2. `updatedAt`(ISO 8601, 예: `2026-12-06T09:00:00+09:00`)과 `basisDate`를 새 날짜로 바꿉니다.
3. commit·push하면 페이지가 다음 방문 때 JSON을 읽어 목록을 다시 그립니다. 지난 마감 항목은 자동으로 숨겨집니다(D-표시도 방문일 기준으로 다시 계산).

항목 필드: `id`, `category`(지원금·공모전·무료 이벤트), `title`, `host`, `deadline`(YYYY-MM-DD, 상시는 null), `time`(선택), `amount`, `summary`, `eligibility`, `link`, `linkLabel`, `caveat`, `tags`.

HTML 안에도 같은 JSON 사본이 심어져 있어(스크립트 차단·오프라인에서도 목록 표시) SEO용 정적 카드가 됩니다. JSON을 크게 바꿔 정적 사본도 맞추려면 저장소 루트에서 다음을 실행하세요.

```bash
python3 tools/build-daily-benefits.py
```

## 원칙

- **서버 없음**: 계산·게임 로직은 전부 브라우저에서 실행. 입력값은 어디로도 전송되지 않습니다.
- **외부 요청 0건**: 폰트·아이콘·스크립트를 CDN에서 불러오지 않습니다(시스템 폰트 + 이모지 + 인라인 SVG 파비콘).
- **모바일 우선**: 360px 폭에서 가로 스크롤이 생기지 않도록 확인했습니다.
- **저장은 localStorage만**: 기념일·최고 점수. 브라우저 데이터를 지우면 함께 사라집니다.

## 로컬에서 확인

```bash
cd docs/webtools-factory   # 또는 이 저장소 루트
python3 -m http.server 8000
# http://localhost:8000/
```

파일을 직접 열어도(`file://`) 대부분 동작하지만, 상대 링크 확인은 로컬 서버가 편합니다.

## 배포 (GitHub Pages)

이 저장소는 사용자 사이트 저장소(`<계정>.github.io`)이므로 루트(`/`)가 곧 사이트입니다.

```bash
git add .
git commit -m "생활 도구: 계산기·테스트·프롬프트·미니게임 22종"
git push origin main
```

Pages 설정(최초 1회):

```bash
gh api -X POST repos/funnydudeminseok8-a11y/funnydudeminseok8-a11y.github.io/pages \
  -f source[branch]=main -f source[path]=/
```

1~2분 뒤 https://funnydudeminseok8-a11y.github.io/ 가 열립니다. 수정 후에는 같은 방식으로 push하고,
브라우저 캐시가 남으면 `Ctrl+Shift+R`로 새로고침하세요.

## 새 도구 추가하기

1. `docs/webtools-factory/`(또는 이 저장소 루트)에 `my-tool.html`을 만듭니다. 기존 파일의 `<style>`·`<script>` 구조를 복사하면 디자인이 맞습니다.
2. `index.html`의 카드 목록에 `<a class="tool" href="my-tool.html">…</a>`를 추가합니다.
3. `sitemap.xml`에 URL을 추가하고, `index.html`을 참조하는 다른 페이지 하단 링크도 함께 갱신합니다.
4. 브라우저 개발자 도구 콘솔에서 오류가 없는지, 360px 폭에서 가로 스크롤이 없는지 확인합니다.

## 테스트

2026-12-06, Chromium(Playwright)으로 신규 10종과 허브를 데스크톱 1280px·모바일 390px에서 90개 항목으로 다시 확인했습니다(전부 통과).
2026-12-04에는 52개 항목을 확인했다.
결과는 `test-results.json`에 있습니다(저장소에는 올리지 않음).

- 신규 10종: 입력→계산→결과값이 독립 계산과 일치(자동차세 18,301원, 도시가스 106,130원, 전기 63,950원, 연봉 실수령 2,878,313원 등)
- 10종 모두 콘솔 오류 0, 외부 네트워크 요청 0건, 모바일 390px 가로 스크롤 없음
- 허브 카드 22개·sitemap 24개 URL이 실제 파일과 일치

- 8개 페이지 콘솔 오류 0, 외부 네트워크 요청 0건
- D-day 계산(미래·당일·과거·100일), 기념일 저장/삭제/새로고침 유지
- 이자 계산값을 파이썬 독립 계산과 대조(오차 2원 이내): 예금·적금, 월복리·단리, 세후 금액
- 2048 이동·병합·점수·되돌리기·게임오버·새 게임, 타일 겹침 없음
- 카드 짝 맞추기 완주·우승 오버레이·기록 저장, 난이도 전환
- 모바일 390px에서 8개 페이지 모두 가로 스크롤 없음

## 광고(AdSense) 메모

각 페이지에 `<!-- AD-SLOT-A -->` 주석으로 광고 자리를 표시해 두었습니다. 승인 후 광고 스크립트와
광고 단위를 넣으면 됩니다. AdSense의 `ads.txt`는 도메인 루트에 두어야 하므로, 이 저장소 루트에
`ads.txt`를 추가하세요(게시자 ID 발급 후).

## 라이선스

계산 로직과 페이지 코드는 자유롭게 참고·수정할 수 있습니다. 다만 전기요금 요금표, 표준약관 등
근거 자료의 최신 내용은 사용 전에 원 출처에서 다시 확인하세요.
