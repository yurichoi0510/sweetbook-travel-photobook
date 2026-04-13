import { NextResponse } from "next/server";
const { SweetbookClient } = require("bookprintapi-nodejs-sdk");

type Shipping = {
  recipientName: string;
  recipientPhone: string;
  postalCode: string;
  address1: string;
  address2?: string;
  shippingMemo?: string;
};

export async function POST(req: Request) {
  try {
    const body = await req.json();

    const bookUid: string | undefined = body?.bookUid;
    const shipping: Shipping | undefined = body?.shipping;

    if (!bookUid) {
      return NextResponse.json({ error: "bookUid is required" }, { status: 400 });
    }
    if (
      !shipping ||
      !shipping.recipientName ||
      !shipping.recipientPhone ||
      !shipping.postalCode ||
      !shipping.address1
    ) {
      return NextResponse.json(
        { error: "shipping(recipientName, recipientPhone, postalCode, address1) is required" },
        { status: 400 }
      );
    }

    const apiKey = process.env.SWEETBOOK_API_KEY;
    const env = (process.env.SWEETBOOK_ENV || "sandbox").trim();
    if (!apiKey) {
      return NextResponse.json({ error: "SWEETBOOK_API_KEY is missing" }, { status: 400 });
    }

    const client = new SweetbookClient({ apiKey, environment: env });

    // (선택) 샌드박스 충전금 체크 (예제2 기반)
    const balance = await client.credits.getBalance();
    if (balance.balance < 50000) {
      await client.credits.sandboxCharge(100000, "웹앱 테스트 충전");
    }

    // 1) 견적
    const estimate = await client.orders.estimate({
      items: [{ bookUid, quantity: 1 }],
    });

    // 2) 주문 생성
    const order = await client.orders.create({
      items: [{ bookUid, quantity: 1 }],
      shipping: {
        recipientName: shipping.recipientName,
        recipientPhone: shipping.recipientPhone,
        postalCode: shipping.postalCode,
        address1: shipping.address1,
        address2: shipping.address2 ?? "",
        shippingMemo: shipping.shippingMemo ?? "",
      },
      externalRef: `WEB-${Date.now()}`, // 중복 방지
    });

    // 3) 주문 상세
    const detail = await client.orders.get(order.orderUid);

    return NextResponse.json({
      estimate,
      orderUid: order.orderUid,
      detail,
    });
  } catch (e: any) {
    console.error("Order error:", e);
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