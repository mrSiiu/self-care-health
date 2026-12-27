"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ChevronDown, LogIn, LogOut, Menu, RotateCcw, ShoppingBag, UserRound, Users, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { GUEST_NAV, MAIN_NAV, MORE_NAV, ROLES, type NavItem } from "@/config/nav";
import { useStore } from "@/store";
import { cx } from "@/lib/utils";
import { Logo } from "./logo";

type Panel = "more" | "account" | "mobile" | null;

export function SiteHeader() {
  const { account, ready, signOut, reset, cart } = useStore();
  const pathname = usePathname();
  const router = useRouter();
  // Menu gắn với trang đang mở, nên tự đóng khi chuyển trang
  const [panel, setPanel] = useState<{ name: Panel; path: string }>({ name: null, path: pathname });
  const open = panel.path === pathname ? panel.name : null;
  const setOpen = useCallback((name: Panel) => setPanel({ name, path: pathname }), [pathname]);
  const ref = useRef<HTMLElement>(null);
  const count = cart.reduce((n, i) => n + i.qty, 0);
  const isUser = account?.role === "nguoi-dung";
  const nav = account ? MAIN_NAV[account.role] : GUEST_NAV;
  // Chưa đọc xong phiên đăng nhập thì giữ chỗ, tránh nháy menu khách
  const pending = !ready && "invisible";

  useEffect(() => {
    if (!open) return;
    const close = (e: Event) => {
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !ref.current?.contains(e.target as Node))
        setOpen(null);
    };
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("keydown", close);
    };
  }, [open, setOpen]);

  const toggle = (p: Panel) => setOpen(open === p ? null : p);
  const active = (href: string) =>
    ["/", "/quan-tri"].includes(href) ? pathname === href : pathname.startsWith(href);
  const leave = () => {
    signOut();
    setOpen(null);
    router.push("/dang-nhap");
  };

  const row = ({ href, label, icon: Icon }: NavItem) => (
    <Link
      key={href}
      href={href}
      aria-current={active(href) ? "page" : undefined}
      onClick={() => setOpen(null)}
      className={cx(
        "flex min-h-11 items-center gap-3 rounded-field px-3 font-medium hover:bg-brand-mist",
        active(href) && "bg-brand-mist text-brand-teal",
      )}
    >
      <Icon aria-hidden className="size-5 text-brand-teal" strokeWidth={1.75} />
      {label}
    </Link>
  );

  const item =
    "flex min-h-11 w-full items-center gap-3 rounded-field px-3 text-left font-medium hover:bg-brand-mist";
  const accountMenu = account && (
    <>
      <div className="mb-2 border-b border-brand-line px-3 pb-3">
        <p className="font-semibold">{account.name}</p>
        <p className="text-sm break-words text-brand-muted">
          {ROLES[account.role].label}, {account.email}
        </p>
      </div>
      <Link href="/dang-nhap" onClick={() => setOpen(null)} className={item}>
        <Users aria-hidden className="size-5 text-brand-teal" strokeWidth={1.75} /> Đổi tài khoản
      </Link>
      <button
        onClick={() => {
          reset();
          setOpen(null);
        }}
        className={item}
      >
        <RotateCcw aria-hidden className="size-5 text-brand-teal" strokeWidth={1.75} /> Khôi phục dữ liệu mẫu
      </button>
      <button onClick={leave} className={item}>
        <LogOut aria-hidden className="size-5 text-brand-teal" strokeWidth={1.75} /> Đăng xuất
      </button>
    </>
  );

  return (
    <header ref={ref} className="no-print sticky top-0 z-40 border-b border-brand-line bg-white">
      <div className="mx-auto flex h-[72px] max-w-7xl items-center gap-3 px-4 sm:px-6">
        <Logo note="Dữ liệu minh họa" />
        <span className="hidden rounded-md bg-brand-peach px-2 py-1 text-sm leading-5 whitespace-nowrap text-[#7a2d1c] xl:block">
          Dữ liệu minh họa
        </span>

        <nav aria-label="Menu chính" className={cx("ml-auto hidden items-center gap-0.5 lg:flex", pending)}>
          {nav.map((i) => (
            <Link
              key={i.href}
              href={i.href}
              aria-current={active(i.href) ? "page" : undefined}
              className={cx(
                "rounded-field px-3 py-2 font-medium whitespace-nowrap hover:bg-brand-mist",
                active(i.href) && "bg-brand-mist text-brand-teal",
              )}
            >
              {i.label}
            </Link>
          ))}
          {isUser && (
            <div className="relative">
              <button
                onClick={() => toggle("more")}
                aria-expanded={open === "more"}
                className="flex items-center gap-1 rounded-field px-3 py-2 font-medium hover:bg-brand-mist"
              >
                Thêm{" "}
                <ChevronDown
                  aria-hidden
                  className={cx("size-4 transition-transform", open === "more" && "rotate-180")}
                />
              </button>
              {open === "more" && (
                <div className="absolute right-0 mt-3 grid w-[600px] grid-cols-2 gap-4 rounded-card border border-brand-line bg-white p-4 shadow-soft">
                  {MORE_NAV.map((g) => (
                    <div key={g.title}>
                      <p className="px-3 pb-1 text-sm text-brand-muted">{g.title}</p>
                      {g.items.map(row)}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </nav>

        <div className={cx("ml-auto flex items-center gap-1 lg:ml-2", pending)}>
          {isUser && (
            <Link
              href="/gio-hang"
              aria-label={`Giỏ hàng, ${count} sản phẩm`}
              className="relative grid size-11 place-items-center rounded-field text-brand-teal hover:bg-brand-mist"
            >
              <ShoppingBag aria-hidden className="size-6" strokeWidth={1.75} />
              {count > 0 && (
                <span className="absolute top-0.5 right-0 grid h-5 min-w-5 place-items-center rounded-full bg-brand-coral-dark px-1 text-xs font-bold text-white">
                  {count}
                </span>
              )}
            </Link>
          )}
          {!account && (
            <Link
              href="/dang-nhap"
              aria-label="Đăng nhập"
              className="btn btn-teal w-11 !px-0 sm:w-auto sm:!px-4"
            >
              <LogIn aria-hidden className="size-5" /> <span className="hidden sm:inline">Đăng nhập</span>
            </Link>
          )}
          {account && (
            <div className="relative hidden lg:block">
              <button
                onClick={() => toggle("account")}
                aria-expanded={open === "account"}
                className="flex min-h-11 items-center gap-2 rounded-field border border-brand-teal px-3 font-semibold whitespace-nowrap text-brand-teal hover:bg-brand-mist"
              >
                <UserRound aria-hidden className="size-5" strokeWidth={1.75} />
                <span className="sr-only">Tài khoản:</span> {ROLES[account.role].label}
              </button>
              {open === "account" && (
                <div className="absolute right-0 mt-3 w-72 rounded-card border border-brand-line bg-white p-3 shadow-soft">
                  {accountMenu}
                </div>
              )}
            </div>
          )}
          <button
            onClick={() => toggle("mobile")}
            aria-expanded={open === "mobile"}
            aria-label={open === "mobile" ? "Đóng menu" : "Mở menu"}
            className="grid size-11 place-items-center rounded-field text-brand-teal hover:bg-brand-mist lg:hidden"
          >
            {open === "mobile" ? <X aria-hidden /> : <Menu aria-hidden />}
          </button>
        </div>
      </div>

      {open === "mobile" && (
        <nav
          aria-label="Menu trên điện thoại"
          className="absolute inset-x-0 top-full max-h-[calc(100dvh-72px)] overflow-y-auto border-t border-brand-line bg-white p-4 shadow-soft lg:hidden"
        >
          {nav.map(row)}
          {!account && row({ href: "/dang-nhap", label: "Đăng nhập", icon: LogIn })}
          {isUser &&
            MORE_NAV.map((g) => (
              <div key={g.title} className="mt-3 border-t border-brand-line pt-3">
                <p className="px-3 pb-1 text-sm text-brand-muted">{g.title}</p>
                {g.items.map(row)}
              </div>
            ))}
          {account && <div className="mt-3 border-t border-brand-line pt-3">{accountMenu}</div>}
        </nav>
      )}
    </header>
  );
}
