import Link from "next/link";
import { SafeImage } from "@/components/media/safe-image";
import { RxBadge } from "@/components/ui";
import { packshotForMedicine } from "@/features/medicines/packshot";
import type { Medicine } from "@/types";
import { money } from "@/lib/utils";
import { BuyButton } from "./buy-button";

export function MedicineCard({ med }: { med: Medicine }) {
  const packshot = packshotForMedicine(med.group, med.rx, med.name);
  const unit = med.pack.split(" ")[0]?.toLowerCase() || "hộp";
  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-pe-border bg-white p-3.5 shadow-card transition-all duration-200 hover:-translate-y-1 hover:border-pe-teal hover:shadow-elevated">
      <Link
        href={`/tra-cuu/${med.slug}`}
        className="relative block aspect-[4/3] overflow-hidden rounded-xl border border-pe-border/60 bg-pe-surface"
      >
        <SafeImage
          src={packshot}
          alt={`Ảnh minh họa cho ${med.name}`}
          bleed
          className="h-full w-full"
          imgClassName="object-cover transition-transform duration-300 group-hover:scale-[1.06]"
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
        />
        <span className="absolute top-2 left-2">
          <RxBadge rx={med.rx} />
        </span>
        <span className="absolute top-2 right-2 max-w-[52%] truncate rounded-full bg-white/90 px-2 py-0.5 text-[10px] font-semibold text-pe-muted shadow-xs">
          {med.group}
        </span>
      </Link>

      <div className="mt-3.5 flex flex-1 flex-col">
        <h3 className="line-clamp-2 min-h-[42px] text-[15px] leading-snug font-bold text-pe-ink">
          <Link href={`/tra-cuu/${med.slug}`} className="hover:text-pe-teal hover:underline">
            {med.name}
          </Link>
        </h3>
        <p className="mt-1 truncate text-xs text-pe-muted">{med.ingredients.join(", ")}</p>

        <div className="mt-2.5 flex items-baseline gap-1.5">
          <p className="text-xl font-extrabold text-pe-teal tabular-nums">
            {money(med.price)}
            <span className="ml-1 text-xs font-medium text-pe-muted">/ {unit}</span>
          </p>
        </div>

        <div className="mt-1.5 mb-3.5 flex flex-wrap items-center gap-1.5">
          <span className="rounded-md bg-pe-surface px-2.5 py-0.5 text-xs font-medium text-pe-muted">
            {med.pack}
          </span>
        </div>

        <BuyButton
          med={med}
          className="mt-auto min-h-10 w-full justify-center rounded-full text-sm font-bold"
        />
      </div>
    </article>
  );
}
