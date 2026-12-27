import {
  CircleAlert,
  CircleCheck,
  Clock,
  Info,
  PackageCheck,
  TriangleAlert,
  X,
  type LucideIcon,
} from "lucide-react";
import type { StaticImageData } from "next/image";
import type { OrderStatus, RxStatus } from "@/types";
import { cx } from "@/lib/utils";
import { SafeImage } from "@/components/media/safe-image";

type Tone = "teal" | "peach" | "coral" | "gray";

const TONES: Record<Tone, string> = {
  teal: "bg-brand-mist text-brand-teal",
  peach: "bg-brand-peach text-[#7a2d1c]",
  coral: "bg-[#fde4df] text-[#a12d1a]",
  gray: "bg-[#eef2f2] text-brand-muted",
};

export function Card({ className, ...p }: React.ComponentProps<"div">) {
  return (
    <div
      className={cx("rounded-card border border-brand-line/70 bg-white p-5 shadow-soft sm:p-6", className)}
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
  icon?: LucideIcon;
  children: React.ReactNode;
}) {
  return (
    <span
      className={cx(
        "inline-flex w-fit items-center gap-1.5 rounded-md px-2.5 py-1 text-sm leading-5 font-semibold",
        TONES[tone],
      )}
    >
      {Icon && <Icon aria-hidden className="size-4 shrink-0" />}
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
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div className="max-w-2xl">
        <h1 className="text-3xl leading-tight font-bold sm:text-4xl">{title}</h1>
        {desc && <p className="mt-3 text-brand-muted">{desc}</p>}
      </div>
      {children && <div className="flex flex-wrap gap-3">{children}</div>}
    </div>
  );
}

/** Tiêu đề trang kèm ảnh, dùng ở Tủ thuốc, Lịch nhắc, Thuốc mang đi */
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
    <div className="mb-8 grid overflow-hidden rounded-card bg-brand-teal text-white shadow-soft md:grid-cols-[1.3fr_1fr]">
      <div className="p-6 sm:p-10">
        <h1 className="text-3xl leading-tight font-bold sm:text-4xl">{title}</h1>
        <p className="mt-3 max-w-xl text-white/90">{desc}</p>
        {children && <div className="mt-6 flex flex-wrap gap-3">{children}</div>}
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
  tone?: "teal" | "peach" | "coral";
  title?: string;
  children: React.ReactNode;
}) {
  const Icon = tone === "coral" ? TriangleAlert : tone === "peach" ? CircleAlert : Info;
  return (
    <div
      className={cx("flex gap-3 rounded-field p-4", TONES[tone])}
      role={tone === "coral" ? "alert" : undefined}
    >
      <Icon aria-hidden className="mt-0.5 size-5 shrink-0" />
      <div className="min-w-0 text-brand-ink">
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
      <span className="mb-1.5 block font-medium">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-sm text-brand-muted">{hint}</span>}
    </label>
  );
}

export function Empty({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="rounded-card border border-dashed border-[#a9bbb9] bg-white px-6 py-12 text-center">
      <p className="text-lg font-semibold">{title}</p>
      {children && <div className="mx-auto mt-2 max-w-md text-brand-muted">{children}</div>}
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
        checked ? "bg-brand-teal" : "bg-[#7f9391]",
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
  return rx ? <Badge tone="peach">Thuốc kê đơn</Badge> : <Badge tone="teal">Không kê đơn</Badge>;
}

export function RxStatusBadge({ status }: { status: RxStatus }) {
  if (status === "da-duyet")
    return (
      <Badge tone="teal" icon={CircleCheck}>
        Đã duyệt
      </Badge>
    );
  if (status === "can-bo-sung")
    return (
      <Badge tone="coral" icon={CircleAlert}>
        Cần bổ sung
      </Badge>
    );
  return (
    <Badge tone="peach" icon={Clock}>
      Chờ dược sĩ duyệt
    </Badge>
  );
}

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  const map: Record<OrderStatus, [Tone, LucideIcon, string]> = {
    "cho-duyet": ["peach", Clock, "Chờ dược sĩ duyệt"],
    "dang-chuan-bi": ["teal", PackageCheck, "Đang chuẩn bị"],
    "san-sang": ["teal", PackageCheck, "Sẵn sàng"],
    "hoan-thanh": ["gray", CircleCheck, "Đã nhận"],
    "tu-choi": ["coral", X, "Dược sĩ từ chối"],
  };
  const [tone, icon, label] = map[status];
  return (
    <Badge tone={tone} icon={icon}>
      {label}
    </Badge>
  );
}
