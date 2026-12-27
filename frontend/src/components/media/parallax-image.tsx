"use client";

import type { StaticImageData } from "next/image";
import { useEffect, useRef } from "react";
import { SafeImage } from "@/components/media/safe-image";

/** Ảnh nền trôi chậm hơn trang khi cuộn. Tắt khi người dùng bật giảm chuyển động. */
export function ParallaxImage({
  src,
  position = "object-center",
}: {
  src: StaticImageData;
  position?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    const update = () => {
      frame = 0;
      const y = reduce.matches ? 0 : Math.min(window.scrollY, 900) * 0.12;
      if (ref.current) ref.current.style.transform = `translate3d(0, ${y}px, 0)`;
    };
    const onScroll = () => {
      frame ||= requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    reduce.addEventListener("change", update);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      reduce.removeEventListener("change", update);
    };
  }, []);

  return (
    <div ref={ref} aria-hidden className="absolute inset-x-0 -top-[110px] bottom-0 will-change-transform">
      <SafeImage src={src} alt="" bleed preload sizes="100vw" className="size-full" imgClassName={position} />
    </div>
  );
}
