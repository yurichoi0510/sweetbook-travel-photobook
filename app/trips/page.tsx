// app/trips/page.tsx
import Link from "next/link";

async function getTrips() {
  // 서버 컴포넌트에서는 상대경로 fetch가 환경에 따라 꼬일 수 있어서
  // 개발 단계에서는 아래처럼 절대경로가 제일 안정적이야.
  const res = await fetch("http://localhost:3000/api/trips", { cache: "no-store" });
  if (!res.ok) throw new Error("Failed to fetch trips");
  return res.json();
}

export default async function TripsPage() {
  const trips = await getTrips();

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
      </main>
    </div>
  );
}