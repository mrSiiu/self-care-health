import { cx } from "@/lib/utils";

/**
 * Đường cong nối hai khối. Đặt ở cuối khối trên (khối trên cần `relative`),
 * `className` là màu nền của khối dưới, ví dụ `text-brand-peach`.
 */
export function CurvedDivider({ className, flip }: { className: string; flip?: boolean }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 1440 90"
      preserveAspectRatio="none"
      className={cx(
        "pointer-events-none absolute inset-x-0 -bottom-px h-10 w-full sm:h-[90px]",
        flip && "-scale-x-100",
        className,
      )}
    >
      <path fill="currentColor" d="M0 62C210 8 470 0 760 34s500 44 680-6v62H0Z" />
    </svg>
  );
}

const leaf = encodeURIComponent(
  `<svg xmlns='http://www.w3.org/2000/svg' width='220' height='220' fill='none' stroke='#0F4C4A' stroke-width='2' stroke-linecap='round'>
<path d='M40 100C30 60 55 30 95 22c4 42-14 72-55 78Z'/><path d='M36 112 84 40M52 86l-6-22M64 68l-4-20M56 82l24-6M70 60l18-4'/>
<path d='M150 200c-26-24-24-60 4-86 22 32 20 64-4 86Z'/><path d='M150 212v-82M150 180l-14-16M150 160l-12-14M150 180l14-16M150 160l12-14'/>
<path d='M168 60c12-16 30-18 42-8-10 16-26 18-42 8Z'/><path d='M158 68c12-4 28-10 44-14'/><path d='M22 178c10-18 28-22 44-14-8 18-26 24-44 14Z'/><path d='M12 186c14-6 30-12 46-18'/></svg>`,
);

/** Họa tiết lá dược liệu lặp chìm, độ mờ 7% */
export function HerbPattern() {
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-0 opacity-[0.07]"
      style={{ backgroundImage: `url("data:image/svg+xml,${leaf}")` }}
    />
  );
}
