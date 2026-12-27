import Link from "next/link";

export function Logo({ light, note }: { light?: boolean; note?: string }) {
  return (
    <Link href="/" className="flex items-center gap-3">
      <span
        className={`grid size-10 shrink-0 place-items-center rounded-field ${light ? "bg-white text-brand-teal" : "bg-brand-teal text-white"}`}
      >
        <svg
          viewBox="0 0 24 24"
          className="size-6"
          fill="none"
          stroke="currentColor"
          strokeWidth="3"
          strokeLinecap="round"
          aria-hidden
        >
          <path d="M12 5v14M5 12h14" />
        </svg>
      </span>
      <span className="whitespace-nowrap">
        <span className="block text-lg leading-tight font-bold">Trạm Thuốc Xa Nhà</span>
        {note && <span className="block text-sm leading-5 text-[#7a2d1c] xl:hidden">{note}</span>}
      </span>
    </Link>
  );
}
