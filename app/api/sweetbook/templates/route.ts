import { NextResponse } from "next/server";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);

  const bookSpecUid = searchParams.get("bookSpecUid") ?? "SQUAREBOOK_HC";
  const templateKind = searchParams.get("templateKind") ?? "content";
  const category = searchParams.get("category"); // optional (travel 추천)

  const base = process.env.SWEETBOOK_ENV === "sandbox"
    ? "https://api-sandbox.sweetbook.com/v1"
    : "https://api.sweetbook.com/v1";

  const url = new URL(`${base}/templates`);
  url.searchParams.set("bookSpecUid", bookSpecUid);
  url.searchParams.set("templateKind", templateKind);
  if (category) url.searchParams.set("category", category);

  const res = await fetch(url.toString(), {
    headers: {
      Authorization: `Bearer ${process.env.SWEETBOOK_API_KEY}`,
    },
    cache: "no-store",
  });

  const data = await res.json();
  if (!res.ok) {
    return NextResponse.json({ error: data }, { status: res.status });
  }
  return NextResponse.json(data);
}