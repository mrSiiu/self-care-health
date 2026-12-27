import { images } from "@/assets/images";
import { SafeImage } from "@/components/media/safe-image";

/** Ảnh đại diện cắt từ ảnh hero_room. Thay ảnh khác thì chỉnh lại vị trí khuôn mặt ở đây. */
export function UserAvatar({ className, alt = "" }: { className: string; alt?: string }) {
  return (
    <SafeImage
      src={images.hero_room}
      alt={alt}
      round
      className={className}
      sizes="320px"
      imgClassName="object-[87.5%_50%] origin-[50%_42%] scale-[2.6]"
    />
  );
}
