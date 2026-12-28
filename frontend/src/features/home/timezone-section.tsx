import { images } from "@/assets/images";
import Link from "next/link";
import { SafeImage } from "@/components/media/safe-image";
import { TimezoneTool } from "@/features/reminders/timezone-tool";
import { cx } from "@/lib/utils";
import { container } from "./container";

export function TimezoneSection() {
  return (
    <section className="relative overflow-hidden bg-pe-teal-deep py-16 text-white sm:py-24">
      <SafeImage
        src={images.bg_night_city}
        alt=""
        bleed
        sizes="100vw"
        className="!absolute inset-0 bg-pe-teal-deep"
      />
      <div
        aria-hidden
        className="absolute inset-0 bg-[linear-gradient(180deg,#0F172A_0%,rgba(15,23,42,0.82)_45%,rgba(15,23,42,0.72)_100%)]"
      />
      <div className={cx(container, "grid items-center gap-10 lg:grid-cols-2 lg:gap-16")}>
        <div>
          <h2 className="text-2xl leading-tight font-bold text-white sm:text-4xl">
            Uống thuốc đúng giờ dù ở múi giờ nào
          </h2>
          <p className="mt-4 max-w-lg text-lg leading-7 text-white/95">
            Lịch nhắc theo giờ nơi bạn đang sống. Người thân ở Việt Nam thấy đúng giờ bên nhà, khỏi phải nhẩm.
          </p>
          <p className="mt-4 max-w-lg text-white/90">
            Trước khi bay sang múi giờ khác, hãy hỏi bác sĩ hoặc dược sĩ cách chuyển giờ uống. Trang này chỉ
            đổi đồng hồ, không đổi lịch thuốc thay bạn.
          </p>
          <Link href="/reminders" className="btn mt-8 bg-white text-pe-teal hover:bg-pe-teal-soft">
            Đặt lịch nhắc
          </Link>
        </div>
        <TimezoneTool />
      </div>
    </section>
  );
}
