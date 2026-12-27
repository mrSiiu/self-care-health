import { Backpack, IdCard, PackageOpen, Pill } from "lucide-react";
import Link from "next/link";
import { CurvedDivider, HerbPattern } from "@/components/media/curved-divider";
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
    <section className="relative bg-brand-peach pt-14 pb-28 sm:pt-20 sm:pb-40">
      <HerbPattern />
      <div className={cx(container, "grid gap-10 lg:grid-cols-[1fr_1.7fr] lg:gap-16")}>
        <div>
          <h2 className="text-3xl leading-tight font-bold sm:text-[2.5rem]">
            Những lúc không có ai ở nhà nhắc
          </h2>
          <p className="mt-4 text-lg leading-8">
            Bốn chuyện hay gặp nhất khi tự lo sức khỏe một mình, và chỗ để xử lý từng chuyện.
          </p>
        </div>
        <ul className="divide-y divide-brand-ink/15 border-y border-brand-ink/15">
          {SITUATIONS.map(({ icon: Icon, ...s }) => (
            <li
              key={s.href}
              className="grid gap-x-5 gap-y-3 py-6 sm:grid-cols-[auto_1fr_auto] sm:items-center"
            >
              <Icon aria-hidden className="size-8 text-brand-teal" strokeWidth={1.5} />
              <div>
                <h3 className="text-xl font-semibold">{s.title}</h3>
                <p className="mt-1">{s.text}</p>
              </div>
              <Link href={s.href} className="link">
                {s.cta}
              </Link>
            </li>
          ))}
        </ul>
      </div>
      <CurvedDivider className="text-brand-teal" />
    </section>
  );
}
