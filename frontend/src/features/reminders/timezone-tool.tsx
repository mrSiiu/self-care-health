"use client";

import { useState } from "react";
import { CITIES } from "@/mocks";
import { useNow } from "@/lib/use-now";
import { convertTime, dayShiftLabel } from "@/lib/utils";

const VN = "Asia/Ho_Chi_Minh";

/** Đổi giờ uống ở nơi đang sống sang giờ Việt Nam để người thân dễ theo dõi */
export function TimezoneTool() {
  const [tz, setTz] = useState("Asia/Tokyo");
  const [time, setTime] = useState("21:00");
  const now = useNow();

  const vn = now && time ? convertTime(time, tz, VN, now) : null;
  const clock = (zone: string) =>
    now ? now.toLocaleTimeString("vi-VN", { timeZone: zone, hour: "2-digit", minute: "2-digit" }) : "--:--";
  const city = CITIES.find((c) => c.tz === tz)!.label;

  return (
    <div className="rounded-card bg-white p-6 text-brand-ink shadow-soft sm:p-8">
      <div className="grid gap-4 sm:grid-cols-2">
        <label>
          <span className="mb-1.5 block font-medium">Bạn đang ở</span>
          <select className="field" value={tz} onChange={(e) => setTz(e.target.value)}>
            {CITIES.filter((c) => c.tz !== VN).map((c) => (
              <option key={c.tz} value={c.tz}>
                {c.label}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span className="mb-1.5 block font-medium">Giờ uống thuốc</span>
          <input type="time" className="field" value={time} onChange={(e) => setTime(e.target.value)} />
        </label>
      </div>
      <dl className="mt-6 grid grid-cols-2 divide-x divide-brand-line">
        <div className="pr-4">
          <dt className="text-brand-muted">Điện thoại bạn nhắc lúc</dt>
          <dd className="mt-1 text-4xl font-bold text-brand-teal tabular-nums sm:text-5xl">
            {time || "--:--"}
          </dd>
          <dd className="mt-2 text-brand-muted">
            {city} bây giờ là {clock(tz)}
          </dd>
        </div>
        <div className="pl-4 sm:pl-6">
          <dt className="text-brand-muted">Ở nhà khi đó là</dt>
          <dd className="mt-1 text-4xl font-bold text-brand-coral-dark tabular-nums sm:text-5xl">
            {vn?.time ?? "--:--"}
          </dd>
          <dd className="mt-2 text-brand-muted">
            {vn ? `Giờ Việt Nam, ${dayShiftLabel(vn.dayShift)}` : "Giờ Việt Nam"}
          </dd>
        </div>
      </dl>
    </div>
  );
}
