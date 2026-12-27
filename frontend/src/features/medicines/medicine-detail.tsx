import { images } from "@/assets/images";
import Link from "next/link";
import { ChevronLeft, Clock, MapPin, Phone } from "lucide-react";
import { BuyButton } from "@/features/medicines/buy-button";
import { SafeImage } from "@/components/media/safe-image";
import { Card, Notice, RxBadge } from "@/components/ui";
import { PHARMACIES } from "@/mocks";
import type { Medicine } from "@/types";
import { money } from "@/lib/utils";

export function MedicineDetail({ med }: { med: Medicine }) {
  const shops = PHARMACIES.filter((p) => p.stock.includes(med.slug));
  const facts = [
    ["Hoạt chất", med.ingredients.join(", ")],
    ["Dạng thuốc", med.form],
    ["Quy cách", med.pack],
    ["Nhà sản xuất", med.maker],
    ["Số đăng ký", med.regNo],
  ];
  return (
    <>
      <Link href="/tra-cuu" className="link mb-6 inline-flex items-center gap-1">
        <ChevronLeft aria-hidden className="size-5" /> Tra cứu thuốc
      </Link>
      <div className="grid gap-8 lg:grid-cols-[1fr_1.2fr]">
        <SafeImage
          src={images.product_placeholder}
          alt={`Hình minh họa hộp thuốc, không phải bao bì thật của ${med.name}`}
          preload
          className="aspect-[4/3] shadow-soft"
        />
        <div>
          <RxBadge rx={med.rx} />
          <h1 className="mt-3 text-3xl leading-tight font-bold sm:text-4xl">{med.name}</h1>
          <p className="mt-2 text-brand-muted">{med.uses}</p>
          <p className="mt-5 text-3xl font-bold">{money(med.price)}</p>
          <div className="mt-5 flex flex-wrap gap-3">
            <BuyButton med={med} />
            <Link href="/tu-van" className="btn btn-outline">
              Hỏi dược sĩ
            </Link>
          </div>
          <p className="mt-4 text-brand-muted">
            {med.rx
              ? "Chỉ bán khi có đơn bác sĩ đã được duyệt, nhận và trả tiền tại nhà thuốc."
              : "Cần dược sĩ duyệt trước. Sau khi duyệt có thể giao tận nơi."}
          </p>
          <dl className="mt-6 divide-y divide-brand-line border-y border-brand-line">
            {facts.map(([k, v]) => (
              <div key={k} className="grid grid-cols-[130px_1fr] gap-4 py-3">
                <dt className="text-brand-muted">{k}</dt>
                <dd className="font-medium">{v}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
      <div className="mt-10 grid items-start gap-6 lg:grid-cols-2">
        <Card>
          <h2 className="text-xl font-semibold">Lưu ý khi dùng</h2>
          <ul className="mt-3 list-disc space-y-2 pl-5">
            {med.cautions.map((c) => (
              <li key={c}>{c}</li>
            ))}
          </ul>
          <h2 className="mt-6 text-xl font-semibold">Bảo quản</h2>
          <p className="mt-2">{med.storage}</p>
          <div className="mt-5">
            <Notice>
              Trang này không ghi liều dùng. Dùng theo đơn của bác sĩ, tờ hướng dẫn trong hộp hoặc lời dặn của
              dược sĩ.
            </Notice>
          </div>
        </Card>
        <section>
          <h2 className="mb-4 text-xl font-semibold">Nhà thuốc còn hàng</h2>
          <ul className="grid gap-4">
            {shops.map((p) => (
              <li
                key={p.id}
                className="flex gap-4 rounded-card border border-brand-line/70 bg-white p-4 shadow-soft"
              >
                <SafeImage src={images.pharmacy_storefront} alt="" className="size-24" sizes="96px" />
                <div>
                  <h3 className="font-semibold">{p.name}</h3>
                  <p className="flex gap-2 text-brand-muted">
                    <MapPin aria-hidden className="mt-1 size-4 shrink-0" />
                    {p.address}, cách {p.distanceKm.toLocaleString("vi-VN")} km
                  </p>
                  <p className="flex gap-2 text-brand-muted">
                    <Clock aria-hidden className="mt-1 size-4 shrink-0" />
                    {p.hours}
                  </p>
                  <p className="flex gap-2 text-brand-muted">
                    <Phone aria-hidden className="mt-1 size-4 shrink-0" />
                    {p.phone}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </>
  );
}
