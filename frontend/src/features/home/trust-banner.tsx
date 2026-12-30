import { ClipboardCheck, MapPin, Pill, ShieldCheck, type AppIcon } from "@/components/ui/icons";

interface Pillar {
  icon: AppIcon;
  title: string;
  subtitle: string;
}

const PILLARS: Pillar[] = [
  {
    icon: ShieldCheck,
    title: "100% rõ nguồn gốc",
    subtitle: "có số đăng ký lưu hành",
  },
  {
    icon: ClipboardCheck,
    title: "Dược sĩ duyệt đơn",
    subtitle: "kiểm tra trước khi đặt",
  },
  {
    icon: Pill,
    title: "So trùng hoạt chất",
    subtitle: "đối chiếu dị ứng cá nhân",
  },
  {
    icon: MapPin,
    title: "Giữ tại nhà thuốc",
    subtitle: "hoặc giao tận nơi đã duyệt",
  },
];

/**
 * Dải tin cậy nằm ngang theo bố cục PharmEasy.
 * Chỉ nêu cam kết vận hành thực tế của Trạm Thuốc Xa Nhà, không ghi số lượt tải hay đánh giá giả.
 */
export function TrustBanner() {
  return (
    <section
      aria-label="Cam kết vận hành của Trạm Thuốc Xa Nhà"
      className="border-b border-pe-border bg-pe-surface py-8 sm:py-10"
    >
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-8 px-4 sm:px-6 lg:flex-row lg:gap-10">
        {/* Cột thương hiệu bên trái */}
        <div className="text-center lg:text-left">
          <h2 className="text-2xl leading-[1.3] font-bold tracking-tight text-pe-ink sm:text-[30px] sm:leading-[1.25]">
            Nhà thuốc trực tuyến tin cậy
            <br />
            cho người sống xa nhà
          </h2>
          <div className="mt-2.5 flex flex-wrap items-center justify-center gap-2 text-xs sm:text-sm lg:justify-start">
            <span className="inline-flex items-center gap-1.5 font-bold text-pe-teal">
              <span className="grid size-5 place-items-center rounded-md bg-pe-teal text-white">
                <svg
                  viewBox="0 0 24 24"
                  className="size-3.5"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="3.2"
                  strokeLinecap="round"
                  aria-hidden
                >
                  <path d="M12 5v14M5 12h14" />
                </svg>
              </span>
              Trạm Thuốc Xa Nhà
            </span>
            <span aria-hidden className="text-pe-subtle">
              ·
            </span>
            <span className="text-pe-muted">Dược sĩ kiểm duyệt</span>
            <span className="rounded-md bg-pe-amber-soft px-2 py-0.5 text-xs font-semibold text-pe-amber">
              Dữ liệu minh họa
            </span>
          </div>
        </div>

        {/* 4 trụ cột tin cậy có vạch chia dọc trên desktop */}
        <ul className="grid w-full grid-cols-2 gap-6 sm:grid-cols-4 lg:flex lg:w-auto lg:items-center lg:gap-0 lg:divide-x lg:divide-pe-border">
          {PILLARS.map(({ icon: Icon, title, subtitle }) => (
            <li
              key={title}
              className="flex flex-col items-center text-center lg:items-start lg:px-7 lg:text-left lg:first:pl-0 lg:last:pr-0"
            >
              <span className="mb-2.5 grid size-10 place-items-center rounded-field border border-pe-border/70 bg-white text-pe-teal shadow-card">
                <Icon aria-hidden className="size-5" />
              </span>
              <p className="text-sm font-bold text-pe-ink">{title}</p>
              <p className="mt-0.5 text-xs text-pe-muted">{subtitle}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
