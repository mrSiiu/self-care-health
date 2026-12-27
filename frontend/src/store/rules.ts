import { getMedicine } from "@/mocks";
import type { AppState } from "./state";

/** Số hộp thuốc kê đơn còn được mua: theo đơn đã duyệt, trừ phần đã đặt */
export function rxPacksLeft(s: AppState, slug: string) {
  const med = getMedicine(slug);
  if (!med) return 0;
  const units = s.prescriptions
    .filter((p) => p.mine && p.status === "da-duyet")
    .flatMap((p) => p.lines)
    .filter((l) => l.slug === slug)
    .reduce((n, l) => n + l.qty, 0);
  const ordered = s.orders
    .filter((o) => o.status !== "tu-choi")
    .flatMap((o) => o.items)
    .filter((i) => i.slug === slug)
    .reduce((n, i) => n + i.qty, 0);
  return Math.max(0, Math.ceil(units / med.packCount) - ordered);
}

export const maxQty = (s: AppState, slug: string) => (getMedicine(slug)?.rx ? rxPacksLeft(s, slug) : 5);
