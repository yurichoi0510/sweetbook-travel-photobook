import { Trip } from "./types";

export const trips: Trip[] = [
  {
    id: "trip-1",
    title: "부산 2박 3일",
    startDate: "2026-03-01",
    endDate: "2026-03-03",
    locations: [
      {
        id: "loc-1",
        name: "광안리",
        photos: [
          { id: "p1", url: "https://picsum.photos/seed/gwangan1/900/700", takenAt: "2026-03-01T10:00:00Z" },
          { id: "p2", url: "https://picsum.photos/seed/gwangan2/900/700", takenAt: "2026-03-01T12:00:00Z" },
        ],
        selectedPhotoId: "p1",
        memo: "바닷바람이 시원했음",
      },
      {
        id: "loc-2",
        name: "해운대",
        photos: [
          { id: "p3", url: "https://picsum.photos/seed/haeundae1/900/700", takenAt: "2026-03-02T09:00:00Z" },
          { id: "p4", url: "https://picsum.photos/seed/haeundae2/900/700", takenAt: "2026-03-02T14:00:00Z" },
        ],
        selectedPhotoId: "p3",
        memo: "모래가 생각보다 부드러움",
      },
    ],
  },
];