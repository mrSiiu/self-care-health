"use client";

import { useState } from "react";
import { ResourceStatus } from "@/components/layout/resource-status";
import { Card, Field, PageHeader } from "@/components/ui";
import { useCabinet } from "@/features/cabinet/cabinet";
import { useStore } from "@/store";

export function Travel() {
  const cabinet = useCabinet();
  const { profile } = useStore();
  const [destination, setDestination] = useState("");
  const [returnDate, setReturnDate] = useState("");
  const [selected, setSelected] = useState<Record<string, string>>({});
  const rows = cabinet.data?.items.filter((item) => Number(selected[item.id]) > 0) ?? [];
  return (
    <div className="space-y-4">
      <div className="no-print">
        <PageHeader title="Thuốc mang đi nước ngoài">
          <button
            className="btn btn-primary"
            disabled={!rows.length || !profile.data || cabinet.loading}
            onClick={() => window.print()}
          >
            In danh sách
          </button>
        </PageHeader>
        <Card className="grid gap-3 sm:grid-cols-2">
          <Field label="Điểm đến">
            <input className="field" value={destination} onChange={(e) => setDestination(e.target.value)} />
          </Field>
          <Field label="Ngày về">
            <input
              type="date"
              className="field"
              value={returnDate}
              onChange={(e) => setReturnDate(e.target.value)}
            />
          </Field>
        </Card>
        <ResourceStatus {...cabinet} />
        <ResourceStatus {...profile} />
        {cabinet.data?.items.length === 0 && <p>Chưa có thuốc trong tủ.</p>}
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {cabinet.data?.items.map((item) => (
            <Card key={item.id}>
              <Field label={`${item.name} · Còn ${item.remaining}`}>
                <input
                  type="number"
                  className="field"
                  min="0"
                  step=".01"
                  max={item.remaining}
                  value={selected[item.id] ?? ""}
                  onChange={(e) =>
                    setSelected({
                      ...selected,
                      [item.id]:
                        e.target.value === ""
                          ? ""
                          : String(Math.min(item.remaining, Math.max(0, Number(e.target.value)))),
                    })
                  }
                />
              </Field>
              {item.expiresOn && returnDate && item.expiresOn < returnDate && (
                <p className="text-pe-danger">Hạn dùng trước ngày về.</p>
              )}
            </Card>
          ))}
        </div>
      </div>
      {rows.length > 0 && (
        <Card>
          <h2 className="font-bold">Danh sách thuốc mang đi / Travel medication list</h2>
          <p>Họ tên / Name: {profile.data?.name}</p>
          {destination && <p>Điểm đến / Destination: {destination}</p>}
          <ul className="mt-3 space-y-2">
            {rows.map((item) => (
              <li key={item.id}>
                {item.name} · Số lượng / Quantity: {selected[item.id]}
                {item.expiresOn && ` · Hạn dùng / Expiry: ${item.expiresOn}`}
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}
