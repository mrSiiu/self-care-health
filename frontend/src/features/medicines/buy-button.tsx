"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CalendarX2,
  LogIn,
  MessageCircle,
  Minus,
  Plus,
  ScanLine,
  ShoppingCart,
  Store,
} from "@/components/ui/icons";
import { requestOpenAuth } from "@/features/auth/auth-drawer";
import { requestOpenCart } from "@/features/orders/cart-drawer";
import { useStore } from "@/store";
import { PURCHASE_LABEL, canBuy, maxQty, purchaseAction } from "@/store/rules";
import type { Medicine } from "@/types";
import { cx } from "@/lib/utils";

/** Chỉ hiển thị kết quả của `purchaseAction`, không tự xét quy tắc mua */
export function BuyButton({ med, className = "" }: { med: Medicine; className?: string }) {
  const { state, cart, addToCart, setQty, account, ready } = useStore();
  const router = useRouter();
  // Dược sĩ, bác sĩ, quản trị chỉ xem thông tin thuốc
  if (account && account.role !== "nguoi-dung") return null;

  const action = purchaseAction(state, med.slug, !!account);
  const label = PURCHASE_LABEL[action];
  const inCart = cart.find((i) => i.slug === med.slug)?.qty ?? 0;
  const max = maxQty(state, med.slug);

  if (canBuy(action) && inCart > 0) {
    return (
      <div className={cx("flex items-center gap-2", className.includes("mt-auto") && "mt-auto", className.includes("w-full") && "w-full")}>
        <div className="inline-flex h-10 shrink-0 items-center rounded-full border border-pe-border-strong bg-white">
          <button
            type="button"
            aria-label={`Bớt ${med.name}`}
            onClick={() => setQty(med.slug, inCart - 1)}
            className="grid size-9 place-items-center rounded-l-full text-pe-ink transition-colors hover:bg-pe-teal-soft"
          >
            <Minus aria-hidden className="size-3.5" />
          </button>
          <span className="min-w-7 text-center text-sm font-bold text-pe-ink tabular-nums">
            {inCart}
          </span>
          <button
            type="button"
            aria-label={`Thêm ${med.name}`}
            disabled={inCart >= max}
            onClick={() => setQty(med.slug, inCart + 1)}
            className="grid size-9 place-items-center rounded-r-full text-pe-ink transition-colors hover:bg-pe-teal-soft disabled:opacity-35"
          >
            <Plus aria-hidden className="size-3.5" />
          </button>
        </div>
        <button
          type="button"
          onClick={requestOpenCart}
          className="btn btn-primary h-10 min-w-0 flex-1 justify-center rounded-full px-3 text-xs font-bold whitespace-nowrap sm:text-sm"
        >
          <ShoppingCart aria-hidden className="size-4" />
          Xem giỏ
        </button>
      </div>
    );
  }

  switch (action) {
    case "DANG_NHAP":
      return (
        <button
          type="button"
          onClick={() => requestOpenAuth("login")}
          className={cx("btn btn-outline", !ready && "invisible", className)}
        >
          <LogIn aria-hidden className="size-4.5" /> {label}
        </button>
      );
    case "GUI_DON":
      return (
        <Link href="/gui-don" className={cx("btn btn-outline", className)}>
          <ScanLine aria-hidden className="size-4.5" /> {label}
        </Link>
      );
    case "GAP_DUOC_SI":
      return (
        <Link href="/tu-van" className={cx("btn btn-outline", className)}>
          <MessageCircle aria-hidden className="size-4.5" /> {label}
        </Link>
      );
    case "DON_HET_HAN":
      return (
        <Link href="/sap-het#tai-kham" className={cx("btn btn-outline", className)}>
          <CalendarX2 aria-hidden className="size-4.5" /> {label}
        </Link>
      );
    case "GIU_TAI_NHA_THUOC":
      return (
        <button
          type="button"
          onClick={() => {
            if (addToCart(med.slug)) router.push("/gio-hang");
          }}
          className={cx("btn btn-primary", className)}
        >
          <Store aria-hidden className="size-4.5" /> {label}
        </button>
      );
    case "THEM_VAO_GIO":
      return (
        <button
          type="button"
          onClick={() => {
            if (addToCart(med.slug)) requestOpenCart();
          }}
          className={cx("btn btn-primary", className)}
        >
          <Plus aria-hidden className="size-4.5" /> {label}
        </button>
      );
  }
}
