"use client";

import { images } from "@/assets/images";
import { useState } from "react";
import { SafeImage } from "@/components/media/safe-image";
import { Card, PageHeader, RxBadge, Toggle } from "@/components/ui";
import { MEDICINES } from "@/mocks";
import { useStore } from "@/store";
import { money, searchMedicines } from "@/lib/utils";

export function AdminCatalog() {
  const { hiddenMedicines, patch, notify } = useStore();
  const [q, setQ] = useState("");
  const list = searchMedicines(q, MEDICINES);
  return (
    <>
      <PageHeader
        title="Danh mục thuốc"
        desc={`${MEDICINES.length} thuốc, ${hiddenMedicines.length} đang ẩn khỏi trang tra cứu.`}
      >
        <label>
          <span className="sr-only">Tìm trong danh mục</span>
          <input
            type="search"
            className="field sm:w-72"
            placeholder="Tên, hoạt chất, số đăng ký"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </label>
      </PageHeader>
      <Card className="overflow-x-auto !p-0">
        <table className="w-full min-w-[860px] text-left">
          <thead className="bg-brand-mist">
            <tr>
              {["Thuốc", "Số đăng ký", "Loại", "Giá", "Hiển thị"].map((h) => (
                <th key={h} scope="col" className="px-5 py-3 font-semibold">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {list.map((m) => {
              const visible = !hiddenMedicines.includes(m.slug);
              return (
                <tr key={m.slug} className="border-t border-brand-line">
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-4">
                      <SafeImage src={images.product_placeholder} alt="" className="size-14" sizes="56px" />
                      <div>
                        <p className="font-semibold">{m.name}</p>
                        <p className="text-brand-muted">{m.ingredients.join(", ")}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-3 whitespace-nowrap tabular-nums">{m.regNo}</td>
                  <td className="px-5 py-3 whitespace-nowrap">
                    <RxBadge rx={m.rx} />
                  </td>
                  <td className="px-5 py-3 whitespace-nowrap tabular-nums">{money(m.price)}</td>
                  <td className="px-5 py-3">
                    <Toggle
                      checked={visible}
                      label={`Hiển thị ${m.name}`}
                      onChange={(v) => {
                        patch((s) => ({
                          hiddenMedicines: v
                            ? s.hiddenMedicines.filter((x) => x !== m.slug)
                            : [...s.hiddenMedicines, m.slug],
                        }));
                        notify(v ? `Đã hiện ${m.name}` : `Đã ẩn ${m.name}`);
                      }}
                    />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {!list.length && (
          <p className="p-8 text-center text-brand-muted">Không thấy thuốc nào khớp &quot;{q}&quot;.</p>
        )}
      </Card>
    </>
  );
}
