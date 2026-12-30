"use client";

import { ImageOff } from "@/components/ui/icons";
import Image, { type StaticImageData } from "next/image";
import { useState } from "react";
import { cx } from "@/lib/utils";

interface Props {
  /** Ảnh giao diện từ `@/assets/images`, hoặc blob URL của ảnh người dùng. `null` là không có ảnh. */
  src: StaticImageData | string | null;
  alt: string;
  className?: string;
  imgClassName?: string;
  /** Bề rộng ảnh hiển thị, để trình duyệt tải đúng cỡ */
  sizes?: string;
  /** Ảnh thấy ngay khi mở trang: tải trước, không lazy */
  preload?: boolean;
  /** Khung tròn cho ảnh đại diện */
  round?: boolean;
  /** Bỏ bo góc khi làm ảnh nền tràn viền */
  bleed?: boolean;
}

/** Ảnh có dự phòng: khi không tải được, khung giữ nguyên kích thước và hiện biểu tượng thay thế. */
export function SafeImage({
  src,
  alt,
  className,
  imgClassName,
  sizes = "(max-width: 768px) 100vw, 50vw",
  preload,
  round,
  bleed,
}: Props) {
  const [failedSrc, setFailedSrc] = useState<Props["src"]>(null);
  const isUpload = typeof src === "string";

  return (
    <div
      className={cx(
        "relative shrink-0 overflow-hidden bg-pe-teal-soft",
        round ? "rounded-full" : !bleed && "rounded-card",
        className,
      )}
    >
      {!src || failedSrc === src ? (
        <div
          role={alt ? "img" : undefined}
          aria-label={alt || undefined}
          className="absolute inset-0 grid place-items-center text-pe-teal/60"
        >
          <ImageOff aria-hidden className="size-1/3 max-h-10 max-w-10" strokeWidth={1.5} />
        </div>
      ) : (
        <Image
          src={src}
          alt={alt}
          fill
          sizes={sizes}
          preload={preload}
          // Ảnh người dùng không đi qua máy chủ tối ưu ảnh
          unoptimized={isUpload}
          placeholder={isUpload ? "empty" : "blur"}
          onError={() => setFailedSrc(src)}
          className={cx("object-cover", imgClassName)}
        />
      )}
    </div>
  );
}
