"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ResourceStatus } from "@/components/layout/resource-status";
import { requestOpenAuth } from "@/features/auth/auth-drawer";
import { useFocusTrap } from "@/lib/use-focus-trap";
import { money } from "@/lib/utils";
import { useStore } from "@/store";

const OPEN_CART = "pharmacy:open-cart";
export function requestOpenCart() {
  window.dispatchEvent(new Event(OPEN_CART));
}

export function CartDrawer() {
  const { account, cart } = useStore();
  const reload = cart.reload;
  const role = account?.role;
  const [open, setOpen] = useState(false);
  const dialog = useRef<HTMLDivElement>(null);
  useFocusTrap(dialog, open && account?.role === "customer");
  useEffect(() => {
    const show = () => {
      if (!role) {
        requestOpenAuth("login");
        return;
      }
      if (role !== "customer") return;
      reload();
      setOpen(true);
    };
    window.addEventListener(OPEN_CART, show);
    return () => window.removeEventListener(OPEN_CART, show);
  }, [role, reload]);

  if (!open || account?.role !== "customer") return null;
  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/40" onClick={() => setOpen(false)}>
      <div
        ref={dialog}
        role="dialog"
        aria-label="Giỏ thuốc"
        aria-modal="true"
        onClick={(event) => event.stopPropagation()}
        onKeyDown={(event) => {
          if (event.key === "Escape") setOpen(false);
        }}
        className="h-full w-full max-w-lg space-y-4 overflow-auto bg-white p-5"
      >
        <header className="flex items-center justify-between">
          <h2 className="text-xl font-bold">Giỏ thuốc</h2>
          <button className="btn btn-outline" onClick={() => setOpen(false)}>
            Đóng
          </button>
        </header>
        <ResourceStatus {...cart} />
        {cart.data?.checkoutGroups.length === 0 && <p>Giỏ mua hàng đang trống.</p>}
        {cart.data?.checkoutGroups.map((group) => (
          <section className="rounded-card border border-pe-border p-3" key={JSON.stringify(group.key)}>
            <ul>
              {group.lines.map((line) => (
                <li key={line.lineId}>
                  {line.name} × {line.quantity}
                  {!line.eligible && " · Cần xem lại"}
                </li>
              ))}
            </ul>
            <p className="font-semibold">{money(group.total)}</p>
          </section>
        ))}
        {!!cart.data?.pendingPrescriptions.length && (
          <p>{cart.data.pendingPrescriptions.length} đơn thuốc đang xử lý</p>
        )}
        {!!cart.data?.assistedOffers.length && (
          <p>{cart.data.assistedOffers.length} dòng có thể giữ tại quầy</p>
        )}
        <Link href="/cart" className="btn btn-primary" onClick={() => setOpen(false)}>
          Mở giỏ hàng
        </Link>
      </div>
    </div>
  );
}
