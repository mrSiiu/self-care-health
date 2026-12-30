import { daysBetween } from "@/lib/utils";
import { DEMO_TODAY, getMedicine } from "@/mocks";
import type { CartItem, Order, Prescription } from "@/types";
import type { AppState } from "./state";

/**
 * Purchase eligibility rules (L1, L2). Buy buttons, cart, and checkout all go through this module.
 * When connected to the backend API, replace `purchaseAction` with the server-returned action.
 */
type Source = Pick<AppState, "prescriptions" | "orders">;

export type PurchaseAction =
  | "SIGN_IN"
  | "SUBMIT_PRESCRIPTION"
  | "PICKUP_AT_PHARMACY"
  | "CONSULT_PHARMACIST"
  | "ADD_TO_CART"
  | "PRESCRIPTION_EXPIRED";

/** User-facing labels matching the "Buy button" matrix in docs/thiet-ke.md */
export const PURCHASE_LABEL: Record<PurchaseAction, string> = {
  SIGN_IN: "Đăng nhập để gửi đơn",
  SUBMIT_PRESCRIPTION: "Gửi đơn thuốc",
  PICKUP_AT_PHARMACY: "Giữ tại nhà thuốc",
  CONSULT_PHARMACIST: "Gặp dược sĩ",
  ADD_TO_CART: "Thêm vào giỏ",
  PRESCRIPTION_EXPIRED: "Đơn hết hạn, cần đi khám lại",
};

/** Doctor prescriptions remain valid for Rx purchases until the end of day 5 after issue */
export const RX_VALID_DAYS = 5;
export const isExpired = (p: Prescription) => daysBetween(p.date, DEMO_TODAY) > RX_VALID_DAYS;

/** Approved prescriptions containing this medicine. Pharmacist notes never unlock Rx items (L2). */
const approvedFor = (s: Source, slug: string) =>
  s.prescriptions.filter(
    (p) =>
      p.mine &&
      p.status === "approved" &&
      (p.kind === "doctor_prescription" || !getMedicine(slug)?.rx) &&
      p.lines.some((l) => l.slug === slug),
  );

/** Remaining purchasable packs per prescription: approved units minus already-ordered packs */
export function packsByPrescription(s: Source, slug: string) {
  const med = getMedicine(slug);
  if (!med) return [];
  return approvedFor(s, slug)
    .filter((p) => !med.rx || !isExpired(p))
    .map((p) => {
      const units = p.lines.filter((l) => l.slug === slug).reduce((n, l) => n + l.qty, 0);
      const ordered = s.orders
        .filter((o) => o.prescriptionId === p.id && o.status !== "cancelled")
        .flatMap((o) => o.items)
        .filter((i) => i.slug === slug)
        .reduce((n, i) => n + i.qty, 0);
      return { prescriptionId: p.id, left: Math.ceil(units / med.packCount) - ordered };
    })
    .filter((x) => x.left > 0);
}

export const maxQty = (s: Source, slug: string) =>
  packsByPrescription(s, slug).reduce((n, x) => n + x.left, 0);

/** Single source of truth deciding what purchase action is allowed for a medicine */
export function purchaseAction(s: Source, slug: string, loggedIn: boolean): PurchaseAction {
  if (!loggedIn) return "SIGN_IN";
  const canBuyNow = maxQty(s, slug) > 0;
  if (!getMedicine(slug)?.rx) return canBuyNow ? "ADD_TO_CART" : "CONSULT_PHARMACIST";
  if (canBuyNow) return "PICKUP_AT_PHARMACY";
  const approved = approvedFor(s, slug);
  return approved.length > 0 && approved.every(isExpired)
    ? "PRESCRIPTION_EXPIRED"
    : "SUBMIT_PRESCRIPTION";
}

export const canBuy = (action: PurchaseAction) =>
  action === "ADD_TO_CART" || action === "PICKUP_AT_PHARMACY";

/** Cart state after adding one pack. Leaves cart unchanged if purchase is not permitted. */
export function addItem(s: Source & Pick<AppState, "cart">, slug: string): CartItem[] {
  if (!canBuy(purchaseAction(s, slug, true))) return s.cart;
  const cur = s.cart.find((i) => i.slug === slug)?.qty ?? 0;
  const qty = Math.min(cur + 1, maxQty(s, slug));
  return cur ? s.cart.map((i) => (i.slug === slug ? { ...i, qty } : i)) : [...s.cart, { slug, qty }];
}

/** Reason a cart line cannot be ordered, or null when valid. Re-checked against current prescriptions. */
export function cartProblem(s: Source, item: CartItem): string | null {
  if (!Number.isInteger(item.qty) || item.qty < 1) return "Số lượng không hợp lệ.";
  switch (purchaseAction(s, item.slug, true)) {
    case "CONSULT_PHARMACIST":
      return "Thuốc này chưa được dược sĩ duyệt.";
    case "SUBMIT_PRESCRIPTION":
      return "Chưa có đơn bác sĩ đã duyệt, hoặc đơn đã mua đủ số lượng.";
    case "PRESCRIPTION_EXPIRED":
      return `Đơn đã quá ${RX_VALID_DAYS} ngày kể từ ngày kê. Bạn cần đi khám lại.`;
  }
  const max = maxQty(s, item.slug);
  return item.qty > max ? `Đơn đã duyệt chỉ còn mua được ${max}. Hãy giảm số lượng.` : null;
}

/**
 * Builds orders from the cart, skipping invalid items. Each order links to one prescription.
 * Prescription-only items are only allowed with "pickup" (collect and pay at the pharmacy).
 */
export function buildOrders(
  s: Source & Pick<AppState, "cart">,
  method: Order["method"],
  place: string,
): { orders: Order[]; cart: CartItem[] } {
  const items = s.cart.filter(
    (i) => getMedicine(i.slug)?.rx === (method === "pickup") && cartProblem(s, i) === null,
  );
  const groups = new Map<string, CartItem[]>();
  for (const { slug, qty } of items) {
    let need = qty;
    for (const { prescriptionId, left } of packsByPrescription(s, slug)) {
      const take = Math.min(need, left);
      if (take < 1) break;
      groups.set(prescriptionId, [...(groups.get(prescriptionId) ?? []), { slug, qty: take }]);
      need -= take;
    }
  }
  const last = Math.max(0, ...s.orders.map((o) => Number(o.id.slice(3))));
  const orders = [...groups].map(([prescriptionId, list], n): Order => ({
    id: `DH-${last + 1 + n}`,
    prescriptionId,
    createdAt: DEMO_TODAY,
    method,
    place,
    items: list,
    status: "preparing",
  }));
  return { orders, cart: s.cart.filter((i) => !items.includes(i)) };
}
