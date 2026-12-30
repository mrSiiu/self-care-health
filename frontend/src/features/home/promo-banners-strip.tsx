import type { StaticImageData } from "next/image";
import Link from "next/link";
import { images } from "@/assets/images";
import { SafeImage } from "@/components/media/safe-image";
import { ArrowRight, Sparkles } from "@/components/ui/icons";

interface PromoBannerItem {
  id: string;
  image: StaticImageData;
  imageAlt: string;
  tag: string;
  title: string;
  subtitle: string;
  cta: string;
  href: string;
}

const PROMO_BANNERS: PromoBannerItem[] = [
  {
    id: "family-care",
    image: images.landing_campaign_care,
    imageAlt: "Minh họa gói chăm sóc tủ thuốc gia đình không kê đơn",
    tag: "Ưu đãi tủ thuốc",
    title: "Gói chăm sóc tủ thuốc gia đình",
    subtitle: "Miễn phí giao đơn từ 300.000đ · Soát trùng hoạt chất",
    cta: "Xem sản phẩm",
    href: "/medicines?type=otc",
  },
  {
    id: "fast-pickup",
    image: images.landing_campaign_delivery,
    imageAlt: "Minh họa đặt giữ quầy nhanh và giao thuốc không kê đơn tận nơi",
    tag: "Giao nhanh 2h",
    title: "Đặt giữ quầy nhanh · Giao tận nơi",
    subtitle: "Giữ tồn theo lô tại chi nhánh gần bạn, đối chiếu DAV",
    cta: "Tra cứu thuốc",
    href: "/medicines",
  },
  {
    id: "member-health",
    image: images.landing_campaign_member,
    imageAlt: "Minh họa đặc quyền sổ sức khỏe và lịch nhắc uống thuốc",
    tag: "Tiện ích miễn phí",
    title: "Đặc quyền Sổ sức khỏe & Lịch nhắc",
    subtitle: "Quản lý đơn thuốc, tủ thuốc và thẻ khẩn cấp miễn phí",
    cta: "Mở sổ cá nhân",
    href: "/account",
  },
];

export function PromoBannersStrip() {
  return (
    <section aria-label="Chương trình nổi bật" className="bg-transparent pb-6 sm:pb-8">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="grid gap-4 md:grid-cols-3">
          {PROMO_BANNERS.map((banner) => (
            <Link
              key={banner.id}
              href={banner.href}
              className="group relative flex min-h-[190px] overflow-hidden rounded-card bg-pe-teal-deep shadow-card transition-all duration-200 hover:-translate-y-0.5 hover:shadow-elevated focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-pe-teal sm:min-h-[200px]"
            >
              <SafeImage
                src={banner.image}
                alt={banner.imageAlt}
                bleed
                className="absolute! inset-0 bg-pe-teal-deep"
                imgClassName="object-cover object-right transition-transform duration-300 group-hover:scale-[1.03]"
                sizes="(max-width: 768px) 100vw, 33vw"
              />
              <div
                aria-hidden
                className="pointer-events-none absolute inset-0 bg-gradient-to-r from-pe-teal-deep/90 via-pe-teal-deep/55 to-transparent"
              />

              <div className="relative z-10 flex w-full max-w-[78%] flex-col justify-between p-5 text-white">
                <div>
                  <span className="inline-flex w-fit items-center gap-1 rounded-full bg-white/15 px-2.5 py-0.5 text-xs leading-4 font-semibold text-white/95">
                    <Sparkles aria-hidden className="size-3" />
                    {banner.tag}
                  </span>
                  <h2 className="mt-2.5 text-base leading-snug font-bold text-white sm:text-[17px]">
                    {banner.title}
                  </h2>
                  <p className="mt-1.5 text-xs leading-5 text-white/85">
                    {banner.subtitle}
                  </p>
                </div>

                <span className="mt-4 inline-flex w-fit items-center gap-1.5 rounded-full bg-white px-3.5 py-1.5 text-xs font-bold text-pe-teal-dark transition-colors group-hover:bg-pe-teal-soft">
                  {banner.cta}
                  <ArrowRight
                    aria-hidden
                    className="size-3.5 transition-transform duration-200 group-hover:translate-x-0.5"
                  />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
