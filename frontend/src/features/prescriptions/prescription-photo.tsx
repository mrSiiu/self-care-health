"use client";

import { useEffect, useState } from "react";
import { images } from "@/assets/images";
import { SafeImage } from "@/components/media/safe-image";
import { loadPrescriptionImage } from "@/lib/prescription-images";
import { cx } from "@/lib/utils";

interface Props {
  /** Mã ảnh người dùng đã tải lên; bỏ trống thì hiện đơn mẫu */
  imageId?: string;
  alt: string;
  className?: string;
  sizes?: string;
  /** Hiện trọn tờ đơn thay vì cắt cho vừa khung */
  whole?: boolean;
}

function UploadedPhoto({ imageId, ...props }: Props & { imageId: string }) {
  const [url, setUrl] = useState<string | null>(null);

  useEffect(() => {
    let objectUrl: string | null = null;
    let active = true;
    loadPrescriptionImage(imageId)
      .then((blob) => {
        if (!active || !blob) return;
        objectUrl = URL.createObjectURL(blob);
        setUrl(objectUrl);
      })
      .catch(() => {});
    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [imageId]);

  return (
    <SafeImage
      src={url}
      alt={props.alt}
      className={props.className}
      imgClassName={cx(props.whole && "!object-contain")}
    />
  );
}

export function PrescriptionPhoto(props: Props) {
  // key: đổi đơn thì bỏ ảnh cũ ngay, tránh hiện nhầm đơn của người khác
  if (props.imageId) return <UploadedPhoto key={props.imageId} {...props} imageId={props.imageId} />;
  return (
    <SafeImage src={images.step_upload} alt={props.alt} className={props.className} sizes={props.sizes} />
  );
}
