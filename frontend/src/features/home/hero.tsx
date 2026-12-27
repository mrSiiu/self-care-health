import { images } from "@/assets/images";
import { Camera } from "lucide-react";
import Link from "next/link";
import { CurvedDivider } from "@/components/media/curved-divider";
import { ParallaxImage } from "@/components/media/parallax-image";
import { cx } from "@/lib/utils";
import { container } from "./container";

export function Hero() {
  return (
    <section className="relative flex min-h-[85vh] items-center overflow-hidden bg-brand-teal text-white">
      <ParallaxImage src={images.hero_room} position="object-[70%_50%]" />
      <div
        aria-hidden
        className="absolute inset-0 bg-[linear-gradient(90deg,rgba(15,76,74,0.96),rgba(15,76,74,0.40))]"
      />
      <div aria-hidden className="absolute inset-0 bg-brand-teal/60 md:hidden" />
      <div className={cx(container, "w-full pt-16 pb-28 sm:pb-36")}>
        <div className="max-w-xl">
          <h1 className="text-[2.5rem] leading-[1.15] font-bold sm:text-6xl sm:leading-[1.12]">
            Ốm ở xa nhà, vẫn có người xem đơn giúp bạn
          </h1>
          <p className="mt-6 text-lg leading-8 text-white/95">
            Gửi ảnh đơn thuốc để dược sĩ duyệt, nhận thuốc gần chỗ ở và được nhắc uống đúng giờ. Dành cho sinh
            viên, du học sinh và người đi làm xa nhà.
          </p>
          <div className="mt-9 flex flex-wrap gap-3">
            <Link href="/gui-don" className="btn btn-primary min-h-13 px-6 text-lg">
              <Camera aria-hidden className="size-5" /> Gửi đơn thuốc
            </Link>
            <Link
              href="/tu-thuoc"
              className="btn min-h-13 border border-white/70 px-6 text-lg text-white hover:bg-white/15"
            >
              Mở tủ thuốc
            </Link>
          </div>
        </div>
      </div>
      <CurvedDivider className="text-white" />
    </section>
  );
}
