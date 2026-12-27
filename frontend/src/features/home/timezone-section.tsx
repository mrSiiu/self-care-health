import { images } from "@/assets/images";
import Link from "next/link";
import { CurvedDivider } from "@/components/media/curved-divider";
import { SafeImage } from "@/components/media/safe-image";
import { TimezoneTool } from "@/features/reminders/timezone-tool";
import { cx } from "@/lib/utils";
import { container } from "./container";

export function TimezoneSection() {
  return (
    <section className="relative overflow-hidden bg-brand-teal pt-16 pb-28 text-white sm:pt-24 sm:pb-44">
      <SafeImage
        src={images.bg_night_city}
        alt=""
        bleed
        sizes="100vw"
        className="!absolute inset-0 bg-brand-teal"
      />
      <div
        aria-hidden
        className="absolute inset-0 bg-[linear-gradient(180deg,#0F4C4A_0%,rgba(15,76,74,0.72)_35%,rgba(15,76,74,0.5)_100%)]"
      />
      <div className={cx(container, "grid items-center gap-10 lg:grid-cols-2 lg:gap-16")}>
        <div>
          <h2 className="text-3xl leading-tight font-bold sm:text-[2.5rem]">
            Uống thuốc đúng giờ dù ở múi giờ nào
          </h2>
          <p className="mt-4 max-w-lg text-lg leading-8 text-white/95">
            Lịch nhắc theo giờ nơi bạn đang sống. Người thân ở Việt Nam thấy đúng giờ bên nhà, khỏi phải nhẩm.
          </p>
          <p className="mt-4 max-w-lg text-white/95">
            Trước khi bay sang múi giờ khác, hãy hỏi bác sĩ hoặc dược sĩ cách chuyển giờ uống. Trang này chỉ
            đổi đồng hồ, không đổi lịch thuốc thay bạn.
          </p>
          <Link href="/lich-nhac" className="btn mt-8 bg-white text-brand-teal hover:bg-brand-peach">
            Đặt lịch nhắc
          </Link>
        </div>
        <TimezoneTool />
      </div>
      <CurvedDivider flip className="text-white" />
    </section>
  );
}
