# Sweetbook Travel Photobook (Book Print API)

여행 사진을 **장소별 대표사진 1장 + 메모**로 정리해 포토북을 만들고(최종화), **견적/주문까지** 진행하는 웹앱입니다.

> Sandbox 환경 기준(테스트 전용). 실제 인쇄·배송은 이루어지지 않습니다.

---

## 1) 서비스 소개

- 한 문장 소개: 여행 사진을 장소별로 정리해 **바로 포토북으로 주문**할 수 있게 하는 서비스
- 타겟 고객
  - 여행 사진 정리/앨범 제작이 번거로운 사용자
  - 여행 후 기념 앨범을 빠르게 만들고 싶은 커플/가족
- 주요 기능
  - 실행 직후 바로 확인 가능한 **여행/장소/사진 더미 데이터** 제공(대표사진 선택 가능)
  - 장소별 대표사진 1장 선택 + 메모 입력
  - 포토북 생성: 책 생성 → 표지/내지 템플릿 적용 → 페이지 규칙 충족(자동 패딩) → 최종화
  - 주문: 견적(estimate) → 주문 생성(create) → 주문 상세(get)
  - 보안/UI: 화면에는 **주문 요약 카드만 표시**(주문/배송지 전체 JSON 미노출), 주문 시 배송지 입력 모달 제공

---

## 2) 실행 방법 (복사-붙여넣기만으로 실행 가능)

### 설치
```bash
npm install
````

### 환경변수 설정

```bash
cp .env.example .env.local
```

`.env.local`에 Sandbox API Key를 입력합니다.

### 실행

```bash
npm run dev
```

접속:

* [http://localhost:3000/trips](http://localhost:3000/trips)

---

## 3) 환경 변수 (.env.example)

> API Key는 커밋하지 않습니다. `.env.local`을 사용하세요.

예시:

```bash
SWEETBOOK_ENV=sandbox
SWEETBOOK_API_KEY=SB_YOUR_SANDBOX_KEY

# 검증된 템플릿 UID (SQUAREBOOK_HC)
SWEETBOOK_COVER_TEMPLATE_UID=79yjMH3qRPly
SWEETBOOK_CONTENT_TEMPLATE_UID=2R8uMwVgTrpc
```

---

## 4) 사용한 API 목록

| API                                        | 용도                  | 사용 위치                              |
| ------------------------------------------ | ------------------- | ---------------------------------- |
| POST /v1/books                             | 책 생성(DRAFT)         | `app/api/sweetbook/book/route.ts`  |
| POST /v1/books/{bookUid}/cover             | 표지 템플릿 적용           | `app/api/sweetbook/book/route.ts`  |
| POST /v1/books/{bookUid}/contents          | 내지 템플릿 적용(페이지 삽입)   | `app/api/sweetbook/book/route.ts`  |
| POST /v1/books/{bookUid}/finalization      | 최종화(FINALIZED)      | `app/api/sweetbook/book/route.ts`  |
| POST /v1/orders/estimate                   | 주문 견적               | `app/api/sweetbook/order/route.ts` |
| POST /v1/orders                            | 주문 생성               | `app/api/sweetbook/order/route.ts` |
| GET /v1/orders/{orderUid}                  | 주문 상세/상태 조회         | `app/api/sweetbook/order/route.ts` |
| GET /v1/credits/balance                    | 충전금 확인              | `app/api/sweetbook/order/route.ts` |
| POST /v1/credits/sandboxCharge             | 샌드박스 충전(테스트)        | `app/api/sweetbook/order/route.ts` |
| GET /v1/templates, GET /v1/templates/{uid} | 템플릿 목록/상세(파라미터 확인용) | `app/api/sweetbook/templates/*`    |

---

## 5) 사용자 시나리오(동작 흐름)

1. `/trips`에서 여행 선택
2. 장소별 대표사진 1장 선택 + 메모 입력
3. **책 만들기**

   * books.create
   * cover 템플릿 적용(필수 파라미터: `coverPhoto`, `title`, `dateRange`)
   * content 템플릿 적용(필수 파라미터: `photo1`, `date`, `title`, `diaryText`)
   * 최종화 시 “최소 페이지 미달”이 발생하면 **빈 페이지를 자동 추가**해 최소 페이지를 만족한 뒤 최종화 재시도
4. **주문하기**

   * 배송지 입력 모달(전화번호 자동 하이픈)
   * orders.estimate → orders.create → orders.get
   * 화면에는 주문 요약(상태/주문번호/금액/수령인)만 표시

---

## 6) 구현 포인트

### (1) API Key 보안 처리

* API Key는 프론트에 노출하지 않고 Next.js API Route(서버)에서만 사용합니다.
* `.env.example`만 커밋하고 실제 키는 `.env.local`에 저장합니다.

### (2) 템플릿 파라미터 매칭

* 템플릿 상세(`parameters.definitions`)를 확인해 required 파라미터 키에 맞춰 표지/내지를 적용합니다.

### (3) 최종화 페이지 규칙 자동 충족

* BookSpec의 최소 페이지 규칙을 만족하지 못하면 최종화가 실패합니다.
* finalization 응답의 에러 메시지에서 “현재/최소 페이지”를 파싱해 **최소 페이지에 도달할 때까지 자동 패딩** 후 최종화를 재시도합니다.

---

## 7) AI 도구 사용 내역

| AI 도구   | 활용 내용                                                               |
| ------- | ------------------------------------------------------------------- |
| ChatGPT | API 연동/디버깅(템플릿 파라미터, 최종화 페이지 규칙), UI 개선(배송지 모달/요약 카드), 더미 데이터 구조 설계 |

---

## 8) 설계 의도 / 비즈니스 가능성 / 향후 개선

* 설계 의도: 여행 포토북은 “콘텐츠를 책으로 만드는 경험”을 직관적으로 보여주며, 구매 전환이 쉬운 주제입니다.
* 비즈니스 가능성: 여행/커플/가족 기념 앨범 수요가 크고, 사용자가 가장 귀찮아하는 “정리” 과정을 자동화하면 전환율을 높일 수 있습니다.
* 향후 개선

  * 실제 갤러리 업로드(Photos API) 및 EXIF/위치 기반 자동 분류 고도화
  * 템플릿 선택 UI(표지/내지 테마 선택)
  * 웹훅 연동으로 배송 상태 알림
