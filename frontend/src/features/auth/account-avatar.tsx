import { images } from "@/assets/images";
import { SafeImage } from "@/components/media/safe-image";
import type { Account } from "@/types";

export function AccountAvatar({ a }: { a: Account }) {
  if (a.role === "duoc-si" || a.role === "bac-si")
    return (
      <SafeImage
        src={a.role === "duoc-si" ? images.pharmacist_avatar : images.doctor_avatar}
        alt=""
        round
        className="size-12"
        sizes="48px"
      />
    );
  return (
    <span
      aria-hidden
      className="grid size-12 shrink-0 place-items-center rounded-full bg-pe-amber-soft font-bold text-pe-amber"
    >
      {a.name.split(" ").pop()![0]}
    </span>
  );
}
