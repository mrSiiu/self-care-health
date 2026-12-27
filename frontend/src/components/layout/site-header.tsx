"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Bot,
  CalendarClock,
  ChevronDown,
  ChevronRight,
  Clock,
  FileText,
  LogIn,
  LogOut,
  MapPin,
  Menu,
  Package,
  Pill,
  RotateCcw,
  ShoppingCart,
  UserPlus,
  UserRound,
  Users,
  X,
} from "@/components/ui/icons";
import { useCallback, useEffect, useRef, useState } from "react";
import { MAIN_NAV, MORE_NAV, ROLES, type NavItem } from "@/config/nav";
import { requestOpenAssistant } from "@/features/assistant/assistant-widget";
import { requestOpenAuth } from "@/features/auth/auth-drawer";
import { requestOpenCart } from "@/features/orders/cart-drawer";
import { BRANCH_CHANGE_EVENT, dispatchBranchChange } from "@/features/home/pharmacy-hub";
import { PHARMACIES } from "@/mocks";
import { useStore } from "@/store";
import { cx } from "@/lib/utils";
import { HeaderSearch, POPULAR_KEYWORDS } from "./header-search";
import { Logo } from "./logo";

type Panel =
  | "branch"
  | "account"
  | "mobile"
  | "lookup"
  | "categories"
  | "rx"
  | "cabinet"
  | "tools"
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
  const isUser = account?.role === "nguoi-dung";
  const isStaff = !!account && account.role !== "nguoi-dung";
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
    ["/", "/quan-tri"].includes(href) ? pathname === href : pathname.startsWith(href);
  const leave = () => {
    signOut();
    setOpen(null);
    router.push("/dang-nhap");
  };
  const selectBranch = (id: string) => {
    setBranchId(id);
    dispatchBranchChange(id);
    setOpen(null);
  };

  const navLinkCls = (isActive?: boolean) =>
    cx(
      "inline-flex h-full items-center gap-1 border-b-2 border-transparent px-1 text-sm font-medium whitespace-nowrap text-pe-ink transition-colors hover:text-pe-teal",
      isActive && "border-pe-teal font-semibold text-pe-teal",
    );

  const dropdownItemCls = (isActive?: boolean) =>
    cx(
      "flex min-h-11 items-center gap-3 rounded-xl px-3 py-2 text-[15px] font-medium text-pe-ink transition-colors hover:bg-pe-teal-soft hover:text-pe-teal",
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
              "shrink-0 rounded-md px-2 py-0.5 text-[11px] font-semibold",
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
        href="/tai-khoan"
        onClick={() => setOpen(null)}
        className={dropdownItemCls(active("/tai-khoan"))}
      >
        <UserRound aria-hidden className="size-4.5 text-pe-teal" /> Thông tin cá nhân
      </Link>

      {isUser ? (
        <>
          <Link
            href="/don-cua-toi"
            onClick={() => setOpen(null)}
            className={dropdownItemCls(active("/don-cua-toi"))}
          >
            <Package aria-hidden className="size-4.5 text-pe-teal" /> Đơn hàng của tôi
          </Link>
          <Link
            href="/tai-khoan#dia-chi"
            onClick={() => setOpen(null)}
            className={dropdownItemCls()}
          >
            <MapPin aria-hidden className="size-4.5 text-pe-teal" /> Sổ địa chỉ nhận hàng
          </Link>
          <Link
            href="/lich-nhac"
            onClick={() => setOpen(null)}
            className={dropdownItemCls(active("/lich-nhac"))}
          >
            <CalendarClock aria-hidden className="size-4.5 text-pe-teal" /> Lịch nhắc uống thuốc
          </Link>
          <Link
            href="/tu-thuoc"
            onClick={() => setOpen(null)}
            className={dropdownItemCls(active("/tu-thuoc"))}
          >
            <Pill aria-hidden className="size-4.5 text-pe-teal" /> Tủ thuốc của tôi
          </Link>
          <Link
            href="/vi-don"
            onClick={() => setOpen(null)}
            className={dropdownItemCls(active("/vi-don"))}
          >
            <FileText aria-hidden className="size-4.5 text-pe-teal" /> Đơn thuốc của tôi
          </Link>
        </>
      ) : (
        MAIN_NAV[account.role]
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
          ))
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
        className="flex min-h-11 w-full items-center gap-3 rounded-xl px-3 py-2 text-left text-[15px] font-medium text-pe-ink transition-colors hover:bg-pe-coral-soft hover:text-pe-danger"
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
      {/* Hàng 1: Thanh tiện ích trên cùng (Logo | Chi nhánh | Tìm kiếm | Tài khoản · Giỏ hàng) + Tìm phổ biến */}
      <div className="relative z-30 border-b border-pe-border bg-white">
        <div className="mx-auto max-w-[1440px] px-4 pt-5 pb-3.5 sm:px-6 lg:pt-6 lg:pb-4">
          <div className="flex items-center justify-between gap-5 lg:gap-7">
          <Logo note="Dữ liệu minh họa" />

          {/* Vạch ngăn và bộ chọn chi nhánh */}
          <span aria-hidden className="hidden h-7 w-px bg-pe-border sm:block" />
          <div className="relative hidden shrink-0 sm:block">
            <p className="text-[11px] leading-4 text-pe-muted">Nhận / giao từ</p>
            <button
              type="button"
              onClick={() => toggle("branch")}
              aria-expanded={open === "branch"}
              className="inline-flex items-center gap-1 text-sm font-semibold text-pe-ink hover:text-pe-teal"
            >
              <span className="max-w-[140px] truncate">{activeBranch.name}</span>
              <ChevronRight
                aria-hidden
                className={cx(
                  "size-4 shrink-0 text-pe-muted transition-transform",
                  open === "branch" && "rotate-90",
                )}
              />
            </button>
            {open === "branch" && (
              <div className="absolute left-0 z-30 mt-3 w-80 rounded-card border border-pe-border bg-white p-2 shadow-elevated">
                <p className="px-3 pt-1.5 pb-1 text-xs font-semibold text-pe-muted">
                  Chọn chi nhánh nhà thuốc (minh họa)
                </p>
                {PHARMACIES.map((p) => {
                  const selected = p.id === activeBranch.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => selectBranch(p.id)}
                      className={cx(
                        "flex w-full items-start gap-2.5 rounded-field px-3 py-2.5 text-left transition-colors hover:bg-pe-teal-soft",
                        selected && "bg-pe-teal-soft",
                      )}
                    >
                      <MapPin aria-hidden className="mt-0.5 size-4 shrink-0 text-pe-teal" />
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-semibold text-pe-ink">{p.name}</span>
                        <span className="block text-xs text-pe-muted">{p.address}</span>
                        <span className="mt-0.5 inline-flex items-center gap-2 text-xs text-pe-muted tabular-nums">
                          <span>{p.distanceKm.toLocaleString("vi-VN")} km</span>
                          <span className="inline-flex items-center gap-1">
                            <Clock aria-hidden className="size-3" /> {p.hours}
                          </span>
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Thanh tìm kiếm toàn cục trên Navbar (desktop) */}
          <div className="hidden min-w-0 flex-1 lg:block">
            <HeaderSearch activeBranchId={activeBranch.id} />
          </div>

          {/* Cụm thao tác bên phải */}
          <div className={cx("ml-auto flex shrink-0 items-center gap-1.5 sm:gap-3", pending)}>
            {/* Tài khoản / Đăng nhập & Đăng ký */}
            {!account ? (
              <div className="flex items-center gap-1.5">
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
                <button
                  type="button"
                  onClick={() => requestOpenAuth("register")}
                  className="hidden min-h-9 items-center gap-1.5 rounded-field border border-pe-teal/30 bg-pe-teal-soft px-3 text-sm font-semibold whitespace-nowrap text-pe-teal transition-colors hover:border-pe-teal hover:bg-pe-teal hover:text-white sm:inline-flex"
                >
                  <UserPlus aria-hidden className="size-4" />
                  Đăng ký
                </button>
              </div>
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
                  <div className="absolute right-0 z-30 mt-3 w-72 rounded-2xl border border-pe-border bg-white p-2 shadow-elevated">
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
                className="relative inline-flex h-10 items-center gap-2 rounded-full bg-pe-teal px-3.5 text-sm font-semibold whitespace-nowrap text-white shadow-card transition-colors hover:bg-pe-teal-hover sm:px-4"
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
                href={`/tra-cuu?q=${encodeURIComponent(kw)}`}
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

      {/* Hàng 2 (dưới cùng): Thanh danh mục & chức năng */}
      <div className="relative z-20 hidden border-b border-pe-border bg-white lg:block">
        <nav
          aria-label="Menu danh mục chính"
          className={cx("mx-auto flex h-11 max-w-[1440px] items-center justify-between gap-4 px-6", pending)}
        >
          {isStaff && account ? (
            MAIN_NAV[account.role].map((item) => (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active(item.href) ? "page" : undefined}
                className={navLinkCls(active(item.href))}
              >
                {item.label}
              </Link>
            ))
          ) : (
            <>
              {/* Tra cứu thuốc */}
              <div className="relative h-full">
                <button
                  type="button"
                  onClick={() => toggle("lookup")}
                  aria-expanded={open === "lookup"}
                  className={navLinkCls(active("/tra-cuu") || active("/kiem-tra-so-dang-ky"))}
                >
                  Tra cứu thuốc
                  <ChevronDown
                    aria-hidden
                    className={cx("size-3.5 text-pe-muted transition-transform", open === "lookup" && "rotate-180")}
                  />
                </button>
                {open === "lookup" && (
                  <div className="absolute left-0 z-30 mt-0.5 w-60 rounded-card border border-pe-border bg-white p-2 shadow-elevated">
                    <Link
                      href="/tra-cuu"
                      onClick={() => setOpen(null)}
                      className={dropdownItemCls(active("/tra-cuu"))}
                    >
                      Tra cứu toàn bộ thuốc
                    </Link>
                    <Link
                      href="/kiem-tra-so-dang-ky"
                      onClick={() => setOpen(null)}
                      className={dropdownItemCls(active("/kiem-tra-so-dang-ky"))}
                    >
                      Kiểm tra số đăng ký
                    </Link>
                  </div>
                )}
              </div>

              {/* Nhóm thuốc */}
              <div className="relative h-full">
                <button
                  type="button"
                  onClick={() => toggle("categories")}
                  aria-expanded={open === "categories"}
                  className={navLinkCls(open === "categories")}
                >
                  Nhóm thuốc
                  <ChevronDown
                    aria-hidden
                    className={cx(
                      "size-3.5 text-pe-muted transition-transform",
                      open === "categories" && "rotate-180",
                    )}
                  />
                </button>
                {open === "categories" && (
                  <div className="absolute left-1/2 z-30 mt-0.5 grid w-[400px] -translate-x-1/2 grid-cols-2 gap-1 rounded-card border border-pe-border bg-white p-3 shadow-elevated">
                    {groups.map((group) => (
                      <Link
                        key={group}
                        href={`/tra-cuu?nhom=${encodeURIComponent(group)}`}
                        onClick={() => setOpen(null)}
                        className={dropdownItemCls()}
                      >
                        {group}
                      </Link>
                    ))}
                  </div>
                )}
              </div>

              {/* Gửi đơn thuốc */}
              {isUser ? (
                <div className="relative h-full">
                  <button
                    type="button"
                    onClick={() => toggle("rx")}
                    aria-expanded={open === "rx"}
                    className={navLinkCls(active("/gui-don") || active("/vi-don") || active("/don-cua-toi"))}
                  >
                    Gửi đơn thuốc
                    <ChevronDown
                      aria-hidden
                      className={cx("size-3.5 text-pe-muted transition-transform", open === "rx" && "rotate-180")}
                    />
                  </button>
                  {open === "rx" && (
                    <div className="absolute left-0 z-30 mt-0.5 w-52 rounded-card border border-pe-border bg-white p-2 shadow-elevated">
                      <Link href="/gui-don" onClick={() => setOpen(null)} className={dropdownItemCls(active("/gui-don"))}>
                        Gửi đơn mới
                      </Link>
                      <Link href="/vi-don" onClick={() => setOpen(null)} className={dropdownItemCls(active("/vi-don"))}>
                        Ví đơn thuốc
                      </Link>
                      <Link
                        href="/don-cua-toi"
                        onClick={() => setOpen(null)}
                        className={dropdownItemCls(active("/don-cua-toi"))}
                      >
                        Đơn của tôi
                      </Link>
                    </div>
                  )}
                </div>
              ) : (
                <Link
                  href="/gui-don"
                  aria-current={active("/gui-don") ? "page" : undefined}
                  className={navLinkCls(active("/gui-don"))}
                >
                  Gửi đơn thuốc
                </Link>
              )}

              {/* Tư vấn dược sĩ */}
              <Link
                href="/tu-van"
                aria-current={active("/tu-van") ? "page" : undefined}
                className={navLinkCls(active("/tu-van"))}
              >
                Tư vấn dược sĩ
              </Link>

              {/* Tìm hiểu về bệnh */}
              <Link
                href="/benh"
                aria-current={active("/benh") ? "page" : undefined}
                className={navLinkCls(active("/benh"))}
              >
                Bệnh
              </Link>

              {/* Tủ thuốc & Lịch nhắc */}
              <div className="relative h-full">
                <button
                  type="button"
                  onClick={() => toggle("cabinet")}
                  aria-expanded={open === "cabinet"}
                  className={navLinkCls(
                    active("/tong-quan") || active("/tu-thuoc") || active("/lich-nhac") || active("/sap-het"),
                  )}
                >
                  Tủ thuốc & Lịch nhắc
                  <ChevronDown
                    aria-hidden
                    className={cx("size-3.5 text-pe-muted transition-transform", open === "cabinet" && "rotate-180")}
                  />
                </button>
                {open === "cabinet" && (
                  <div className="absolute left-0 z-30 mt-0.5 w-56 rounded-card border border-pe-border bg-white p-2 shadow-elevated">
                    <Link
                      href="/tong-quan"
                      onClick={() => setOpen(null)}
                      className={dropdownItemCls(active("/tong-quan"))}
                    >
                      Tổng quan
                    </Link>
                    <Link
                      href="/tu-thuoc"
                      onClick={() => setOpen(null)}
                      className={dropdownItemCls(active("/tu-thuoc"))}
                    >
                      Tủ thuốc
                    </Link>
                    <Link
                      href="/lich-nhac"
                      onClick={() => setOpen(null)}
                      className={dropdownItemCls(active("/lich-nhac"))}
                    >
                      Lịch nhắc
                    </Link>
                    <Link
                      href="/sap-het"
                      onClick={() => setOpen(null)}
                      className={dropdownItemCls(active("/sap-het"))}
                    >
                      Sắp hết & tái khám
                    </Link>
                  </div>
                )}
              </div>

              {/* Tiện ích xa nhà */}
              <div className="relative h-full">
                <button
                  type="button"
                  onClick={() => toggle("tools")}
                  aria-expanded={open === "tools"}
                  className={navLinkCls(
                    active("/mang-di-nuoc-ngoai") || active("/the-khan-cap") || active("/theo-doi"),
                  )}
                >
                  Tiện ích xa nhà
                  <ChevronDown
                    aria-hidden
                    className={cx("size-3.5 text-pe-muted transition-transform", open === "tools" && "rotate-180")}
                  />
                </button>
                {open === "tools" && (
                  <div className="absolute right-0 z-30 mt-0.5 w-60 rounded-card border border-pe-border bg-white p-2 shadow-elevated">
                    <Link
                      href="/mang-di-nuoc-ngoai"
                      onClick={() => setOpen(null)}
                      className={dropdownItemCls(active("/mang-di-nuoc-ngoai"))}
                    >
                      Thuốc mang đi nước ngoài
                    </Link>
                    <Link
                      href="/the-khan-cap"
                      onClick={() => setOpen(null)}
                      className={dropdownItemCls(active("/the-khan-cap"))}
                    >
                      Thẻ sức khỏe khẩn cấp
                    </Link>
                    <Link
                      href="/theo-doi"
                      onClick={() => setOpen(null)}
                      className={dropdownItemCls(active("/theo-doi"))}
                    >
                      Người thân & bác sĩ
                    </Link>
                  </div>
                )}
              </div>

              {/* Hỏi đáp AI (tương ứng AskEasy) */}
              <button
                type="button"
                onClick={() => {
                  setOpen(null);
                  requestOpenAssistant();
                }}
                className={navLinkCls(false)}
              >
                Hỏi đáp AI
              </button>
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
          {/* Bộ chọn chi nhánh trên mobile */}
          <div className="mb-3 rounded-field border border-pe-border bg-pe-surface p-3 sm:hidden">
            <label htmlFor="mobile-branch-select" className="block text-xs font-semibold text-pe-muted">
              Chi nhánh nhận / giao
            </label>
            <select
              id="mobile-branch-select"
              value={branchId}
              onChange={(e) => selectBranch(e.target.value)}
              className="mt-1 w-full rounded-field border border-pe-border-strong bg-white px-2.5 py-2 text-sm font-medium text-pe-ink"
            >
              {PHARMACIES.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.distanceKm.toLocaleString("vi-VN")} km)
                </option>
              ))}
            </select>
          </div>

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

          {MAIN_NAV[account?.role ?? "nguoi-dung"].map(mobileRow)}
          {!isStaff && mobileRow({ href: "/benh", label: "Tìm hiểu về bệnh", icon: FileText })}
          {!account && (
            <>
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
              <button
                type="button"
                onClick={() => {
                  setOpen(null);
                  requestOpenAuth("register");
                }}
                className="flex min-h-11 w-full items-center gap-3 rounded-field px-3 text-left text-sm font-medium text-pe-ink hover:bg-pe-teal-soft"
              >
                <UserPlus aria-hidden className="size-4.5 text-pe-teal" strokeWidth={1.75} />
                Đăng ký tài khoản
              </button>
            </>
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
