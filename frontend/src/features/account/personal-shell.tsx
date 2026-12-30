"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Badge, Card, Empty, Notice } from "@/components/ui";
import {
  ChevronRight,
  LogOut,
  RotateCcw,
  ShieldCheck,
  Users,
} from "@/components/ui/icons";
import { MAIN_NAV, ROLES } from "@/config/nav";
import { AccountAvatar } from "@/features/auth/account-avatar";
import { requestOpenAuth } from "@/features/auth/auth-drawer";
import { cx } from "@/lib/utils";
import { useStore } from "@/store";
import { findPersonalNav, isPersonalNavActive, PERSONAL_NAV } from "./nav-items";

export function PersonalShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { account, authMode, ready, signOut, reset, orders, prescriptions, addresses, reminders } =
    useStore();

  if (!ready) {
    return <Card className="py-12 text-center text-pe-muted">Đang tải khu vực cá nhân...</Card>;
  }

  if (!account) {
    return (
      <div className="mx-auto max-w-2xl space-y-6">
        <Empty title="Đăng nhập để vào trang cá nhân">
          <p className="mx-auto max-w-lg text-sm leading-6 text-pe-muted">
            Quản lý tập trung thông tin tài khoản, đơn hàng đang xử lý, ví đơn thuốc đã duyệt, sổ
            địa chỉ nhận hàng, lịch nhắc uống thuốc và tủ thuốc gia đình.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => requestOpenAuth("login")}
              className="btn btn-primary rounded-full px-7 text-sm font-bold"
            >
              Đăng nhập
            </button>
            <button
              type="button"
              onClick={() => requestOpenAuth("register")}
              className="btn btn-outline rounded-full px-7 text-sm font-bold"
            >
              Tạo tài khoản
            </button>
          </div>
        </Empty>

        <div className="grid gap-3 sm:grid-cols-2">
          {PERSONAL_NAV.slice(0, 4).map(({ href, label, desc, icon: Icon }) => (
            <div
              key={href}
              className="flex items-start gap-3 rounded-card border border-pe-border bg-white p-4 shadow-card"
            >
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-pe-teal-soft text-pe-teal">
                <Icon aria-hidden className="size-5" />
              </span>
              <div className="min-w-0">
                <p className="text-sm font-bold text-pe-ink">{label}</p>
                <p className="mt-0.5 text-xs text-pe-muted">{desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  const isUser = account.role === "customer";
  const current = findPersonalNav(pathname);
  const visibleItems = PERSONAL_NAV.filter((item) => !item.customerOnly || isUser);

  const countFor = (href: string): number | null => {
    if (authMode !== "demo") return null;
    if (href === "/account/orders") {
      return orders.filter((o) => o.status === "preparing" || o.status === "ready").length;
    }
    if (href === "/account/prescriptions") {
      return prescriptions.filter((p) => p.mine).length;
    }
    if (href === "/account/addresses") {
      return addresses.length;
    }
    if (href === "/account/reminders") {
      return reminders.filter((r) => r.on && r.today === "pending").length;
    }
    return null;
  };

  const handleSignOut = () => {
    signOut();
    router.push("/login");
  };

  return (
    <div className="space-y-5">
      {/* Breadcrumb */}
      <nav
        aria-label="Đường dẫn trang"
        className="no-print flex flex-wrap items-center gap-1.5 text-sm text-pe-muted"
      >
        <Link href="/" className="hover:text-pe-teal">
          Trang chủ
        </Link>
        <ChevronRight aria-hidden className="size-3.5 text-pe-subtle" />
        <Link href="/account" className="hover:text-pe-teal">
          Cá nhân
        </Link>
        {current.href !== "/account" && (
          <>
            <ChevronRight aria-hidden className="size-3.5 text-pe-subtle" />
            <span className="font-semibold text-pe-teal">{current.label}</span>
          </>
        )}
      </nav>

      {/* Thanh pill ngang cuộn được trên mobile/tablet */}
      <div className="no-print -mx-4 overflow-x-auto px-4 pb-1 lg:hidden">
        <div className="flex w-max gap-2" role="navigation" aria-label="Nhánh tài khoản cá nhân">
          {visibleItems.map((item) => {
            const active = isPersonalNavActive(item, pathname);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cx(
                  "inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-semibold transition-colors",
                  active
                    ? "border-pe-teal bg-pe-teal text-white shadow-card"
                    : "border-pe-border bg-white text-pe-ink hover:border-pe-teal hover:text-pe-teal",
                )}
              >
                <Icon aria-hidden className="size-3.5" />
                <span>{item.shortLabel}</span>
              </Link>
            );
          })}
        </div>
      </div>

      {/* Bố cục 2 cột kiểu Long Châu /account */}
      <div className="grid items-start gap-6 lg:grid-cols-[280px_minmax(0,1fr)] print:block">
        <aside className="no-print hidden overflow-hidden rounded-card border border-pe-border bg-white shadow-card lg:sticky lg:top-28 lg:block">
          {/* Header thẻ thành viên tông xanh ngọc lâm sàng */}
          <div className="bg-gradient-to-br from-pe-teal-deep via-pe-teal-dark to-pe-teal p-4 text-white">
            <div className="flex items-center gap-3">
              <AccountAvatar a={account} />
              <div className="min-w-0 flex-1">
                <p className="truncate font-bold text-white">{account.name}</p>
                <p className="truncate text-xs text-white/80">{account.email}</p>
              </div>
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-md bg-white/15 px-2 py-0.5 text-xs font-semibold text-white">
                <ShieldCheck aria-hidden className="size-3 text-pe-teal-soft" />
                {ROLES[account.role].label}
              </span>
              <Badge tone={authMode === "api" ? "teal" : "amber"}>
                {authMode === "api" ? "Kết nối API" : "Dữ liệu minh họa"}
              </Badge>
            </div>
          </div>

          {/* Danh sách các nhánh /account */}
          <nav aria-label="Điều hướng tài khoản cá nhân" className="grid gap-1 p-2.5">
            {visibleItems.map((item) => {
              const active = isPersonalNavActive(item, pathname);
              const Icon = item.icon;
              const badgeCount = countFor(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={cx(
                    "flex min-h-11 items-center gap-2.5 rounded-xl px-3 py-2 text-sm transition-colors",
                    active
                      ? "bg-pe-teal-soft font-bold text-pe-teal"
                      : "font-medium text-pe-ink hover:bg-pe-surface hover:text-pe-teal",
                  )}
                >
                  <Icon aria-hidden className="size-4.5 shrink-0 text-pe-teal" />
                  <span className="min-w-0 flex-1 truncate">{item.label}</span>
                  {badgeCount !== null && badgeCount > 0 && (
                    <span
                      className={cx(
                        "grid h-5 min-w-5 place-items-center rounded-full px-1.5 text-xs font-bold tabular-nums",
                        active ? "bg-pe-teal text-white" : "bg-pe-surface text-pe-muted",
                      )}
                    >
                      {badgeCount}
                    </span>
                  )}
                </Link>
              );
            })}

            {!isUser && (
              <>
                <div className="my-1.5 border-t border-pe-border" />
                <p className="px-3 pt-1 pb-0.5 text-xs font-semibold tracking-wide text-pe-muted uppercase">
                  Khu vực chuyên môn
                </p>
                {MAIN_NAV[account.role]
                  .filter((navItem) => navItem.href !== "/")
                  .map(({ href, label, icon: Icon }) => (
                    <Link
                      key={href}
                      href={href}
                      className="flex min-h-10 items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-pe-ink transition-colors hover:bg-pe-surface hover:text-pe-teal"
                    >
                      <Icon aria-hidden className="size-4 shrink-0 text-pe-teal" />
                      <span className="truncate">{label}</span>
                    </Link>
                  ))}
              </>
            )}

            <div className="my-1.5 border-t border-pe-border" />

            <button
              type="button"
              onClick={() => requestOpenAuth("login")}
              className="flex min-h-10 w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm font-medium text-pe-ink transition-colors hover:bg-pe-surface hover:text-pe-teal"
            >
              <Users aria-hidden className="size-4 shrink-0 text-pe-teal" />
              <span>Đổi tài khoản</span>
            </button>
            {authMode === "demo" && (
              <button
                type="button"
                onClick={reset}
                className="flex min-h-10 w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm font-medium text-pe-ink transition-colors hover:bg-pe-surface hover:text-pe-teal"
              >
                <RotateCcw aria-hidden className="size-4 shrink-0 text-pe-teal" />
                <span>Khôi phục dữ liệu mẫu</span>
              </button>
            )}
            <button
              type="button"
              onClick={handleSignOut}
              className="flex min-h-10 w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm font-medium text-pe-ink transition-colors hover:bg-pe-danger-soft hover:text-pe-danger"
            >
              <LogOut aria-hidden className="size-4 shrink-0 text-pe-muted" />
              <span>Đăng xuất</span>
            </button>
          </nav>
        </aside>

        <div className="min-w-0">{children}</div>
      </div>
    </div>
  );
}

export function CustomerBranchGate({ children }: { children: React.ReactNode }) {
  const { account } = useStore();
  if (!account || account.role === "customer") return <>{children}</>;

  return (
    <Card className="space-y-4">
      <Notice tone="amber" title="Mục dành cho tài khoản khách hàng">
        Bạn đang đăng nhập với vai trò <strong>{ROLES[account.role].label}</strong>. Các tiện ích
        đơn hàng cá nhân, ví đơn thuốc, tủ thuốc và lịch nhắc chỉ dành cho tài khoản Người dùng.
      </Notice>
      <div className="flex flex-wrap gap-3">
        <Link href="/account" className="btn btn-outline rounded-full px-5 text-sm">
          Về thông tin cá nhân
        </Link>
        <Link href={ROLES[account.role].home} className="btn btn-primary rounded-full px-5 text-sm">
          Mở trang {ROLES[account.role].label}
        </Link>
      </div>
    </Card>
  );
}
