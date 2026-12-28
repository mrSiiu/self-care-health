"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Minus, Plus, ShoppingCart } from "@/components/ui/icons";
import { requestOpenAuth } from "@/features/auth/auth-drawer";
import { requestOpenConsultation } from "@/features/consultation/consultation-widget";
import { requestOpenCart } from "@/features/orders/cart-drawer";
import { useStore } from "@/store";
import { PURCHASE_LABEL, canBuy, maxQty, purchaseAction } from "@/store/rules";
import type { Medicine } from "@/types";
import { cx } from "@/lib/utils";

/** Displays a uniform "Chọn mua" button while enforcing `purchaseAction` rules (L1/L2) */
export function BuyButton({ med, className = "" }: { med: Medicine; className?: string }) {
  const { state, cart, addToCart, setQty, account, ready } = useStore();
  const router = useRouter();
  // Staff roles (pharmacist, doctor, admin) only view medicine information
  if (account && account.role !== "customer") return null;

  const action = purchaseAction(state, med.slug, !!account);
  const label = PURCHASE_LABEL[action];
  const inCart = cart.find((i) => i.slug === med.slug)?.qty ?? 0;
  const max = maxQty(state, med.slug);

  if (canBuy(action) && inCart > 0) {
    return (
      <div
        className={cx(
          "flex items-center gap-2",
          className.includes("mt-auto") && "mt-auto",
          className.includes("w-full") && "w-full",
        )}
      >
        <div className="inline-flex h-10 shrink-0 items-center rounded-full border border-pe-border-strong bg-white">
          <button
            type="button"
            aria-label={`Bớt ${med.name}`}
            onClick={() => setQty(med.slug, inCart - 1)}
            className="grid size-10 place-items-center rounded-l-full text-pe-ink transition-colors hover:bg-pe-teal-soft"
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
            className="grid size-10 place-items-center rounded-r-full text-pe-ink transition-colors hover:bg-pe-teal-soft disabled:opacity-35"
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
    case "SIGN_IN":
      return (
        <button
          type="button"
          title={label}
          onClick={() => requestOpenAuth("login")}
          className={cx("btn btn-primary", !ready && "invisible", className)}
        >
          Chọn mua
        </button>
      );
    case "SUBMIT_PRESCRIPTION":
      return (
        <Link href="/submit-prescription" title={label} className={cx("btn btn-prescription", className)}>
          Chọn mua
        </Link>
      );
    case "CONSULT_PHARMACIST":
      return (
        <button
          type="button"
          title={label}
          onClick={requestOpenConsultation}
          className={cx("btn btn-primary", className)}
        >
          Chọn mua
        </button>
      );
    case "PRESCRIPTION_EXPIRED":
      return (
        <Link href="/refills#tai-kham" title={label} className={cx("btn btn-primary", className)}>
          Chọn mua
        </Link>
      );
    case "PICKUP_AT_PHARMACY":
      return (
        <button
          type="button"
          title={label}
          onClick={() => {
            if (addToCart(med.slug)) router.push("/cart");
          }}
          className={cx("btn btn-primary", className)}
        >
          Chọn mua
        </button>
      );
    case "ADD_TO_CART":
      return (
        <button
          type="button"
          title={label}
          onClick={() => {
            if (addToCart(med.slug)) requestOpenCart();
          }}
          className={cx("btn btn-primary", className)}
        >
          Chọn mua
        </button>
      );
  }
}
