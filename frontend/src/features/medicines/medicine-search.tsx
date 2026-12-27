"use client";

import { Search } from "lucide-react";
import { useState } from "react";
import { MedicineCard } from "@/features/medicines/medicine-card";
import { Empty, PageHeader } from "@/components/ui";
import { useStore } from "@/store";
import { cx, searchMedicines } from "@/lib/utils";

export function MedicineSearch() {
  const { visibleMedicines } = useStore();
  const [q, setQ] = useState("");
  const [kind, setKind] = useState<"all" | "otc" | "rx">("all");
  const list = searchMedicines(q, visibleMedicines).filter((m) => kind === "all" || m.rx === (kind === "rx"));

  return (
    <>
      <PageHeader
        title="Tra cứu thuốc"
        desc="Tìm theo tên, hoạt chất, nhóm thuốc hoặc số đăng ký. Gõ không dấu cũng được."
      />
      <div className="mb-8 flex flex-wrap gap-3">
        <label className="relative min-w-0 flex-1 basis-72">
          <span className="sr-only">Tìm thuốc</span>
          <Search aria-hidden className="absolute top-1/2 left-4 size-5 -translate-y-1/2 text-brand-muted" />
          <input
            type="search"
            className="field min-h-13 !pl-12 text-lg"
            placeholder="Ví dụ: di ung, paracetamol"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </label>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Lọc loại thuốc">
          {(
            [
              ["all", "Tất cả"],
              ["otc", "Không kê đơn"],
              ["rx", "Thuốc kê đơn"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              aria-pressed={kind === id}
              onClick={() => setKind(id)}
              className={cx("btn px-4", kind === id ? "btn-teal" : "btn-outline")}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
      <p aria-live="polite" className="mb-4 text-brand-muted">
        Có {list.length} thuốc
      </p>
      {list.length ? (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((m) => (
            <MedicineCard key={m.slug} med={m} />
          ))}
        </div>
      ) : (
        <Empty title={`Không thấy thuốc nào khớp "${q}"`}>
          <p>Thử gõ tên hoạt chất in trên vỏ hộp, hoặc hỏi dược sĩ.</p>
        </Empty>
      )}
    </>
  );
}
