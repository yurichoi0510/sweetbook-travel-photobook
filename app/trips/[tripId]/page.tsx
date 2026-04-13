"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";

type Shipping = {
  recipientName: string;
  recipientPhone: string;
  postalCode: string;
  address1: string;
  address2: string;
  shippingMemo: string;
};

function formatKoreanPhone(input: string) {
  const digits = (input || "").replace(/\D/g, "").slice(0, 11);

  if (digits.startsWith("02")) {
    if (digits.length <= 2) return digits;
    if (digits.length <= 5) return `${digits.slice(0, 2)}-${digits.slice(2)}`;
    if (digits.length <= 9) return `${digits.slice(0, 2)}-${digits.slice(2, 5)}-${digits.slice(5)}`;
    return `${digits.slice(0, 2)}-${digits.slice(2, 6)}-${digits.slice(6)}`;
  }

  if (digits.length <= 3) return digits;
  if (digits.length <= 7) return `${digits.slice(0, 3)}-${digits.slice(3)}`;
  if (digits.length <= 10) return `${digits.slice(0, 3)}-${digits.slice(3, 6)}-${digits.slice(6)}`;
  return `${digits.slice(0, 3)}-${digits.slice(3, 7)}-${digits.slice(7)}`;
}

function onlyDigits(input: string, maxLen: number) {
  return (input || "").replace(/\D/g, "").slice(0, maxLen);
}

async function copyToClipboard(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

export default function TripDetailPage() {
  const { tripId } = useParams<{ tripId: string }>();

  const [trip, setTrip] = useState<any>(null);
  const [status, setStatus] = useState<string>("");
  const [bookUid, setBookUid] = useState<string | null>(null);

  // 주문 결과는 "요약 카드"만 보여줄 거라 detail만 저장
  const [orderSummary, setOrderSummary] = useState<{
    orderUid: string;
    orderStatusDisplay: string;
    totalAmount: number;
    totalShippingFee: number;
    recipientName: string;
    recipientPhone: string;
  } | null>(null);

  // 배송지 모달
  const [isShippingModalOpen, setIsShippingModalOpen] = useState(false);

  // 로딩 상태
  const [isCreatingBook, setIsCreatingBook] = useState(false);
  const [isSubmittingOrder, setIsSubmittingOrder] = useState(false);

  const [shipping, setShipping] = useState<Shipping>({
    recipientName: "",
    recipientPhone: "",
    postalCode: "",
    address1: "",
    address2: "",
    shippingMemo: "",
  });

  const [shippingError, setShippingError] = useState<string>("");

  // focus refs
  const nameRef = useRef<HTMLInputElement | null>(null);
  const phoneRef = useRef<HTMLInputElement | null>(null);
  const zipRef = useRef<HTMLInputElement | null>(null);
  const addr1Ref = useRef<HTMLInputElement | null>(null);

  // --- 여행 데이터 로딩 ---
  useEffect(() => {
    if (!tripId) return;

    fetch("/api/trips", { cache: "no-store" })
      .then(async (res) => {
        if (!res.ok) throw new Error(await res.text());
        return res.json();
      })
      .then((all) => {
        const found = all.find((t: any) => t.id === tripId);
        setTrip(found ?? null);
      })
      .catch((e) => setStatus(`여행 불러오기 실패: ${e?.message ?? String(e)}`));
  }, [tripId]);

  // --- 배송지 localStorage 저장/불러오기 ---
  useEffect(() => {
    try {
      const raw = localStorage.getItem("sweetbook_shipping");
      if (raw) {
        const parsed = JSON.parse(raw);
        setShipping((prev) => ({ ...prev, ...parsed }));
      }
    } catch {}
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem("sweetbook_shipping", JSON.stringify(shipping));
    } catch {}
  }, [shipping]);

  // --- pages 생성(장소별 대표사진 + 메모) ---
  const pages = useMemo(() => {
    if (!trip) return [];
    return trip.locations.map((loc: any) => {
      const selected = loc.photos.find((p: any) => p.id === loc.selectedPhotoId);
      return {
        locationName: loc.name,
        photoUrl: selected?.url,
        memo: loc.memo,
      };
    });
  }, [trip]);

  const selectPhoto = (locId: string, photoId: string) => {
    setTrip((prev: any) => ({
      ...prev,
      locations: prev.locations.map((l: any) =>
        l.id === locId ? { ...l, selectedPhotoId: photoId } : l
      ),
    }));
  };

  const updateMemo = (locId: string, memo: string) => {
    setTrip((prev: any) => ({
      ...prev,
      locations: prev.locations.map((l: any) => (l.id === locId ? { ...l, memo } : l)),
    }));
  };

  const onChangeShipping = (key: keyof Shipping, value: string) => {
    setShipping((prev) => ({ ...prev, [key]: value }));
  };

  const onChangePhone = (value: string) => {
    setShipping((prev) => ({ ...prev, recipientPhone: formatKoreanPhone(value) }));
  };

  const onChangePostalCode = (value: string) => {
    setShipping((prev) => ({ ...prev, postalCode: onlyDigits(value, 5) }));
  };

  // --- 책 만들기 ---
  const createBook = async () => {
    if (!trip) return;

    setIsCreatingBook(true);
    setStatus("책 생성/최종화 진행 중...");
    setOrderSummary(null);
    setBookUid(null);

    try {
      const res = await fetch("/api/sweetbook/book", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: trip.title,
          startDate: trip.startDate,
          endDate: trip.endDate,
          pages,
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setStatus(`책 만들기 실패(${res.status})`);
        console.error(data);
        return;
      }

      const uid = data.bookUid ?? null;
      setBookUid(uid);
      setStatus(`책 최종화 완료! bookUid=${uid}`);
    } finally {
      setIsCreatingBook(false);
    }
  };

  // --- 주문하기 클릭: 배송지 모달 오픈 ---
  const openOrderModal = () => {
    setShippingError("");
    if (!bookUid) {
      setStatus("먼저 책 만들기를 완료해야 주문할 수 있어요.");
      alert("먼저 책 만들기를 완료하세요!");
      return;
    }
    setIsShippingModalOpen(true);
    setTimeout(() => nameRef.current?.focus(), 50);
  };

  const validateShipping = () => {
    if (!shipping.recipientName.trim()) {
      setShippingError("수령인 이름을 입력해줘!");
      setTimeout(() => nameRef.current?.focus(), 0);
      return false;
    }
    if (!shipping.recipientPhone.trim()) {
      setShippingError("휴대폰 번호를 입력해줘!");
      setTimeout(() => phoneRef.current?.focus(), 0);
      return false;
    }
    if (!shipping.postalCode.trim()) {
      setShippingError("우편번호를 입력해줘!");
      setTimeout(() => zipRef.current?.focus(), 0);
      return false;
    }
    if (!shipping.address1.trim()) {
      setShippingError("주소1(도로명)을 입력해줘!");
      setTimeout(() => addr1Ref.current?.focus(), 0);
      return false;
    }
    setShippingError("");
    return true;
  };

  // --- 주문 제출 ---
  const submitOrder = async () => {
    if (!bookUid) return;
    if (!validateShipping()) return;

    setIsSubmittingOrder(true);
    setStatus("주문 생성 중...");
    setOrderSummary(null);

    try {
      const res = await fetch("/api/sweetbook/order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bookUid, shipping }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setStatus(`주문 실패(${res.status})`);
        console.error(data);
        return;
      }

      const detail = data?.detail;
      setOrderSummary({
        orderUid: data.orderUid,
        orderStatusDisplay: detail?.orderStatusDisplay ?? "완료",
        totalAmount: detail?.totalAmount ?? 0,
        totalShippingFee: detail?.totalShippingFee ?? 0,
        recipientName: detail?.recipientName ?? shipping.recipientName,
        recipientPhone: detail?.recipientPhone ?? shipping.recipientPhone,
      });

      setStatus(`주문 생성 완료! orderUid=${data.orderUid}`);
      setIsShippingModalOpen(false);
    } finally {
      setIsSubmittingOrder(false);
    }
  };

  // --- ESC 닫기 / Ctrl+Enter 제출 ---
  useEffect(() => {
    if (!isShippingModalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsShippingModalOpen(false);
      if ((e.ctrlKey || e.metaKey) && e.key === "Enter") submitOrder();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isShippingModalOpen, bookUid, shipping]);

  if (!trip) {
    return (
      <div className="min-h-screen bg-zinc-50 p-6 text-zinc-900 dark:bg-black dark:text-zinc-50">
        <div className="mx-auto max-w-3xl">
          <div className="text-sm text-zinc-600 dark:text-zinc-400">Loading...</div>
          {status && (
            <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900 dark:bg-red-950 dark:text-red-200">
              {status}
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-zinc-50 text-zinc-900 dark:bg-black dark:text-zinc-50">
      <main className="mx-auto flex max-w-3xl flex-col gap-6 px-6 py-12">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-2xl font-semibold tracking-tight">{trip.title}</h2>
            <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
              장소별 대표사진 1장을 선택하고 메모를 남긴 뒤 포토북을 만들고 주문합니다.
            </p>
          </div>

          <Link
            href="/trips"
            className="text-sm text-zinc-600 underline underline-offset-4 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-50"
          >
            목록으로
          </Link>
        </div>

        {/* 장소별 대표사진/메모 */}
        <div className="grid gap-4">
          {trip.locations.map((loc: any) => (
            <section
              key={loc.id}
              className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-950"
            >
              <div className="text-lg font-medium">{loc.name}</div>

              <div className="mt-4 grid grid-cols-2 gap-3">
                {loc.photos.map((p: any) => {
                  const selected = p.id === loc.selectedPhotoId;
                  return (
                    <button
                      key={p.id}
                      onClick={() => selectPhoto(loc.id, p.id)}
                      className={`overflow-hidden rounded-xl border transition ${
                        selected
                          ? "border-zinc-900 ring-2 ring-zinc-900 dark:border-zinc-50 dark:ring-zinc-50"
                          : "border-zinc-200 hover:border-zinc-300 dark:border-zinc-800 dark:hover:border-zinc-700"
                      }`}
                      type="button"
                    >
                      <img src={p.url} alt="" className="h-44 w-full object-cover" />
                    </button>
                  );
                })}
              </div>

              <textarea
                value={loc.memo}
                onChange={(e) => updateMemo(loc.id, e.target.value)}
                placeholder="이 장소 메모를 적어주세요"
                className="mt-4 w-full rounded-xl border border-zinc-200 bg-white p-3 text-sm outline-none focus:border-zinc-900 dark:border-zinc-800 dark:bg-zinc-950 dark:focus:border-zinc-50"
              />
            </section>
          ))}
        </div>

        {/* CTA */}
        <div className="flex flex-col gap-3 sm:flex-row">
          <button
            onClick={createBook}
            disabled={isCreatingBook}
            className={`inline-flex h-12 items-center justify-center rounded-full px-6 text-sm font-medium transition
              ${
                isCreatingBook
                  ? "bg-zinc-400 text-white dark:bg-zinc-700"
                  : "bg-zinc-900 text-zinc-50 hover:bg-zinc-800 dark:bg-zinc-50 dark:text-zinc-900 dark:hover:bg-zinc-200"
              }`}
          >
            {isCreatingBook ? "책 만드는 중..." : "책 만들기"}
          </button>

          <button
            onClick={openOrderModal}
            className="inline-flex h-12 items-center justify-center rounded-full border border-zinc-300 bg-transparent px-6 text-sm font-medium hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-900"
          >
            주문하기
          </button>
        </div>

        {status && <div className="text-sm text-zinc-600 dark:text-zinc-400">{status}</div>}

        {/* bookUid 표시 + 복사 */}
        <div className="rounded-xl border border-zinc-200 bg-white p-3 text-sm dark:border-zinc-800 dark:bg-zinc-950">
          <div className="flex items-center justify-between gap-3">
            <div className="truncate">
              bookUid: <b>{bookUid ?? "-"}</b>
            </div>
            <button
              type="button"
              className="rounded-lg border border-zinc-200 px-2 py-1 text-xs hover:bg-zinc-100 dark:border-zinc-800 dark:hover:bg-zinc-900"
              onClick={async () => {
                if (!bookUid) return;
                const ok = await copyToClipboard(bookUid);
                alert(ok ? "bookUid 복사 완료!" : "복사 실패 😭");
              }}
              disabled={!bookUid}
            >
              복사
            </button>
          </div>
        </div>

        {/* 주문 요약 카드 (JSON 대신) */}
        {orderSummary && (
          <section className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-950">
            <div className="flex items-start justify-between gap-3">
              <h3 className="text-lg font-medium">주문 요약</h3>
              <button
                type="button"
                className="rounded-lg border border-zinc-200 px-2 py-1 text-xs hover:bg-zinc-100 dark:border-zinc-800 dark:hover:bg-zinc-900"
                onClick={async () => {
                  const ok = await copyToClipboard(orderSummary.orderUid);
                  alert(ok ? "orderUid 복사 완료!" : "복사 실패 😭");
                }}
              >
                주문번호 복사
              </button>
            </div>

            <div className="mt-3 grid gap-2 text-sm text-zinc-700 dark:text-zinc-300">
              <div>
                상태: <b>{orderSummary.orderStatusDisplay}</b>
              </div>
              <div>
                주문번호: <b>{orderSummary.orderUid}</b>
              </div>
              <div>
                총 결제금액: <b>{orderSummary.totalAmount}</b> KRW
              </div>
              <div>
                배송비: <b>{orderSummary.totalShippingFee}</b> KRW
              </div>
              <div>
                수령인: <b>{orderSummary.recipientName}</b> ({orderSummary.recipientPhone})
              </div>
            </div>
          </section>
        )}
      </main>

      {/* 배송지 모달 */}
      {isShippingModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setIsShippingModalOpen(false);
          }}
        >
          <div className="w-full max-w-lg rounded-2xl border border-zinc-200 bg-white p-5 shadow-xl dark:border-zinc-800 dark:bg-zinc-950">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="text-lg font-medium">배송지 입력</h3>
                <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
                  주문을 진행하려면 배송지 정보를 입력하세요. (ESC 닫기 / Ctrl·⌘+Enter 제출)
                </p>
              </div>

              <button
                type="button"
                className="rounded-lg border border-zinc-200 px-3 py-1 text-sm hover:bg-zinc-100 dark:border-zinc-800 dark:hover:bg-zinc-900"
                onClick={() => setIsShippingModalOpen(false)}
                disabled={isSubmittingOrder}
              >
                닫기
              </button>
            </div>

            {shippingError && (
              <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950 dark:text-red-200">
                {shippingError}
              </div>
            )}

            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <input
                ref={nameRef}
                className="w-full rounded-xl border border-zinc-200 bg-white p-3 text-sm outline-none focus:border-zinc-900 dark:border-zinc-800 dark:bg-zinc-950 dark:focus:border-zinc-50"
                placeholder="수령인 이름*"
                value={shipping.recipientName}
                onChange={(e) => onChangeShipping("recipientName", e.target.value)}
                autoFocus
              />
              <input
                ref={phoneRef}
                className="w-full rounded-xl border border-zinc-200 bg-white p-3 text-sm outline-none focus:border-zinc-900 dark:border-zinc-800 dark:bg-zinc-950 dark:focus:border-zinc-50"
                placeholder="휴대폰(010-1234-5678)*"
                value={shipping.recipientPhone}
                onChange={(e) => onChangePhone(e.target.value)}
                inputMode="numeric"
              />
              <input
                ref={zipRef}
                className="w-full rounded-xl border border-zinc-200 bg-white p-3 text-sm outline-none focus:border-zinc-900 dark:border-zinc-800 dark:bg-zinc-950 dark:focus:border-zinc-50"
                placeholder="우편번호* (숫자 5자리)"
                value={shipping.postalCode}
                onChange={(e) => onChangePostalCode(e.target.value)}
                inputMode="numeric"
              />
              <input
                ref={addr1Ref}
                className="w-full rounded-xl border border-zinc-200 bg-white p-3 text-sm outline-none focus:border-zinc-900 dark:border-zinc-800 dark:bg-zinc-950 dark:focus:border-zinc-50"
                placeholder="주소1* (도로명)"
                value={shipping.address1}
                onChange={(e) => onChangeShipping("address1", e.target.value)}
              />

              <input
                className="w-full rounded-xl border border-zinc-200 bg-white p-3 text-sm outline-none focus:border-zinc-900 dark:border-zinc-800 dark:bg-zinc-950 dark:focus:border-zinc-50 sm:col-span-2"
                placeholder="주소2 (상세)"
                value={shipping.address2}
                onChange={(e) => onChangeShipping("address2", e.target.value)}
              />

              <input
                className="w-full rounded-xl border border-zinc-200 bg-white p-3 text-sm outline-none focus:border-zinc-900 dark:border-zinc-800 dark:bg-zinc-950 dark:focus:border-zinc-50 sm:col-span-2"
                placeholder="배송 메모"
                value={shipping.shippingMemo}
                onChange={(e) => onChangeShipping("shippingMemo", e.target.value)}
              />
            </div>

            <div className="mt-5 flex flex-col gap-3 sm:flex-row">
              <button
                type="button"
                onClick={submitOrder}
                disabled={isSubmittingOrder}
                className={`inline-flex h-12 flex-1 items-center justify-center rounded-full px-6 text-sm font-medium transition
                  ${
                    isSubmittingOrder
                      ? "bg-zinc-400 text-white dark:bg-zinc-700"
                      : "bg-zinc-900 text-zinc-50 hover:bg-zinc-800 dark:bg-zinc-50 dark:text-zinc-900 dark:hover:bg-zinc-200"
                  }`}
              >
                {isSubmittingOrder ? "주문 제출 중..." : "주문 제출"}
              </button>

              <button
                type="button"
                onClick={() => setIsShippingModalOpen(false)}
                disabled={isSubmittingOrder}
                className="inline-flex h-12 flex-1 items-center justify-center rounded-full border border-zinc-300 bg-transparent px-6 text-sm font-medium hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-900"
              >
                취소
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}