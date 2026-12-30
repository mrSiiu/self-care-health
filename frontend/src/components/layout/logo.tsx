import Image from "next/image";
import Link from "next/link";
import { images } from "@/assets/images";
import { cx } from "@/lib/utils";

export function Logo({ light, note }: { light?: boolean; note?: string }) {
  return (
    <Link href="/" className="group inline-flex shrink-0 items-center gap-2.5">
      <Image
        src={images.brand_logo}
        alt=""
        width={40}
        height={40}
        priority
        className={cx(
          "size-10 shrink-0 rounded-xl object-cover shadow-card transition-transform duration-200 group-hover:scale-105",
          light && "ring-2 ring-white/85",
        )}
      />
      <span className="leading-none whitespace-nowrap">
        <span
          className={cx(
            "block text-xs leading-tight font-semibold italic",
            light ? "text-pe-tint" : "text-pe-cyan",
          )}
        >
          Chăm sóc xa nhà
        </span>
        <span
          className={cx(
            "block text-[17px] leading-tight font-bold tracking-tight",
            light ? "text-white" : "text-pe-teal",
          )}
        >
          Trạm Thuốc Xa Nhà
        </span>
        {note && <span className="block text-xs leading-4 text-pe-amber xl:hidden">{note}</span>}
      </span>
    </Link>
  );
}
