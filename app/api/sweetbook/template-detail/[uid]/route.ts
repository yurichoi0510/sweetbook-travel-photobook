import { NextResponse } from "next/server";

export async function GET(
  _req: Request,
  context: { params: Promise<{ uid: string }> }
) {
  const { uid } = await context.params;

  const apiKey = process.env.SWEETBOOK_API_KEY;
  const env = (process.env.SWEETBOOK_ENV || "sandbox").trim();
  if (!apiKey) return NextResponse.json({ error: "SWEETBOOK_API_KEY missing" }, { status: 400 });

  const base =
    env === "sandbox"
      ? "https://api-sandbox.sweetbook.com/v1"
      : "https://api.sweetbook.com/v1";

  const urls = [
    `${base}/templates/${encodeURIComponent(uid)}`,
    `${base}/Templates/${encodeURIComponent(uid)}`,
  ];

  for (const url of urls) {
    const res = await fetch(url, {
      headers: { Authorization: `Bearer ${apiKey}` },
      cache: "no-store",
    });

    const text = await res.text();
    let json: any = {};
    try { json = text ? JSON.parse(text) : {}; } catch { json = { raw: text }; }

    if (res.ok) return NextResponse.json({ calledUrl: url, ...json });
  }

  return NextResponse.json({ error: "Not Found", tried: urls }, { status: 404 });
}