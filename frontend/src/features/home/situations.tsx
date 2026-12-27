import { Backpack, IdCard, PackageOpen, Pill } from "@/components/ui/icons";
import Link from "next/link";
import { cx } from "@/lib/utils";
import { container } from "./container";

const SITUATIONS = [
  {
    icon: PackageOpen,
    title: "Thuốc sắp hết giữa kỳ thi",
    text: "Biết trước còn mấy ngày và cần đơn mới hay chưa.",
    href: "/sap-het",
    cta: "Xem thuốc sắp hết",
  },
  {
    icon: Backpack,
    title: "Sắp bay, chưa biết mang gì",
    text: "Lập danh sách song ngữ, tính đủ số viên cho cả chuyến.",
    href: "/mang-di-nuoc-ngoai",
    cta: "Lập danh sách mang đi",
  },
  {
    icon: Pill,
    title: "Hai loại thuốc cảm, không rõ có trùng",
    text: "Tủ thuốc báo khi hai thuốc đang dùng có chung hoạt chất.",
    href: "/tu-thuoc",
    cta: "Mở tủ thuốc",
  },
  {
    icon: IdCard,
    title: "Ở một mình, lỡ có chuyện gì",
    text: "Thẻ ghi nhóm máu, dị ứng và số gọi khẩn để người khác giúp bạn nhanh hơn.",
    href: "/the-khan-cap",
    cta: "Xem thẻ khẩn cấp",
  },
];

export function Situations() {
  return (
    <section className="border-b border-pe-border bg-pe-tint py-14 sm:py-20">
      <div className={cx(container, "grid gap-10 lg:grid-cols-[1fr_1.7fr] lg:gap-16")}>
        <div>
          <h2 className="text-2xl leading-tight font-bold text-pe-ink sm:text-4xl">
            Những lúc không có ai ở nhà nhắc
          </h2>
          <p className="mt-4 text-lg leading-7 text-pe-body">
            Bốn chuyện hay gặp nhất khi tự lo sức khỏe một mình, và chỗ để xử lý từng chuyện.
          </p>
        </div>
        <ul className="divide-y divide-pe-border rounded-card border border-pe-border bg-white px-5 shadow-card sm:px-6">
          {SITUATIONS.map(({ icon: Icon, ...s }) => (
            <li
              key={s.href}
              className="grid gap-x-5 gap-y-3 py-5 sm:grid-cols-[auto_1fr_auto] sm:items-center"
            >
              <span className="grid size-11 shrink-0 place-items-center rounded-field bg-pe-teal-soft text-pe-teal">
                <Icon aria-hidden className="size-6" strokeWidth={1.75} />
              </span>
              <div>
                <h3 className="text-lg font-semibold text-pe-ink">{s.title}</h3>
                <p className="mt-0.5 text-sm leading-6 text-pe-muted">{s.text}</p>
              </div>
              <Link href={s.href} className="link text-sm whitespace-nowrap">
                {s.cta}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
