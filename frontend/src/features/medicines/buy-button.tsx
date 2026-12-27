"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { CalendarX2, LogIn, MessageCircle, Plus, ScanLine, Store } from "lucide-react";
import { useStore } from "@/store";
import { PURCHASE_LABEL, canBuy, maxQty, purchaseAction } from "@/store/rules";
import type { Medicine } from "@/types";
import { cx } from "@/lib/utils";

/** Chỉ hiển thị kết quả của `purchaseAction`, không tự xét quy tắc mua */
export function BuyButton({ med, className = "" }: { med: Medicine; className?: string }) {
  const { state, cart, addToCart, account, ready } = useStore();
  const pathname = usePathname();
  const router = useRouter();
  // Dược sĩ, bác sĩ, quản trị chỉ xem thông tin thuốc
  if (account && account.role !== "nguoi-dung") return null;

  const action = purchaseAction(state, med.slug, !!account);
  const label = PURCHASE_LABEL[action];
  const inCart = cart.find((i) => i.slug === med.slug)?.qty ?? 0;

  if (canBuy(action) && inCart >= maxQty(state, med.slug))
    return (
      <Link href="/gio-hang" className={cx("btn btn-outline", className)}>
        Đã đủ, xem giỏ hàng
      </Link>
    );

  switch (action) {
    case "DANG_NHAP":
      return (
        <Link
          href={`/dang-nhap?tiep=${encodeURIComponent(pathname)}`}
          className={cx("btn btn-outline", !ready && "invisible", className)}
        >
          <LogIn aria-hidden className="size-5" /> {label}
        </Link>
      );
    case "GUI_DON":
      return (
        <Link href="/gui-don" className={cx("btn btn-outline", className)}>
          <ScanLine aria-hidden className="size-5" /> {label}
        </Link>
      );
    case "GAP_DUOC_SI":
      return (
        <Link href="/tu-van" className={cx("btn btn-outline", className)}>
          <MessageCircle aria-hidden className="size-5" /> {label}
        </Link>
      );
    case "DON_HET_HAN":
      return (
        <Link href="/sap-het#tai-kham" className={cx("btn btn-outline", className)}>
          <CalendarX2 aria-hidden className="size-5" /> {label}
        </Link>
      );
    case "GIU_TAI_NHA_THUOC":
      return (
        <button
          onClick={() => {
            if (addToCart(med.slug)) router.push("/gio-hang");
          }}
          className={cx("btn btn-primary", className)}
        >
          <Store aria-hidden className="size-5" /> {label}
        </button>
      );
    case "THEM_VAO_GIO":
      return (
        <button onClick={() => addToCart(med.slug)} className={cx("btn btn-primary", className)}>
          <Plus aria-hidden className="size-5" /> {label}
        </button>
      );
  }
}
