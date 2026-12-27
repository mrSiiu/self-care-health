"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Badge, Card, Empty, Notice } from "@/components/ui";
import {
  CalendarClock,
  ChevronRight,
  Clock,
  FileText,
  LogOut,
  MapPin,
  Package,
  Pill,
  ShieldCheck,
  UserRound,
  Users,
} from "@/components/ui/icons";
import { ROLES } from "@/config/nav";
import { requestOpenAuth } from "@/features/auth/auth-drawer";
import { AccountAvatar } from "@/features/auth/account-avatar";
import { apiListBranches, type ApiBranch } from "@/lib/api-client";
import { PHARMACIES, PROFILE } from "@/mocks";
import { useStore } from "@/store";

export function AccountProfile() {
  const { account, authMode, apiUser, ready, signOut } = useStore();
  const [branches, setBranches] = useState<ApiBranch[]>([]);

  useEffect(() => {
    if (authMode !== "api") return;
    let active = true;
    apiListBranches()
      .then((list) => {
        if (active) setBranches(list);
      })
      .catch(() => {
        if (active) setBranches([]);
      });
    return () => {
      active = false;
    };
  }, [authMode]);

  if (!ready) {
    return <Card className="py-12 text-center text-pe-muted">Đang tải thông tin tài khoản...</Card>;
  }

  if (!account) {
    return (
      <Empty title="Bạn chưa đăng nhập">
        <p>Đăng nhập hoặc tạo tài khoản để xem thông tin cá nhân, đơn hàng và ví đơn thuốc.</p>
        <button
          type="button"
          onClick={() => requestOpenAuth("login")}
          className="btn btn-primary mt-5 rounded-full px-6"
        >
          Đăng nhập / Đăng ký
        </button>
      </Empty>
    );
  }

  const isUser = account.role === "nguoi-dung";
  const sideLinks = [
    { href: "/tai-khoan", label: "Thông tin cá nhân", icon: UserRound, active: true },
    ...(isUser
      ? [
          { href: "/don-cua-toi", label: "Đơn hàng của tôi", icon: Package, active: false },
          { href: "/tai-khoan#dia-chi", label: "Sổ địa chỉ nhận hàng", icon: MapPin, active: false },
          { href: "/lich-nhac", label: "Lịch nhắc uống thuốc", icon: CalendarClock, active: false },
          { href: "/tu-thuoc", label: "Tủ thuốc của tôi", icon: Pill, active: false },
          { href: "/vi-don", label: "Đơn thuốc của tôi", icon: FileText, active: false },
        ]
      : []),
  ];

  return (
    <div className="space-y-5">
      <div>
        <nav aria-label="Đường dẫn trang" className="mb-1.5 flex items-center gap-1.5 text-sm text-pe-muted">
          <Link href="/" className="hover:text-pe-teal">
            Trang chủ
          </Link>
          <ChevronRight aria-hidden className="size-3.5 text-pe-subtle" />
          <span className="font-semibold text-pe-teal">Thông tin cá nhân</span>
        </nav>
        <h1 className="text-2xl font-bold text-pe-ink sm:text-3xl">Tài khoản của tôi</h1>
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-[270px_minmax(0,1fr)]">
        {/* Menu tài khoản bên trái (đồng bộ dropdown header) */}
        <aside className="rounded-card border border-pe-border bg-white p-4 shadow-card lg:sticky lg:top-32">
          <div className="flex items-center gap-3 border-b border-pe-border pb-4">
            <AccountAvatar a={account} />
            <div className="min-w-0">
              <p className="truncate font-bold text-pe-ink">{account.name}</p>
              <p className="truncate text-xs text-pe-muted">{account.email}</p>
              <div className="mt-1">
                <Badge tone={authMode === "api" ? "teal" : "amber"}>
                  {authMode === "api" ? "Kết nối API" : "Dữ liệu minh họa"}
                </Badge>
              </div>
            </div>
          </div>

          <nav aria-label="Điều hướng tài khoản" className="mt-3 grid gap-1">
            {sideLinks.map(({ href, label, icon: Icon, active }) => (
              <Link
                key={href}
                href={href}
                className={
                  active
                    ? "flex min-h-10 items-center gap-2.5 rounded-xl bg-pe-teal-soft px-3 py-2 text-sm font-semibold text-pe-teal"
                    : "flex min-h-10 items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-pe-ink hover:bg-pe-surface hover:text-pe-teal"
                }
              >
                <Icon aria-hidden className="size-4 text-pe-teal" />
                <span>{label}</span>
              </Link>
            ))}
            <button
              type="button"
              onClick={() => signOut()}
              className="mt-1 flex min-h-10 w-full items-center gap-2.5 rounded-xl border-t border-pe-border px-3 pt-3 pb-2 text-left text-sm font-medium text-pe-ink hover:text-pe-danger"
            >
              <LogOut aria-hidden className="size-4 text-pe-muted" />
              <span>Đăng xuất</span>
            </button>
          </nav>
        </aside>

        {/* Nội dung chính */}
        <div className="space-y-5">
          {/* 1. Thông tin cá nhân */}
          <Card id="thong-tin">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-lg font-bold text-pe-ink">Thông tin cá nhân</h2>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => requestOpenAuth("login")}
                  className="btn btn-outline min-h-9 rounded-full px-4 text-xs"
                >
                  <Users aria-hidden className="size-3.5" /> Đổi tài khoản
                </button>
                <button
                  type="button"
                  onClick={() => signOut()}
                  className="btn btn-quiet min-h-9 rounded-full px-4 text-xs"
                >
                  <LogOut aria-hidden className="size-3.5" /> Đăng xuất
                </button>
              </div>
            </div>

            <dl className="mt-4 divide-y divide-pe-border border-y border-pe-border text-sm">
              <div className="grid grid-cols-[140px_1fr] gap-4 py-3">
                <dt className="text-pe-muted">Họ và tên</dt>
                <dd className="font-semibold text-pe-ink">{account.name}</dd>
              </div>
              <div className="grid grid-cols-[140px_1fr] gap-4 py-3">
                <dt className="text-pe-muted">Email</dt>
                <dd className="font-medium break-words text-pe-ink">{account.email}</dd>
              </div>
              <div className="grid grid-cols-[140px_1fr] gap-4 py-3">
                <dt className="text-pe-muted">Vai trò</dt>
                <dd className="font-medium text-pe-ink">{ROLES[account.role].label}</dd>
              </div>
              <div className="grid grid-cols-[140px_1fr] gap-4 py-3">
                <dt className="text-pe-muted">Chế độ phiên</dt>
                <dd>
                  <Badge tone={authMode === "api" ? "teal" : "amber"}>
                    {authMode === "api" ? "Tài khoản API backend" : "Tài khoản demo cục bộ"}
                  </Badge>
                </dd>
              </div>
              <div className="grid grid-cols-[140px_1fr] gap-4 py-3">
                <dt className="text-pe-muted">Trạng thái</dt>
                <dd className="inline-flex items-center gap-1.5 font-medium text-pe-ink">
                  <ShieldCheck aria-hidden className="size-4 text-pe-teal" />
                  {authMode === "api"
                    ? apiUser?.verified
                      ? "Đã xác minh"
                      : "Đang hoạt động (khách hàng)"
                    : "Đang hoạt động (demo)"}
                </dd>
              </div>
            </dl>
          </Card>

          {/* 2. Sổ địa chỉ nhận hàng & Chi nhánh */}
          <Card id="dia-chi" className="scroll-mt-32">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg font-bold text-pe-ink">Sổ địa chỉ nhận hàng &amp; Chi nhánh</h2>
              <Badge tone={authMode === "api" ? "teal" : "amber"}>
                {authMode === "api" ? "Kết nối API" : "Dữ liệu minh họa"}
              </Badge>
            </div>

            {authMode === "demo" ? (
              <div className="mt-4 space-y-4">
                <div className="rounded-field border border-pe-border bg-pe-surface p-4 text-sm">
                  <p className="text-xs font-semibold tracking-wider text-pe-muted uppercase">
                    Địa chỉ giao mặc định (demo)
                  </p>
                  <p className="mt-1 font-semibold text-pe-ink">{PROFILE.address}</p>
                  <p className="mt-2 text-xs text-pe-muted">
                    Ghi chú dị ứng hồ sơ mẫu:{" "}
                    <strong className="text-pe-ink">
                      {PROFILE.allergies.length ? PROFILE.allergies.join(", ") : "Chưa ghi nhận"}
                    </strong>
                  </p>
                </div>
                <div>
                  <h3 className="text-sm font-bold text-pe-ink">Chi nhánh nhận tại quầy</h3>
                  <ul className="mt-2 divide-y divide-pe-border rounded-field border border-pe-border">
                    {PHARMACIES.map((p) => (
                      <li key={p.id} className="p-3.5 text-sm">
                        <p className="font-semibold text-pe-ink">{p.name}</p>
                        <p className="mt-0.5 flex items-center gap-1.5 text-xs text-pe-muted">
                          <MapPin aria-hidden className="size-3.5 text-pe-teal" /> {p.address}
                        </p>
                        <p className="mt-0.5 flex items-center gap-1.5 text-xs text-pe-muted">
                          <Clock aria-hidden className="size-3.5 text-pe-teal" /> {p.hours}
                        </p>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            ) : (
              <div className="mt-4 space-y-4">
                <Notice>
                  Backend hiện chưa có bảng sổ địa chỉ lưu riêng. Bạn nhập và xác nhận địa chỉ giao trực tiếp
                  trên từng đơn giao hàng tại{" "}
                  <Link href="/gio-hang" className="link">
                    Giỏ hàng &amp; Đặt thuốc
                  </Link>
                  .
                </Notice>
                {branches.length > 0 && (
                  <div>
                    <h3 className="text-sm font-bold text-pe-ink">Chi nhánh nhận thuốc trên máy chủ</h3>
                    <ul className="mt-2 divide-y divide-pe-border rounded-field border border-pe-border">
                      {branches.map((b) => (
                        <li key={b.id} className="p-3.5 text-sm">
                          <p className="font-semibold text-pe-ink">{b.name}</p>
                          {b.address && (
                            <p className="mt-0.5 flex items-center gap-1.5 text-xs text-pe-muted">
                              <MapPin aria-hidden className="size-3.5 text-pe-teal" /> {b.address}
                            </p>
                          )}
                          {b.hours && (
                            <p className="mt-0.5 flex items-center gap-1.5 text-xs text-pe-muted">
                              <Clock aria-hidden className="size-3.5 text-pe-teal" /> {b.hours}
                            </p>
                          )}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </Card>

          {/* 3. Truy cập nhanh cho khách hàng */}
          {isUser && (
            <div className="grid gap-4 sm:grid-cols-3">
              {[
                { href: "/don-cua-toi", title: "Đơn hàng của tôi", desc: "Theo dõi trạng thái giữ quầy & giao hàng", icon: Package },
                { href: "/vi-don", title: "Đơn thuốc của tôi", desc: "Xem lại đơn đã gửi và kết quả duyệt", icon: FileText },
                { href: "/lich-nhac", title: "Lịch nhắc uống thuốc", desc: "Kiểm tra các cữ nhắc trong ngày", icon: CalendarClock },
              ].map(({ href, title, desc, icon: Icon }) => (
                <Link
                  key={href}
                  href={href}
                  className="rounded-card border border-pe-border bg-white p-4 shadow-card transition-colors hover:border-pe-teal hover:bg-pe-teal-soft/40"
                >
                  <span className="grid size-10 place-items-center rounded-xl bg-pe-teal-soft text-pe-teal">
                    <Icon aria-hidden className="size-5" />
                  </span>
                  <h3 className="mt-3 text-sm font-bold text-pe-ink">{title}</h3>
                  <p className="mt-1 text-xs text-pe-muted">{desc}</p>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
