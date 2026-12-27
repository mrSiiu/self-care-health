"use client";

import { Phone, Printer } from "@/components/ui/icons";
import { UserAvatar } from "@/features/profile/user-avatar";
import { Notice, PageHeader } from "@/components/ui";
import { PROFILE, getMedicine } from "@/mocks";
import { useStore } from "@/store";
import { dmy } from "@/lib/utils";

export function EmergencyCard() {
  const { cabinet } = useStore();
  // Cùng một thuốc có thể nằm ở nhiều hộp trong tủ
  const using = [
    ...new Set(cabinet.filter((c) => c.status === "dang-dung").map((c) => getMedicine(c.slug)!.name)),
  ];
  return (
    <div className="mx-auto max-w-4xl">
      <div className="no-print">
        <PageHeader
          title="Thẻ sức khỏe khẩn cấp"
          desc="In ra để trong ví hoặc dán ở cửa phòng. Người giúp bạn sẽ biết ngay cần nói gì với cấp cứu."
        >
          <button className="btn btn-primary" onClick={() => window.print()}>
            <Printer aria-hidden className="size-5" /> In thẻ
          </button>
        </PageHeader>
      </div>
      <article className="overflow-hidden rounded-card border-2 border-pe-teal bg-white shadow-card">
        <div className="flex flex-wrap items-center gap-5 bg-pe-teal p-6 text-white print:text-black">
          <UserAvatar alt="Ảnh đại diện" className="size-24 border-4 border-white" />
          <div className="min-w-0 flex-1 basis-60">
            <h2 className="text-2xl font-bold">{PROFILE.name}</h2>
            <p>
              Sinh ngày {dmy(PROFILE.birth)}. {PROFILE.school}.
            </p>
          </div>
          <div className="text-center">
            <p>Nhóm máu</p>
            <p className="text-5xl leading-none font-bold">{PROFILE.blood}</p>
          </div>
        </div>
        <div className="border-b-2 border-pe-coral bg-pe-danger-soft px-6 py-5">
          <h3 className="font-semibold">Dị ứng thuốc</h3>
          <p className="text-3xl leading-tight font-bold text-pe-danger">{PROFILE.allergies.join(", ")}</p>
        </div>
        <div className="grid gap-8 p-6 md:grid-cols-2">
          <div className="space-y-5">
            <div>
              <h3 className="font-semibold">Bệnh nền</h3>
              <p>{PROFILE.conditions.join(", ")}</p>
            </div>
            <div>
              <h3 className="font-semibold">Thuốc đang dùng</h3>
              <ul className="list-disc pl-5">
                {using.map((n) => (
                  <li key={n}>{n}</li>
                ))}
              </ul>
            </div>
            <div>
              <h3 className="font-semibold">Chỗ ở</h3>
              <p>{PROFILE.address}</p>
            </div>
          </div>
          <div>
            <h3 className="font-semibold">Gọi theo thứ tự</h3>
            <ul className="mt-2 grid gap-3">
              {[{ name: "Cấp cứu", relation: "Toàn quốc", phone: "115" }, ...PROFILE.contacts].map((c, i) => (
                <li key={c.phone}>
                  <a
                    href={`tel:${c.phone.replace(/\s/g, "")}`}
                    className={`flex min-h-16 items-center gap-4 rounded-field px-4 py-2 ${i === 0 ? "bg-pe-danger text-white" : "bg-pe-teal-soft"}`}
                  >
                    <Phone aria-hidden className="size-6" strokeWidth={1.75} />
                    <span className="flex-1">
                      <strong className="block">{c.name}</strong>
                      {c.relation}
                    </span>
                    <strong className="text-lg tabular-nums">{c.phone}</strong>
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </article>
      <div className="no-print mt-6">
        <Notice>
          Ở nước ngoài, số cấp cứu không phải 115. Hãy ghi thêm số cấp cứu của nước bạn đang sống lên thẻ đã
          in.
        </Notice>
      </div>
    </div>
  );
}
