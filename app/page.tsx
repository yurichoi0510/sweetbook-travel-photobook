// app/trips/page.tsx
"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

export default function TripsPage() {
  const [trips, setTrips] = useState<any[]>([]);
  const [error, setError] = useState<string>("");

  useEffect(() => {
    fetch("/api/trips")
      .then(async (res) => {
        if (!res.ok) {
          const text = await res.text();
          throw new Error(text || "Failed to fetch /api/trips");
        }
        return res.json();
      })
      .then(setTrips)
      .catch((e) => setError(e.message));
  }, []);

  return (
    <div className="min-h-screen bg-zinc-50 text-zinc-900 dark:bg-black dark:text-zinc-50">
      <main className="mx-auto flex max-w-3xl flex-col gap-6 px-6 py-16">
        <div className="flex items-end justify-between">
          <div>
            <h2 className="text-2xl font-semibold tracking-tight">내 여행 목록</h2>
            <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
              여행을 선택해서 장소별 대표사진을 고르고 포토북을 만들어요.
            </p>
          </div>

          <Link
            href="/"
            className="text-sm text-zinc-600 underline underline-offset-4 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-50"
          >
            홈으로
          </Link>
        </div>

        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900 dark:bg-red-950 dark:text-red-200">
            API 에러: {error}
            <div className="mt-2 opacity-80">
              체크: <code>app/api/trips/route.ts</code> 경로가 맞는지, 서버 로그에 에러가 없는지 확인해줘.
            </div>
          </div>
        )}

        <ul className="grid gap-4">
          {trips.map((t: any) => (
            <li
              key={t.id}
              className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm transition hover:shadow-md dark:border-zinc-800 dark:bg-zinc-950"
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="text-lg font-medium">{t.title}</div>
                  <div className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
                    {t.startDate} ~ {t.endDate}
                  </div>
                </div>

                <Link
                  href={`/trips/${t.id}`}
                  className="inline-flex h-10 items-center justify-center rounded-full bg-zinc-900 px-4 text-sm font-medium text-zinc-50 hover:bg-zinc-800 dark:bg-zinc-50 dark:text-zinc-900 dark:hover:bg-zinc-200"
                >
                  선택 →
                </Link>
              </div>
            </li>
          ))}
        </ul>

        {!error && trips.length === 0 && (
          <div className="text-sm text-zinc-600 dark:text-zinc-400">불러오는 중...</div>
        )}
      </main>
    </div>
  );
}