import { NextResponse } from "next/server";
const { SweetbookClient } = require("bookprintapi-nodejs-sdk");

function toYYMM(dateStr: string) {
  // "2026-03-01" -> "26.03"
  if (!dateStr || dateStr.length < 7) return "";
  const yy = dateStr.slice(2, 4);
  const mm = dateStr.slice(5, 7);
  return `${yy}.${mm}`;
}

function parseMinPageError(rawText: string) {
  // errors: ["최소 페이지 미달: 현재 4p, 최소 24p"]
  try {
    const j = JSON.parse(rawText);
    const msg: string = j?.errors?.[0] ?? "";
    const m = msg.match(/현재\s+(\d+)p,\s*최소\s+(\d+)p/);
    if (!m) return null;
    return { current: Number(m[1]), min: Number(m[2]) };
  } catch {
    return null;
  }
}

async function finalizeRaw(bookUid: string, apiKey: string, env: string) {
  const base =
    env === "sandbox"
      ? "https://api-sandbox.sweetbook.com/v1"
      : "https://api.sweetbook.com/v1";

  // 문서 기준: /v1/books/{bookUid}/finalization (요청 바디 없음)
  const res = await fetch(`${base}/books/${bookUid}/finalization`, {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}` },
    cache: "no-store",
  });

  const text = await res.text();
  return { status: res.status, text };
}

export async function POST(req: Request) {
  try {
    const body = await req.json();

    const title = body?.title ?? "테스트 포토북";
    const pages = Array.isArray(body?.pages) ? body.pages : [];
    const startDate = body?.startDate ?? "";
    const endDate = body?.endDate ?? "";

    const apiKey = process.env.SWEETBOOK_API_KEY;
    const env = (process.env.SWEETBOOK_ENV || "sandbox").trim();

    if (!apiKey) {
      return NextResponse.json({ error: "SWEETBOOK_API_KEY is missing" }, { status: 400 });
    }

    // 템플릿 UID (너가 .env에 넣은 값)
    const COVER_TEMPLATE_UID = process.env.SWEETBOOK_COVER_TEMPLATE_UID; // 79yjMH3qRPly
    const LEFT_TEMPLATE_UID = process.env.SWEETBOOK_CONTENT_TEMPLATE_UID; // 2R8uMwVgTrpc
    if (!COVER_TEMPLATE_UID || !LEFT_TEMPLATE_UID) {
      return NextResponse.json(
        { error: "템플릿 UID가 필요합니다 (.env: SWEETBOOK_COVER_TEMPLATE_UID, SWEETBOOK_CONTENT_TEMPLATE_UID)" },
        { status: 400 }
      );
    }

    // 우측 템플릿/빈내지 UID는 코드에 고정(너가 확인한 값)
    const RIGHT_TEMPLATE_UID = "5B4ds6i0Rywx";
    const LEFT_BLANK_UID = "2mi1ao0Z4Vxl";

    const client = new SweetbookClient({
      apiKey,
      environment: env,
    });

    // 1) 책 생성
    const book = await client.books.create({
      bookSpecUid: "SQUAREBOOK_HC",
      title,
      creationType: "TEST",
    });
    const bookUid = book.bookUid || book.uid;

    // 2) 표지 생성 (79yj... required: coverPhoto, title, dateRange)
    const coverPhoto = pages[0]?.photoUrl ?? "https://picsum.photos/seed/cover/800/600";
    const dateRange =
      startDate && endDate ? `${toYYMM(startDate)} - ${toYYMM(endDate)}` : "26.03 - 26.03";

    await client.covers.create(bookUid, COVER_TEMPLATE_UID, {
      coverPhoto,
      title,
      dateRange,
    });

    // 3) 내지 생성: 좌(사진+날짜+제목+본문) + 우(월/일/본문) 페어로 넣기
    for (let i = 0; i < pages.length; i++) {
      const p = pages[i];

      const now = new Date();
      const leftDate = `${now.getMonth() + 1}.${now.getDate()}`; // "4.13"
      const leftTitle = p.locationName ?? title;
      const leftDiary = (p.memo ?? "").trim() || "오늘의 기록";

      // 좌측(2R8u... required: photo1, date, title, diaryText)
      await client.contents.insert(
        bookUid,
        LEFT_TEMPLATE_UID,
        {
          photo1: p.photoUrl,
          date: leftDate,
          title: leftTitle,
          diaryText: leftDiary,
        },
        { breakBefore: "page" }
      );

      // 우측(5B4d... required: monthNum(2자리), dayNum(2자리), diaryText)
      const monthNum = String(now.getMonth() + 1).padStart(2, "0");
      const dayNum = String(now.getDate()).padStart(2, "0");

      await client.contents.insert(
        bookUid,
        RIGHT_TEMPLATE_UID,
        {
          monthNum,
          dayNum,
          diaryText: leftDiary, // 비워두지 말기
        },
        { breakBefore: "page" }
      );
    }

    // 4) 최종화: REST로 먼저 시도 → "최소 페이지 미달"이면 자동 패딩 후 재시도
    //    (SDK finalize는 details null이라 디버깅이 어려워서 여기선 REST 기준으로 확실하게 감)
    let fin = await finalizeRaw(bookUid, apiKey, env);

    if (fin.status === 400) {
      const parsed = parseMinPageError(fin.text);

      if (parsed) {
        let current = parsed.current;
        const min = parsed.min;

        // 페이지는 2페이지(좌+우)씩 채우는 게 안전 (증분 규칙이 2인 경우가 일반적)
        while (current < min) {
          // 좌측 빈내지 1p (required 없음)
          await client.contents.insert(bookUid, LEFT_BLANK_UID, {}, { breakBefore: "page" });
          current++;

          // 우측은 required 3개가 필요하므로 최소값으로 채움
          const now = new Date();
          await client.contents.insert(
            bookUid,
            RIGHT_TEMPLATE_UID,
            {
              monthNum: String(now.getMonth() + 1).padStart(2, "0"),
              dayNum: String(now.getDate()).padStart(2, "0"),
              diaryText: " ", // 공백 한 칸이라도(빈 문자열은 실패 가능)
            },
            { breakBefore: "page" }
          );
          current++;
        }

        // 패딩 후 다시 finalize
        fin = await finalizeRaw(bookUid, apiKey, env);
      }
    }

    // finalize 결과 처리
    if (fin.status < 200 || fin.status >= 300) {
      return NextResponse.json(
        { error: "Finalization failed", status: fin.status, raw: fin.text, bookUid },
        { status: 500 }
      );
    }

    // 성공 JSON 파싱해서 반환
    let finalizedJson: any = {};
    try {
      finalizedJson = fin.text ? JSON.parse(fin.text) : {};
    } catch {
      finalizedJson = { raw: fin.text };
    }

    return NextResponse.json({
      bookUid,
      finalized: finalizedJson,
    });
  } catch (e: any) {
    console.error("Sweetbook error:", e);
    return NextResponse.json(
      {
        error: e?.message ?? String(e),
        statusCode: e?.statusCode ?? null,
        details: e?.details ?? null,
      },
      { status: 500 }
    );
  }
}