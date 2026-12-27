"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogIn, Plus, ScanLine } from "lucide-react";
import { useStore } from "@/store";
import { maxQty } from "@/store/rules";
import type { Medicine } from "@/types";
import { cx } from "@/lib/utils";

/** Nút mua đúng quy tắc: thuốc kê đơn chỉ thêm được khi có đơn đã duyệt và còn số lượng */
export function BuyButton({ med, className = "" }: { med: Medicine; className?: string }) {
  const { state, cart, addToCart, account, ready } = useStore();
  const pathname = usePathname();
  const max = maxQty(state, med.slug);
  const inCart = cart.find((i) => i.slug === med.slug)?.qty ?? 0;

  if (!account)
    return (
      <Link
        href={`/dang-nhap?tiep=${encodeURIComponent(pathname)}`}
        className={cx("btn btn-outline", !ready && "invisible", className)}
      >
        <LogIn aria-hidden className="size-5" /> Đăng nhập để mua
      </Link>
    );
  // Dược sĩ, bác sĩ, quản trị chỉ xem thông tin thuốc
  if (account.role !== "nguoi-dung") return null;
  if (med.rx && max === 0)
    return (
      <Link href="/gui-don" className={`btn btn-outline ${className}`}>
        <ScanLine aria-hidden className="size-5" /> Gửi đơn để mua
      </Link>
    );
  if (inCart >= max)
    return (
      <Link href="/gio-hang" className={`btn btn-outline ${className}`}>
        Đã đủ, xem giỏ hàng
      </Link>
    );
  return (
    <button onClick={() => addToCart(med.slug)} className={`btn btn-primary ${className}`}>
      <Plus aria-hidden className="size-5" /> Thêm vào giỏ
    </button>
  );
}
