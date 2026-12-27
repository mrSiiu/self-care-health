"use client";

import { images } from "@/assets/images";
import { Printer } from "lucide-react";
import { useState } from "react";
import { Banner, Card, Field, Notice } from "@/components/ui";
import { DEMO_TODAY, PROFILE, getMedicine } from "@/mocks";
import { useStore } from "@/store";
import { daysBetween, dmy } from "@/lib/utils";

const CHECKS = [
  "Hỏi đại sứ quán hoặc cơ quan quản lý thuốc của nước đến xem thuốc nào bị cấm hay phải xin phép trước",
  "Xin bác sĩ bản tóm tắt đơn thuốc bằng tiếng Anh, ghi tên hoạt chất",
  "Giữ thuốc trong hộp gốc còn nhãn, không trộn vào một lọ",
  "Để thuốc cần dùng hằng ngày trong hành lý xách tay",
  "Hỏi bác sĩ hoặc dược sĩ cách chuyển giờ uống sang múi giờ mới",
];

export function Travel() {
  const { cabinet } = useStore();
  const [country, setCountry] = useState("Nhật Bản");
  const [from, setFrom] = useState("2027-03-28");
  const [to, setTo] = useState("2027-04-27");
  const [spare, setSpare] = useState("7");
  const [off, setOff] = useState<string[]>([]);
  const [checked, setChecked] = useState<number[]>([]);
  const days = from && to ? daysBetween(from, to) + 1 : 0;
  const valid = days > 0;
  const rows = cabinet.map((c) => ({
    ...c,
    med: getMedicine(c.slug)!,
    need: c.perDay * (days + Math.max(0, Number(spare) || 0)),
    // Hết hạn trước khi về thì mang theo cũng không dùng được
    expired: c.expiry < (valid ? to : DEMO_TODAY),
  }));
  const picked = rows.filter((r) => !off.includes(r.id));

  return (
    <>
      <div className="no-print">
        <Banner
          title="Thuốc mang đi nước ngoài"
          desc="Chọn thuốc, nhập ngày đi. Bạn có danh sách song ngữ để in và biết còn thiếu bao nhiêu."
          image={images.travel_meds_pack}
          alt="Túi thuốc đặt cạnh hộ chiếu và vali"
        />
        <div className="grid items-start gap-6 lg:grid-cols-2">
          <Card>
            <h2 className="text-xl font-semibold">Chuyến đi</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <Field label="Nước đến">
                <input className="field" value={country} onChange={(e) => setCountry(e.target.value)} />
              </Field>
              <Field label="Số ngày dự phòng">
                <input
                  type="number"
                  min={0}
                  max={90}
                  className="field"
                  value={spare}
                  onChange={(e) => setSpare(e.target.value)}
                />
              </Field>
              <Field label="Ngày đi">
                <input
                  type="date"
                  min={DEMO_TODAY}
                  className="field"
                  value={from}
                  onChange={(e) => setFrom(e.target.value)}
                />
              </Field>
              <Field label="Ngày về">
                <input
                  type="date"
                  min={from}
                  className="field"
                  value={to}
                  onChange={(e) => setTo(e.target.value)}
                />
              </Field>
            </div>
            {valid ? (
              <p className="mt-4 font-medium">Chuyến đi {days} ngày</p>
            ) : (
              <p role="alert" className="mt-4 font-medium text-[#a12d1a]">
                Ngày về phải sau ngày đi.
              </p>
            )}
            <h2 className="mt-6 text-xl font-semibold">Chọn thuốc từ tủ</h2>
            <ul className="mt-2 divide-y divide-brand-line">
              {rows.map((r) => (
                <li key={r.id}>
                  <label className="flex cursor-pointer items-center gap-3 py-3">
                    <input
                      type="checkbox"
                      className="size-5 accent-brand-teal"
                      checked={!off.includes(r.id)}
                      onChange={(e) =>
                        setOff((o) => (e.target.checked ? o.filter((x) => x !== r.id) : [...o, r.id]))
                      }
                    />
                    <span className="flex-1 font-medium">
                      {r.med.name}
                      {r.expired && (
                        <strong className="block text-sm text-brand-coral-dark">
                          Hết hạn {dmy(r.expiry)}, {valid ? "trước ngày về" : "không nên mang"}
                        </strong>
                      )}
                    </span>
                    <span className="text-right text-brand-muted">
                      {!valid || r.need === 0 ? (
                        "Dùng khi cần"
                      ) : r.need > r.left ? (
                        <strong className="text-brand-coral-dark">
                          Thiếu {r.need - r.left} {r.med.unit}
                        </strong>
                      ) : (
                        "Đủ"
                      )}
                    </span>
                  </label>
                </li>
              ))}
            </ul>
          </Card>
          <Card>
            <h2 className="text-xl font-semibold">Việc cần làm trước khi bay</h2>
            <ul className="mt-3">
              {CHECKS.map((c, i) => (
                <li key={c}>
                  <label className="flex cursor-pointer gap-3 py-2.5">
                    <input
                      type="checkbox"
                      className="mt-1 size-5 shrink-0 accent-brand-teal"
                      checked={checked.includes(i)}
                      onChange={() =>
                        setChecked((x) => (x.includes(i) ? x.filter((y) => y !== i) : [...x, i]))
                      }
                    />
                    {c}
                  </label>
                </li>
              ))}
            </ul>
            <div className="mt-4">
              <Notice tone="peach" title="Quy định mỗi nước mỗi khác">
                Có thuốc bán bình thường ở Việt Nam nhưng bị hạn chế ở nước khác. Trang này không thay được
                việc hỏi cơ quan nước đến.
              </Notice>
            </div>
          </Card>
        </div>
      </div>

      <section className="mt-10 print:mt-0">
        <div className="no-print mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-2xl font-semibold">Bản in song ngữ</h2>
          <button
            className="btn btn-primary"
            disabled={!valid || !picked.length}
            onClick={() => window.print()}
          >
            <Printer aria-hidden className="size-5" /> In danh sách
          </button>
        </div>
        <Card className="overflow-x-auto print:border-0 print:shadow-none">
          <p className="text-xl font-bold">Danh sách thuốc cá nhân / Personal medication list</p>
          <dl className="mt-3 grid gap-x-8 gap-y-1 sm:grid-cols-2">
            {[
              ["Họ tên / Name", PROFILE.name],
              ["Ngày sinh / Date of birth", dmy(PROFILE.birth)],
              ["Nước đến / Destination", country],
              ["Thời gian / Travel dates", valid ? `${dmy(from)} đến / to ${dmy(to)}` : ""],
              ["Dị ứng thuốc / Drug allergy", PROFILE.allergies.join(", ")],
            ].map(([k, v]) => (
              <div key={k}>
                <dt className="inline text-brand-muted">{k}: </dt>
                <dd className="inline font-medium">{v}</dd>
              </div>
            ))}
          </dl>
          <table className="mt-5 w-full min-w-[600px] text-left">
            <thead>
              <tr className="border-b-2 border-brand-teal">
                <th scope="col" className="py-2 pr-4">
                  Thuốc / Medicine
                </th>
                <th scope="col" className="py-2 pr-4">
                  Mang theo / Quantity
                </th>
                <th scope="col" className="py-2">
                  Kê đơn / Prescription
                </th>
              </tr>
            </thead>
            <tbody>
              {picked.map((r) => (
                <tr key={r.id} className="border-b border-brand-line align-top">
                  <td className="py-3 pr-4">
                    <span className="font-semibold">{r.med.name}</span>
                    <br />
                    {r.med.nameEn}
                  </td>
                  <td className="py-3 pr-4">
                    {valid && r.need > 0 ? r.need : r.left} {r.med.unit}
                  </td>
                  <td className="py-3">{r.med.rx ? "Có / Yes" : "Không / No"}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-4 text-brand-muted">
            Bản tự kê khai, cần kèm đơn của bác sĩ. / Self-declared, please refer to the attached
            prescription.
          </p>
        </Card>
      </section>
    </>
  );
}
