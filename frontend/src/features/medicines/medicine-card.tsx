import { images } from "@/assets/images";
import Link from "next/link";
import { SafeImage } from "@/components/media/safe-image";
import { RxBadge } from "@/components/ui";
import type { Medicine } from "@/types";
import { money } from "@/lib/utils";
import { BuyButton } from "./buy-button";

export function MedicineCard({ med }: { med: Medicine }) {
  return (
    <article className="flex flex-col overflow-hidden rounded-card border border-brand-line/70 bg-white shadow-soft">
      <SafeImage
        src={images.product_placeholder}
        alt=""
        bleed
        className="aspect-[16/10]"
        sizes="(max-width: 640px) 100vw, 33vw"
      />
      <div className="flex flex-1 flex-col p-5">
        <RxBadge rx={med.rx} />
        <h2 className="mt-3 text-lg leading-snug font-semibold">
          <Link href={`/tra-cuu/${med.slug}`} className="hover:text-brand-teal hover:underline">
            {med.name}
          </Link>
        </h2>
        <p className="text-brand-muted">
          {med.group}, {med.pack.toLowerCase()}
        </p>
        <p className="mt-3 mb-4 text-lg font-bold">{money(med.price)}</p>
        <BuyButton med={med} className="mt-auto w-full" />
      </div>
    </article>
  );
}
