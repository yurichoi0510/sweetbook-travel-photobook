# Travel Photobook (Sweetbook Book Print API)

여행 사진을 **장소별로 대표사진 1장 + 메모**로 정리해 포토북을 만들고(최종화), 견적/주문까지 진행하는 웹앱입니다.

## 1) 서비스 소개

- 한 문장: 여행 기록을 “장소별 한 장”로 자동 정리해 **바로 책으로 주문**할 수 있게 만드는 서비스
- 타겟 고객
  - 여행을 자주 가지만 사진 정리/앨범 제작이 귀찮은 사람
  - 여행 후 커플/가족 기념 앨범을 빠르게 만들고 싶은 사용자
- 주요 기능
  - 여행 더미 데이터(여행/장소/사진) 제공 → 실행 직후 바로 확인 가능
  - 장소별 대표사진 선택 + 메모 입력
  - 포토북 생성: 책 생성 → 표지/내지 템플릿 적용 → **페이지 최소 규칙 충족(자동 패딩)** → 최종화
  - 주문: 견적(estimate) → 주문 생성(create) → 주문 상태 확인(get)

> 과제 요구사항에 따라 실행 직후 확인 가능한 더미 데이터를 레포에 포함했습니다. (AI 생성 포함 가능)  
> 또한 Books API + Orders API를 필수로 사용했습니다.

---

## 2) 실행 방법 (복사-붙여넣기로 실행 가능)

### 설치
```bash
npm install
환경변수 설정
cp .env.example .env.local

.env.local에 Sandbox API Key를 입력합니다.

실행
npm run dev

브라우저에서 아래로 접속:

http://localhost:3000/trips
3) 환경 변수 (.env.local)

.env.example를 참고하세요. API Key는 절대 커밋하지 않습니다.

예시:

SWEETBOOK_ENV=sandbox
SWEETBOOK_API_KEY=SB_YOUR_SANDBOX_KEY

# templates (프로젝트에서 검증 완료된 템플릿)
SWEETBOOK_COVER_TEMPLATE_UID=79yjMH3qRPly
SWEETBOOK_CONTENT_TEMPLATE_UID=2R8uMwVgTrpc
4) 사용한 Book Print API 목록
API	용도	구현 위치
POST /books	책 생성(DRAFT)	/api/sweetbook/book
POST /books/{bookUid}/cover	표지 템플릿 적용	/api/sweetbook/book
POST /books/{bookUid}/contents	내지 템플릿 적용(페이지 삽입)	/api/sweetbook/book
POST /books/{bookUid}/finalization	최종화(FINALIZED)	/api/sweetbook/book
POST /orders/estimate	주문 견적 조회	/api/sweetbook/order
POST /orders	주문 생성	/api/sweetbook/order
GET /orders/{orderUid}	주문 상세/상태 조회	/api/sweetbook/order
GET /credits/balance	충전금 확인	/api/sweetbook/order
POST /credits/sandboxCharge	샌드박스 테스트 충전	/api/sweetbook/order
GET /templates, GET /templates/{uid}	템플릿 목록/상세 조회(파라미터 확인)	/api/sweetbook/templates, /api/sweetbook/template-detail/[uid]
5) 동작 흐름
/trips에서 여행 선택
장소별 대표사진 1장 선택 + 메모 입력
“책 만들기”
books.create
cover template 적용(필수 파라미터: coverPhoto/title/dateRange)
content template 적용(필수 파라미터: photo1/date/title/diaryText + 우측 템플릿 페어)
최종화 시 최소 페이지 규칙 미달이면 빈 페이지 자동 추가 후 재시도
“주문하기”
배송지 모달 입력(전화번호 자동 하이픈)
estimate → create → get
주문 요약 카드(orderUid/상태/금액/수령인) 표시
6) 구현 포인트
(1) 템플릿 파라미터 정확 매칭

템플릿마다 required 파라미터 키가 달라서 /templates/{uid}로 parameters.definitions를 확인하고, 그 키로 요청을 구성했습니다.

(2) 최종화 페이지 규칙 자동 충족

BookSpec 규칙에 의해 최종화 시 “최소 페이지 미달”이 발생할 수 있어, finalization 응답 에러 메시지에서 현재/최소 페이지를 파싱해 최소 페이지(예: 24p)를 만족할 때까지 자동 패딩 후 최종화를 재시도하도록 구현했습니다.

7) AI 도구 사용 내역
AI 도구	활용 내용
ChatGPT	API 연동/디버깅(템플릿 파라미터, 최종화 페이지 규칙 대응), UI 개선(배송지 모달/요약 카드), 더미 데이터 설계
8) 설계 의도 / 비즈니스 가능성 / 향후 개선
왜 이 서비스를 선택했는지
“사진을 책으로 만든다”는 API의 핵심 경험을 가장 직관적으로 보여줄 수 있는 주제가 여행 포토북이라고 판단했습니다.
비즈니스 가능성
여행/커플/가족 단위의 기념 앨범 수요가 크고, 사용자가 가장 귀찮아하는 “정리” 단계를 자동화하면 구매 전환이 쉬워집니다.
시간이 더 있었다면 추가할 기능
실제 갤러리 연동(권한 기반 업로드), 위치/날짜 메타데이터 기반 자동 분류 고도화
템플릿 선택 UI(사용자 취향별 표지/내지 선택)
주문 상태 웹훅 연동(배송 시작/완료 알림)
