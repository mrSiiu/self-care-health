"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Bot,
  CalendarClock,
  CalendarPlus,
  ChevronDown,
  Droplets,
  FileText,
  FileUp,
  HeartPulse,
  IdCard,
  LogIn,
  LogOut,
  MapPin,
  Menu,
  Package,
  Pill,
  RotateCcw,
  ShieldCheck,
  ShoppingCart,
  Sparkles,
  Thermometer,
  UserRound,
  Users,
  X,
} from "@/components/ui/icons";
import { useCallback, useEffect, useRef, useState } from "react";
import { MAIN_NAV, MORE_NAV, ROLES, type NavItem } from "@/config/nav";
import { requestOpenAssistant } from "@/features/assistant/assistant-widget";
import { requestOpenConsultation } from "@/features/consultation/consultation-widget";
import { requestOpenAuth } from "@/features/auth/auth-drawer";
import { requestOpenCart } from "@/features/orders/cart-drawer";
import { BRANCH_CHANGE_EVENT } from "@/features/home/pharmacy-hub";
import { PHARMACIES } from "@/mocks";
import { useStore } from "@/store";
import { cx } from "@/lib/utils";
import { HeaderSearch, POPULAR_KEYWORDS } from "./header-search";
import { Logo } from "./logo";

type Panel =
  | "account"
  | "mobile"
  | "supplements"
  | "derma"
  | "medicines"
  | "personal"
  | "devices"
  | "health"
  | "rx"
  | null;

export function SiteHeader() {
  const { account, authMode, ready, signOut, reset, cart, visibleMedicines } = useStore();
  const pathname = usePathname();
  const router = useRouter();
  const [panel, setPanel] = useState<{ name: Panel; path: string }>({ name: null, path: pathname });
  const [scrollHidden, setScrollHidden] = useState<{ value: boolean; path: string }>({
    value: false,
    path: pathname,
  });
  const [branchId, setBranchId] = useState(PHARMACIES[0].id);
  const open = panel.path === pathname ? panel.name : null;
  const setOpen = useCallback((name: Panel) => setPanel({ name, path: pathname }), [pathname]);
  const ref = useRef<HTMLElement>(null);
  const lastScrollY = useRef(0);

  const count = cart.reduce((n, i) => n + i.qty, 0);
  const isUser = account?.role === "customer";
  const isStaff = !!account && account.role !== "customer";
  const pending = !ready && "invisible";
  const activeBranch = PHARMACIES.find((p) => p.id === branchId) ?? PHARMACIES[0];
  const groups = [...new Set(visibleMedicines.map((m) => m.group))];

  useEffect(() => {
    const onBranch = (e: Event) => {
      const next = (e as CustomEvent<string>).detail;
      if (next && PHARMACIES.some((p) => p.id === next)) setBranchId(next);
    };
    window.addEventListener(BRANCH_CHANGE_EVENT, onBranch);
    return () => window.removeEventListener(BRANCH_CHANGE_EVENT, onBranch);
  }, []);

  useEffect(() => {
    if (!open) return;
    const close = (e: Event) => {
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !ref.current?.contains(e.target as Node)) {
        setOpen(null);
      }
    };
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("keydown", close);
    };
  }, [open, setOpen]);

  useEffect(() => {
    lastScrollY.current = Math.max(0, window.scrollY);
    const onScroll = () => {
      const y = Math.max(0, window.scrollY);
      const delta = y - lastScrollY.current;
      if (y <= 80) {
        setScrollHidden((prev) => (prev.value || prev.path !== pathname ? { value: false, path: pathname } : prev));
        lastScrollY.current = y;
      } else if (delta > 8 && y > 110) {
        if (!open && !ref.current?.contains(document.activeElement)) {
          setScrollHidden((prev) =>
            !prev.value || prev.path !== pathname ? { value: true, path: pathname } : prev,
          );
        }
        lastScrollY.current = y;
      } else if (delta < -6) {
        setScrollHidden((prev) => (prev.value || prev.path !== pathname ? { value: false, path: pathname } : prev));
        lastScrollY.current = y;
      }
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [pathname, open]);

  const isHidden = scrollHidden.path === pathname && scrollHidden.value && !open;

  const toggle = (p: Panel) => setOpen(open === p ? null : p);
  const active = (href: string) =>
    ["/", "/admin", "/account"].includes(href)
      ? pathname === href
      : pathname === href || pathname.startsWith(`${href}/`);
  const leave = () => {
    signOut();
    setOpen(null);
    router.push("/login");
  };

  const navLinkCls = (isActive?: boolean, tone: "default" | "prescription" = "default") => {
    const base =
      "inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-[13px] font-semibold whitespace-nowrap transition-colors";
    if (tone === "prescription") {
      return cx(
        base,
        isActive
          ? "bg-pe-cyan text-pe-ink shadow-xs ring-1 ring-pe-cyan"
          : "bg-pe-tint text-pe-ink ring-1 ring-pe-cyan/35 hover:bg-pe-cyan hover:text-pe-ink",
      );
    }
    return cx(
      base,
      isActive
        ? "bg-pe-teal text-white shadow-xs hover:bg-pe-teal-dark hover:text-white"
        : "text-pe-body hover:bg-pe-teal-soft hover:text-pe-teal",
    );
  };

  const dropdownItemCls = (isActive?: boolean) =>
    cx(
      "flex min-h-11 items-center gap-3 rounded-none px-3 py-2 text-[15px] font-medium text-pe-ink transition-colors hover:bg-pe-teal-soft hover:text-pe-teal",
      isActive && "bg-pe-teal-soft text-pe-teal",
    );

  const mobileRow = ({ href, label, icon: Icon }: NavItem) => (
    <Link
      key={href}
      href={href}
      aria-current={active(href) ? "page" : undefined}
      onClick={() => setOpen(null)}
      className={cx(
        "flex min-h-11 items-center gap-3 rounded-field px-3 text-sm font-medium text-pe-ink hover:bg-pe-teal-soft",
        active(href) && "bg-pe-teal-soft text-pe-teal",
      )}
    >
      <Icon aria-hidden className="size-4.5 text-pe-teal" strokeWidth={1.75} />
      {label}
    </Link>
  );

  const accountMenu = account && (
    <>
      <div className="mb-1.5 border-b border-pe-border px-3 pt-1.5 pb-2.5">
        <div className="flex items-center justify-between gap-2">
          <p className="truncate font-semibold text-pe-ink">{account.name}</p>
          <span
            className={cx(
              "shrink-0 rounded-md px-2 py-0.5 text-xs font-semibold",
              authMode === "api"
                ? "bg-pe-success-soft text-pe-success"
                : "bg-pe-amber-soft text-pe-amber",
            )}
          >
            {authMode === "api" ? "API" : "Demo"}
          </span>
        </div>
        <p className="truncate text-xs text-pe-muted">
          {ROLES[account.role].label} · {account.email}
        </p>
      </div>

      <Link
        href="/account"
        onClick={() => setOpen(null)}
        className={dropdownItemCls(pathname === "/account" || pathname === "/account/profile")}
      >
        <UserRound aria-hidden className="size-4.5 text-pe-teal" /> Thông tin cá nhân
      </Link>

      {isUser ? (
        <>
          <Link
            href="/account/orders"
            onClick={() => setOpen(null)}
            className={dropdownItemCls(active("/account/orders") || active("/orders"))}
          >
            <Package aria-hidden className="size-4.5 text-pe-teal" /> Đơn hàng của tôi
          </Link>
          <Link
            href="/account/prescriptions"
            onClick={() => setOpen(null)}
            className={dropdownItemCls(active("/account/prescriptions") || active("/prescriptions"))}
          >
            <FileText aria-hidden className="size-4.5 text-pe-teal" /> Đơn thuốc của tôi
          </Link>
          <Link
            href="/account/addresses"
            onClick={() => setOpen(null)}
            className={dropdownItemCls(active("/account/addresses"))}
          >
            <MapPin aria-hidden className="size-4.5 text-pe-teal" /> Quản lý sổ địa chỉ
          </Link>
          <Link
            href="/account/reminders"
            onClick={() => setOpen(null)}
            className={dropdownItemCls(active("/account/reminders") || active("/reminders"))}
          >
            <CalendarClock aria-hidden className="size-4.5 text-pe-teal" /> Lịch nhắc uống thuốc
          </Link>
          <Link
            href="/account/cabinet"
            onClick={() => setOpen(null)}
            className={dropdownItemCls(active("/account/cabinet") || active("/cabinet"))}
          >
            <Pill aria-hidden className="size-4.5 text-pe-teal" /> Tủ thuốc của tôi
          </Link>
          <Link
            href="/account/refills"
            onClick={() => setOpen(null)}
            className={dropdownItemCls(active("/account/refills") || active("/refills"))}
          >
            <CalendarPlus aria-hidden className="size-4.5 text-pe-teal" /> Lịch tái khám &amp; sắp hết
          </Link>
          <Link
            href="/account/health-profile"
            onClick={() => setOpen(null)}
            className={dropdownItemCls(active("/account/health-profile"))}
          >
            <IdCard aria-hidden className="size-4.5 text-pe-teal" /> Hồ sơ sức khỏe &amp; Chia sẻ
          </Link>
        </>
      ) : (
        <>
          <Link
            href="/account/addresses"
            onClick={() => setOpen(null)}
            className={dropdownItemCls(active("/account/addresses"))}
          >
            <MapPin aria-hidden className="size-4.5 text-pe-teal" /> Quản lý sổ địa chỉ
          </Link>
          {MAIN_NAV[account.role]
            .filter((item) => item.href !== "/")
            .map(({ href, label, icon: Icon }) => (
              <Link
                key={href}
                href={href}
                onClick={() => setOpen(null)}
                className={dropdownItemCls(active(href))}
              >
                <Icon aria-hidden className="size-4.5 text-pe-teal" /> {label}
              </Link>
            ))}
        </>
      )}

      <div className="my-1.5 border-t border-pe-border" />

      <button
        type="button"
        onClick={() => {
          setOpen(null);
          requestOpenAuth("login");
        }}
        className={cx(dropdownItemCls(), "w-full text-left")}
      >
        <Users aria-hidden className="size-4.5 text-pe-teal" /> Đổi tài khoản
      </button>
      {authMode === "demo" && (
        <button
          type="button"
          onClick={() => {
            reset();
            setOpen(null);
          }}
          className={cx(dropdownItemCls(), "w-full text-left")}
        >
          <RotateCcw aria-hidden className="size-4.5 text-pe-teal" /> Khôi phục dữ liệu mẫu
        </button>
      )}
      <button
        type="button"
        onClick={leave}
        className="flex min-h-11 w-full items-center gap-3 rounded-none px-3 py-2 text-left text-[15px] font-medium text-pe-ink transition-colors hover:bg-pe-danger-soft hover:text-pe-danger"
      >
        <LogOut aria-hidden className="size-4.5 text-pe-muted" /> Đăng xuất
      </button>
    </>
  );

  return (
    <header
      ref={ref}
      className={cx(
        "no-print sticky top-0 z-40 bg-white transition-transform duration-200 ease-out will-change-transform",
        isHidden && "pointer-events-none -translate-y-full",
      )}
    >
      {/* Hàng 1: Thanh tiện ích chính (Logo | Tìm kiếm | Tài khoản · Giỏ hàng) + Tìm phổ biến */}
      <div className="relative z-30 border-b border-pe-border bg-white">
        <div className="mx-auto max-w-[1440px] px-4 pt-4 pb-3.5 sm:px-6 lg:pt-5 lg:pb-4">
          <div className="flex items-center justify-between gap-5 lg:gap-7">
          <Logo note="Dữ liệu minh họa" />

          {/* Thanh tìm kiếm toàn cục trên Navbar (desktop) */}
          <div className="hidden min-w-0 flex-1 lg:block">
            <HeaderSearch activeBranchId={activeBranch.id} />
          </div>

          {/* Cụm thao tác bên phải */}
          <div className={cx("ml-auto flex shrink-0 items-center gap-1.5 sm:gap-3", pending)}>
            {/* Tài khoản / Đăng nhập */}
            {!account ? (
              <button
                type="button"
                onClick={() => requestOpenAuth("login")}
                className="inline-flex min-h-10 items-center gap-2 rounded-field px-2 text-sm font-medium whitespace-nowrap text-pe-ink hover:text-pe-teal"
              >
                <UserRound aria-hidden className="size-5 text-pe-ink" strokeWidth={1.6} />
                <span className="hidden items-center gap-1.5 sm:inline-flex">
                  Đăng nhập
                  <span aria-hidden className="size-1.5 rounded-full bg-pe-coral" />
                </span>
              </button>
            ) : (
              <div className="relative hidden sm:block">
                <button
                  type="button"
                  onClick={() => toggle("account")}
                  aria-expanded={open === "account"}
                  className="inline-flex min-h-10 items-center gap-2 rounded-full px-2 py-1 text-sm font-semibold whitespace-nowrap text-pe-ink transition-colors hover:bg-pe-teal-soft/60 hover:text-pe-teal"
                >
                  <span
                    aria-hidden
                    className="grid size-8 shrink-0 place-items-center rounded-full bg-pe-teal-soft text-pe-teal"
                  >
                    <UserRound className="size-4" />
                  </span>
                  <span className="max-w-[140px] truncate">{account.name}</span>
                  <ChevronDown
                    aria-hidden
                    className={cx("size-4 text-pe-muted transition-transform", open === "account" && "rotate-180")}
                  />
                </button>
                {open === "account" && (
                  <div className="absolute right-0 z-30 mt-3 w-72 rounded-t-none rounded-b-card border border-pe-border bg-white p-2 shadow-elevated">
                    <span
                      aria-hidden
                      className="absolute -top-2 right-8 size-3.5 rotate-45 border-t border-l border-pe-border bg-white"
                    />
                    {accountMenu}
                  </div>
                )}
              </div>
            )}

            {/* Giỏ hàng dạng nút pill nổi bật (mở ngăn kéo giỏ hàng) */}
            {!isStaff && (
              <button
                type="button"
                onClick={requestOpenCart}
                aria-label={`Giỏ hàng, ${count} sản phẩm`}
                className="relative inline-flex h-10 items-center gap-2 rounded-full bg-pe-teal px-3.5 text-sm font-semibold whitespace-nowrap text-white shadow-card transition-colors hover:bg-pe-teal-dark sm:px-4"
              >
                <ShoppingCart aria-hidden className="size-4.5" />
                <span className="hidden sm:inline">Giỏ hàng</span>
                {count > 0 && (
                  <span className="grid h-5 min-w-5 place-items-center rounded-full bg-white px-1 text-xs font-bold text-pe-teal-dark tabular-nums">
                    {count}
                  </span>
                )}
              </button>
            )}

            <button
              type="button"
              onClick={() => toggle("mobile")}
              aria-expanded={open === "mobile"}
              aria-label={open === "mobile" ? "Đóng menu" : "Mở menu"}
              className="grid size-10 place-items-center rounded-field text-pe-ink hover:bg-pe-teal-soft hover:text-pe-teal lg:hidden"
            >
              {open === "mobile" ? <X aria-hidden /> : <Menu aria-hidden />}
            </button>
          </div>
          </div>

          {/* Dải từ khóa phổ biến nằm gọn dưới hàng chính, cùng container trắng */}
          <div className="mt-3 hidden flex-wrap items-center justify-center gap-x-5 gap-y-1 text-xs text-pe-muted lg:flex">
            <span className="font-semibold text-pe-ink">Tìm phổ biến:</span>
            {POPULAR_KEYWORDS.map((kw) => (
              <Link
                key={kw}
                href={`/medicines?q=${encodeURIComponent(kw)}`}
                className="transition-colors hover:text-pe-teal hover:underline"
              >
                {kw}
              </Link>
            ))}
          </div>
        </div>
      </div>

      {/* Thanh tìm kiếm toàn cục cho mobile & tablet */}
      <div className="relative z-10 border-b border-pe-border bg-white px-4 py-2.5 lg:hidden">
        <HeaderSearch activeBranchId={activeBranch.id} />
      </div>

      {/* Hàng 2 (dưới cùng): Thanh danh mục sản phẩm nhà thuốc dạng pill */}
      <div className="relative z-20 hidden border-b border-pe-border bg-white/95 backdrop-blur-xs lg:block">
        <nav
          aria-label="Menu danh mục chính"
          className={cx(
            "mx-auto flex min-h-12 max-w-7xl items-center justify-center gap-1.5 px-6 py-1.5",
            pending,
          )}
        >
          {isStaff && account ? (
            MAIN_NAV[account.role].map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active(item.href) ? "page" : undefined}
                  className={navLinkCls(active(item.href))}
                >
                  <Icon aria-hidden className="size-3.5" />
                  {item.label}
                </Link>
              );
            })
          ) : (
            <>
              {/* Thực phẩm chức năng */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => toggle("supplements")}
                  aria-expanded={open === "supplements"}
                  className={navLinkCls(open === "supplements")}
                >
                  <Sparkles aria-hidden className="size-3.5" />
                  Thực phẩm chức năng
                  <ChevronDown
                    aria-hidden
                    className={cx(
                      "size-3.5 transition-transform",
                      open === "supplements" ? "rotate-180 text-white/80" : "text-pe-muted",
                    )}
                  />
                </button>
                {open === "supplements" && (
                  <div className="absolute left-0 z-30 mt-2 w-72 rounded-t-none rounded-b-card border border-pe-border bg-white p-2 shadow-elevated">
                    <Link
                      href="/medicines?category=Vitamin"
                      onClick={() => setOpen(null)}
                      className={dropdownItemCls()}
                    >
                      Vitamin &amp; Khoáng chất
                    </Link>
                    <Link
                      href="/medicines?q=Vitamin"
                      onClick={() => setOpen(null)}
                      className={dropdownItemCls()}
                    >
                      Tăng sức đề kháng
                    </Link>
                    <Link
                      href="/medicines?category=Ti%C3%AAu%20h%C3%B3a"
                      onClick={() => setOpen(null)}
                      className={dropdownItemCls()}
                    >
                      Hỗ trợ tiêu hóa &amp; bù nước
                    </Link>
                    <Link
                      href="/medicines?category=M%E1%BA%AFt%2C%20m%C5%A9i%2C%20h%E1%BB%8Dng"
                      onClick={() => setOpen(null)}
                      className={dropdownItemCls()}
                    >
                      Bổ mắt, mũi, họng
                    </Link>
                    <div className="my-1 border-t border-pe-border" />
                    <Link
                      href="/medicines?type=otc"
                      onClick={() => setOpen(null)}
                      className={dropdownItemCls()}
                    >
                      Xem tất cả sản phẩm không kê đơn
                    </Link>
                  </div>
                )}
              </div>

              {/* Dược mỹ phẩm */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => toggle("derma")}
                  aria-expanded={open === "derma"}
                  className={navLinkCls(open === "derma")}
                >
                  <Droplets aria-hidden className="size-3.5" />
                  Dược mỹ phẩm
                  <ChevronDown
                    aria-hidden
                    className={cx(
                      "size-3.5 transition-transform",
                      open === "derma" ? "rotate-180 text-white/80" : "text-pe-muted",
                    )}
                  />
                </button>
                {open === "derma" && (
                  <div className="absolute left-0 z-30 mt-2 w-72 rounded-t-none rounded-b-card border border-pe-border bg-white p-2 shadow-elevated">
                    <Link
                      href="/medicines?category=D%E1%BB%8B%20%E1%BB%A9ng"
                      onClick={() => setOpen(null)}
                      className={dropdownItemCls()}
                    >
                      Chăm sóc da nhạy cảm &amp; dị ứng
                    </Link>
                    <Link
                      href="/medicines?category=M%E1%BA%AFt%2C%20m%C5%A9i%2C%20h%E1%BB%8Dng"
                      onClick={() => setOpen(null)}
                      className={dropdownItemCls()}
                    >
                      Làm sạch &amp; nước muối sinh lý
                    </Link>
                    <Link
                      href="/medicines?q=N%C6%B0%E1%BB%9Bc%20mu%E1%BB%91i"
                      onClick={() => setOpen(null)}
                      className={dropdownItemCls()}
                    >
                      Chăm sóc họng &amp; răng miệng
                    </Link>
                    <div className="my-1 border-t border-pe-border" />
                    <Link
                      href="/medicines?type=otc"
                      onClick={() => setOpen(null)}
                      className={dropdownItemCls()}
                    >
                      Xem tất cả sản phẩm
                    </Link>
                  </div>
                )}
              </div>

              {/* Thuốc */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => toggle("medicines")}
                  aria-expanded={open === "medicines"}
                  className={navLinkCls(
                    active("/medicines") ||
                      active("/registration-check") ||
                      open === "medicines",
                  )}
                >
                  <Pill aria-hidden className="size-3.5" />
                  Thuốc
                  <ChevronDown
                    aria-hidden
                    className={cx(
                      "size-3.5 transition-transform",
                      active("/medicines") ||
                        active("/registration-check") ||
                        open === "medicines"
                        ? "text-white/80"
                        : "text-pe-muted",
                      open === "medicines" && "rotate-180",
                    )}
                  />
                </button>
                {open === "medicines" && (
                  <div className="absolute left-1/2 z-30 mt-2 w-[440px] -translate-x-1/2 rounded-t-none rounded-b-card border border-pe-border bg-white p-3 shadow-elevated">
                    <div className="mb-2 grid grid-cols-2 gap-1.5 border-b border-pe-border pb-2">
                      <Link
                        href="/medicines?type=otc"
                        onClick={() => setOpen(null)}
                        className={dropdownItemCls()}
                      >
                        Thuốc không kê đơn
                      </Link>
                      <Link
                        href="/medicines?type=rx"
                        onClick={() => setOpen(null)}
                        className={dropdownItemCls()}
                      >
                        Thuốc kê đơn
                      </Link>
                    </div>
                    <div className="grid grid-cols-2 gap-1">
                      {groups.map((group) => (
                        <Link
                          key={group}
                          href={`/medicines?category=${encodeURIComponent(group)}`}
                          onClick={() => setOpen(null)}
                          className={dropdownItemCls()}
                        >
                          {group}
                        </Link>
                      ))}
                    </div>
                    <div className="mt-2 border-t border-pe-border pt-2">
                      <Link
                        href="/registration-check"
                        onClick={() => setOpen(null)}
                        className={dropdownItemCls(active("/registration-check"))}
                      >
                        Kiểm tra số đăng ký (DAV)
                      </Link>
                    </div>
                  </div>
                )}
              </div>

              {/* Chăm sóc cá nhân */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => toggle("personal")}
                  aria-expanded={open === "personal"}
                  className={navLinkCls(
                    active("/cabinet") ||
                      active("/reminders") ||
                      active("/refills") ||
                      active("/travel") ||
                      open === "personal",
                  )}
                >
                  <ShieldCheck aria-hidden className="size-3.5" />
                  Chăm sóc cá nhân
                  <ChevronDown
                    aria-hidden
                    className={cx(
                      "size-3.5 transition-transform",
                      active("/cabinet") ||
                        active("/reminders") ||
                        active("/refills") ||
                        active("/travel") ||
                        open === "personal"
                        ? "text-white/80"
                        : "text-pe-muted",
                      open === "personal" && "rotate-180",
                    )}
                  />
                </button>
                {open === "personal" && (
                  <div className="absolute left-0 z-30 mt-2 w-64 rounded-t-none rounded-b-card border border-pe-border bg-white p-2 shadow-elevated">
                    <Link
                      href="/medicines?category=M%E1%BA%AFt%2C%20m%C5%A9i%2C%20h%E1%BB%8Dng"
                      onClick={() => setOpen(null)}
                      className={dropdownItemCls()}
                    >
                      Vệ sinh mắt, mũi, họng
                    </Link>
                    <Link
                      href="/cabinet"
                      onClick={() => setOpen(null)}
                      className={dropdownItemCls(active("/cabinet"))}
                    >
                      Tủ thuốc gia đình
                    </Link>
                    <Link
                      href="/reminders"
                      onClick={() => setOpen(null)}
                      className={dropdownItemCls(active("/reminders"))}
                    >
                      Lịch nhắc uống thuốc
                    </Link>
                    <Link
                      href="/refills"
                      onClick={() => setOpen(null)}
                      className={dropdownItemCls(active("/refills"))}
                    >
                      Sắp hết &amp; tái khám
                    </Link>
                    <Link
                      href="/travel"
                      onClick={() => setOpen(null)}
                      className={dropdownItemCls(active("/travel"))}
                    >
                      Thuốc mang đi nước ngoài
                    </Link>
                  </div>
                )}
              </div>

              {/* Thiết bị y tế */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => toggle("devices")}
                  aria-expanded={open === "devices"}
                  className={navLinkCls(
                    active("/emergency-card") ||
                      active("/care-circle") ||
                      open === "devices",
                  )}
                >
                  <Thermometer aria-hidden className="size-3.5" />
                  Thiết bị y tế
                  <ChevronDown
                    aria-hidden
                    className={cx(
                      "size-3.5 transition-transform",
                      active("/emergency-card") ||
                        active("/care-circle") ||
                        open === "devices"
                        ? "text-white/80"
                        : "text-pe-muted",
                      open === "devices" && "rotate-180",
                    )}
                  />
                </button>
                {open === "devices" && (
                  <div className="absolute left-0 z-30 mt-2 w-64 rounded-t-none rounded-b-card border border-pe-border bg-white p-2 shadow-elevated">
                    <Link
                      href="/cabinet"
                      onClick={() => setOpen(null)}
                      className={dropdownItemCls(active("/cabinet"))}
                    >
                      Tủ thuốc &amp; sơ cứu
                    </Link>
                    <Link
                      href="/emergency-card"
                      onClick={() => setOpen(null)}
                      className={dropdownItemCls(active("/emergency-card"))}
                    >
                      Thẻ sức khỏe khẩn cấp
                    </Link>
                    <Link
                      href="/care-circle"
                      onClick={() => setOpen(null)}
                      className={dropdownItemCls(active("/care-circle"))}
                    >
                      Người thân &amp; bác sĩ
                    </Link>
                    <Link
                      href="/medicines"
                      onClick={() => setOpen(null)}
                      className={dropdownItemCls()}
                    >
                      Tra cứu danh mục tại quầy
                    </Link>
                  </div>
                )}
              </div>

              {/* Bệnh & Góc sức khỏe */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => toggle("health")}
                  aria-expanded={open === "health"}
                  className={navLinkCls(active("/diseases") || open === "health")}
                >
                  <HeartPulse aria-hidden className="size-3.5" />
                  Bệnh &amp; Góc sức khỏe
                  <ChevronDown
                    aria-hidden
                    className={cx(
                      "size-3.5 transition-transform",
                      active("/diseases") || open === "health"
                        ? "text-white/80"
                        : "text-pe-muted",
                      open === "health" && "rotate-180",
                    )}
                  />
                </button>
                {open === "health" && (
                  <div className="absolute right-0 z-30 mt-2 w-64 rounded-t-none rounded-b-card border border-pe-border bg-white p-2 shadow-elevated">
                    <Link
                      href="/diseases"
                      onClick={() => setOpen(null)}
                      className={dropdownItemCls(active("/diseases"))}
                    >
                      Tra cứu bệnh thường gặp
                    </Link>
                    <button
                      type="button"
                      onClick={() => {
                        setOpen(null);
                        requestOpenConsultation();
                      }}
                      className={cx(dropdownItemCls(), "w-full text-left")}
                    >
                      Tư vấn dược sĩ
                    </button>
                    <div className="my-1 border-t border-pe-border" />
                    <button
                      type="button"
                      onClick={() => {
                        setOpen(null);
                        requestOpenAssistant();
                      }}
                      className={cx(dropdownItemCls(), "w-full text-left")}
                    >
                      <Bot aria-hidden className="size-4 text-pe-teal" />
                      Hỏi đáp triệu chứng cùng AI
                    </button>
                  </div>
                )}
              </div>

              {/* Gửi đơn thuốc (Cyan role per DESIGN.md) */}
              {isUser ? (
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => toggle("rx")}
                    aria-expanded={open === "rx"}
                    className={navLinkCls(
                      active("/submit-prescription") ||
                        active("/prescriptions") ||
                        active("/orders") ||
                        open === "rx",
                      "prescription",
                    )}
                  >
                    <FileUp aria-hidden className="size-3.5" />
                    Gửi đơn thuốc
                    <ChevronDown
                      aria-hidden
                      className={cx(
                        "size-3.5 text-pe-ink/80 transition-transform",
                        open === "rx" && "rotate-180",
                      )}
                    />
                  </button>
                  {open === "rx" && (
                    <div className="absolute right-0 z-30 mt-2 w-52 rounded-t-none rounded-b-card border border-pe-border bg-white p-2 shadow-elevated">
                      <Link
                        href="/submit-prescription"
                        onClick={() => setOpen(null)}
                        className={dropdownItemCls(active("/submit-prescription"))}
                      >
                        Gửi đơn mới
                      </Link>
                      <Link
                        href="/prescriptions"
                        onClick={() => setOpen(null)}
                        className={dropdownItemCls(active("/prescriptions"))}
                      >
                        Ví đơn thuốc
                      </Link>
                      <Link
                        href="/orders"
                        onClick={() => setOpen(null)}
                        className={dropdownItemCls(active("/orders"))}
                      >
                        Đơn của tôi
                      </Link>
                    </div>
                  )}
                </div>
              ) : (
                <Link
                  href="/submit-prescription"
                  aria-current={active("/submit-prescription") ? "page" : undefined}
                  className={navLinkCls(active("/submit-prescription"), "prescription")}
                >
                  <FileUp aria-hidden className="size-3.5" />
                  Gửi đơn thuốc
                </Link>
              )}
            </>
          )}
        </nav>
      </div>

      {/* Menu di động */}
      {open === "mobile" && (
        <nav
          aria-label="Menu trên điện thoại"
          className="absolute inset-x-0 top-full z-30 max-h-[calc(100dvh-64px)] overflow-y-auto border-t border-pe-border bg-white p-4 shadow-elevated lg:hidden"
        >
          {!isStaff && (
            <button
              type="button"
              onClick={() => {
                setOpen(null);
                requestOpenAssistant();
              }}
              className="mb-2 flex min-h-11 w-full items-center gap-3 rounded-field bg-pe-teal-soft px-3 text-sm font-semibold text-pe-teal"
            >
              <Bot aria-hidden className="size-4.5" /> Mở trợ lý hỏi đáp AI
            </button>
          )}

          {MAIN_NAV[account?.role ?? "customer"].map(mobileRow)}
          {!isStaff && mobileRow({ href: "/diseases", label: "Tìm hiểu về bệnh", icon: FileText })}
          {!account && (
            <button
              type="button"
              onClick={() => {
                setOpen(null);
                requestOpenAuth("login");
              }}
              className="flex min-h-11 w-full items-center gap-3 rounded-field px-3 text-left text-sm font-medium text-pe-ink hover:bg-pe-teal-soft"
            >
              <LogIn aria-hidden className="size-4.5 text-pe-teal" strokeWidth={1.75} />
              Đăng nhập
            </button>
          )}
          {!isStaff &&
            MORE_NAV.map((g) => (
              <div key={g.title} className="mt-3 border-t border-pe-border pt-3">
                <p className="px-3 pb-1 text-xs font-semibold text-pe-muted">{g.title}</p>
                {g.items.map(mobileRow)}
              </div>
            ))}
          {account && <div className="mt-3 border-t border-pe-border pt-3">{accountMenu}</div>}
        </nav>
      )}
    </header>
  );
}
