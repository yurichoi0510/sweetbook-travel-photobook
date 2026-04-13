import { NextResponse } from "next/server";

export async function GET(
  req: Request,
  { params }: { params: { templateUid: string } }
) {
  const env = (process.env.SWEETBOOK_ENV || "sandbox").trim();
  const base =
    env === "sandbox"
      ? "https://api-sandbox.sweetbook.com/v1"
      : "https://api.sweetbook.com/v1";

  const uid = encodeURIComponent(params.templateUid);

  const url = `${base}/templates/${uid}`;
  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${process.env.SWEETBOOK_API_KEY}` },
    cache: "no-store",
  });

  const data = await res.json().catch(() => ({}));
  return NextResponse.json(
    { calledUrl: url, ...data },
    { status: res.status }
  );
}