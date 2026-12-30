import {
  CircleAlert,
  CircleCheck,
  Clock,
  Info,
  PackageCheck,
  TriangleAlert,
  X,
  type AppIcon,
} from "@/components/ui/icons";
import type { StaticImageData } from "next/image";
import type { OrderStatus, RxStatus } from "@/types";
import { cx } from "@/lib/utils";
import { SafeImage } from "@/components/media/safe-image";

type Tone = "teal" | "amber" | "danger" | "tint" | "gray";

const TONES: Record<Tone, string> = {
  teal: "bg-pe-teal-soft text-pe-teal",
  amber: "bg-pe-amber-soft text-pe-amber",
  danger: "bg-pe-danger-soft text-pe-danger",
  tint: "bg-pe-tint text-pe-ink",
  gray: "bg-pe-surface text-pe-muted",
};

export function Card({ className, ...p }: React.ComponentProps<"div">) {
  return (
    <div
      className={cx("rounded-card border border-pe-border bg-white p-5 shadow-card sm:p-6", className)}
      {...p}
    />
  );
}

export function Badge({
  tone = "gray",
  icon: Icon,
  children,
}: {
  tone?: Tone;
  icon?: AppIcon;
  children: React.ReactNode;
}) {
  return (
    <span
      className={cx(
        "inline-flex w-fit items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[13px] leading-5 font-semibold",
        TONES[tone],
      )}
    >
      {Icon && <Icon aria-hidden className="size-3.5 shrink-0" />}
      {children}
    </span>
  );
}

export function PageHeader({
  title,
  desc,
  children,
}: {
  title: string;
  desc?: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-pe-border pb-5">
      <div className="max-w-2xl">
        <h1 className="text-[28px] leading-[1.25] font-bold tracking-[-0.25px] text-pe-ink sm:text-[32px] sm:leading-[1.22] lg:text-[36px]">
          {title}
        </h1>
        {desc && <p className="mt-1.5 text-base leading-6 text-pe-body">{desc}</p>}
      </div>
      {children && <div className="flex flex-wrap gap-2.5">{children}</div>}
    </div>
  );
}

/** Banner header with image used on Cabinet, Reminders, and Travel pages */
export function Banner({
  title,
  desc,
  image,
  alt,
  children,
}: {
  title: string;
  desc: string;
  image: StaticImageData;
  alt: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="mb-8 grid overflow-hidden rounded-card bg-gradient-to-r from-pe-teal-deep via-pe-teal-dark to-pe-teal text-white shadow-elevated md:grid-cols-[1.3fr_1fr]">
      <div className="p-6 sm:p-9">
        <h1 className="text-[28px] leading-[1.25] font-bold tracking-[-0.25px] text-white sm:text-[32px] sm:leading-[1.22] lg:text-[36px]">
          {title}
        </h1>
        <p className="mt-2.5 max-w-xl text-base leading-6 text-white/90">{desc}</p>
        {children && <div className="mt-5 flex flex-wrap gap-3">{children}</div>}
      </div>
      <SafeImage src={image} alt={alt} bleed preload className="min-h-52" />
    </div>
  );
}

export function Notice({
  tone = "teal",
  title,
  children,
}: {
  tone?: "teal" | "amber" | "danger" | "tint";
  title?: string;
  children: React.ReactNode;
}) {
  const Icon = tone === "danger" ? TriangleAlert : tone === "amber" ? CircleAlert : Info;
  return (
    <div
      className={cx(
        "flex gap-3 rounded-field border border-pe-border/60 p-4 text-sm leading-6",
        TONES[tone],
      )}
      role={tone === "danger" ? "alert" : undefined}
    >
      <Icon aria-hidden className="mt-0.5 size-5 shrink-0" />
      <div className="min-w-0 text-pe-ink">
        {title && <p className="font-semibold">{title}</p>}
        <div>{children}</div>
      </div>
    </div>
  );
}

export function Field({
  label,
  hint,
  children,
  className,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <label className={cx("block", className)}>
      <span className="mb-1.5 block font-medium text-pe-ink">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-sm text-pe-muted">{hint}</span>}
    </label>
  );
}

export function Empty({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="rounded-card border border-dashed border-pe-border-strong bg-white px-6 py-12 text-center shadow-card">
      <p className="text-lg leading-[1.35] font-semibold text-pe-ink sm:text-xl">{title}</p>
      {children && <div className="mx-auto mt-2 max-w-md text-base leading-6 text-pe-muted">{children}</div>}
    </div>
  );
}

export function Toggle({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={cx(
        "relative h-7 w-12 shrink-0 rounded-full transition-colors",
        checked ? "bg-pe-teal" : "bg-pe-subtle",
      )}
    >
      <span
        className={cx(
          "absolute top-1 left-1 size-5 rounded-full bg-white transition-transform",
          checked && "translate-x-5",
        )}
      />
    </button>
  );
}

export function RxBadge({ rx }: { rx: boolean }) {
  return rx ? <Badge tone="amber">Thuốc kê đơn</Badge> : <Badge tone="teal">Không kê đơn</Badge>;
}

export function RxStatusBadge({ status }: { status: RxStatus }) {
  if (status === "approved")
    return (
      <Badge tone="teal" icon={CircleCheck}>
        Đã duyệt
      </Badge>
    );
  if (status === "needs_revision")
    return (
      <Badge tone="danger" icon={CircleAlert}>
        Cần bổ sung
      </Badge>
    );
  return (
    <Badge tone="amber" icon={Clock}>
      Chờ dược sĩ duyệt
    </Badge>
  );
}

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  const map: Record<OrderStatus, [Tone, AppIcon, string]> = {
    preparing: ["teal", PackageCheck, "Đang chuẩn bị"],
    ready: ["teal", PackageCheck, "Sẵn sàng"],
    completed: ["gray", CircleCheck, "Đã nhận"],
    cancelled: ["danger", X, "Đã hủy"],
  };
  const [tone, icon, label] = map[status];
  return (
    <Badge tone={tone} icon={icon}>
      {label}
    </Badge>
  );
}
