import { daysBetween } from "@/lib/utils";
import { DEMO_TODAY, getMedicine } from "@/mocks";
import type { CartItem, Order, Prescription } from "@/types";
import type { AppState } from "./state";

/**
 * Quy tắc mua thuốc (L1, L2). Nút mua, giỏ hàng và bước đặt hàng đều đi qua tệp này.
 * Khi nối API, thay `purchaseAction` bằng trường `purchaseAction` do backend trả về.
 */
type Source = Pick<AppState, "prescriptions" | "orders">;

export type PurchaseAction =
  "DANG_NHAP" | "GUI_DON" | "GIU_TAI_NHA_THUOC" | "GAP_DUOC_SI" | "THEM_VAO_GIO" | "DON_HET_HAN";

/** Nhãn đúng theo bảng "Nút mua" trong docs/thiet-ke.md */
export const PURCHASE_LABEL: Record<PurchaseAction, string> = {
  DANG_NHAP: "Đăng nhập để gửi đơn",
  GUI_DON: "Gửi đơn thuốc",
  GIU_TAI_NHA_THUOC: "Giữ tại nhà thuốc",
  GAP_DUOC_SI: "Gặp dược sĩ",
  THEM_VAO_GIO: "Thêm vào giỏ",
  DON_HET_HAN: "Đơn hết hạn, cần đi khám lại",
};

/** Đơn bác sĩ dùng mua thuốc kê đơn được đến hết ngày thứ 5 sau ngày kê */
export const RX_VALID_DAYS = 5;
export const isExpired = (p: Prescription) => daysBetween(p.date, DEMO_TODAY) > RX_VALID_DAYS;

/** Đơn đã duyệt có thuốc này. Phiếu dược sĩ không bao giờ mở được thuốc kê đơn (L2). */
const approvedFor = (s: Source, slug: string) =>
  s.prescriptions.filter(
    (p) =>
      p.mine &&
      p.status === "da-duyet" &&
      (p.kind === "don-bac-si" || !getMedicine(slug)?.rx) &&
      p.lines.some((l) => l.slug === slug),
  );

/** Số hộp còn mua được, tính riêng từng đơn: phần đã duyệt trừ phần đã đặt */
export function packsByPrescription(s: Source, slug: string) {
  const med = getMedicine(slug);
  if (!med) return [];
  return approvedFor(s, slug)
    .filter((p) => !med.rx || !isExpired(p))
    .map((p) => {
      const units = p.lines.filter((l) => l.slug === slug).reduce((n, l) => n + l.qty, 0);
      const ordered = s.orders
        .filter((o) => o.prescriptionId === p.id && o.status !== "da-huy")
        .flatMap((o) => o.items)
        .filter((i) => i.slug === slug)
        .reduce((n, i) => n + i.qty, 0);
      return { prescriptionId: p.id, left: Math.ceil(units / med.packCount) - ordered };
    })
    .filter((x) => x.left > 0);
}

export const maxQty = (s: Source, slug: string) =>
  packsByPrescription(s, slug).reduce((n, x) => n + x.left, 0);

/** Nơi duy nhất quyết định người dùng được làm gì với một thuốc */
export function purchaseAction(s: Source, slug: string, loggedIn: boolean): PurchaseAction {
  if (!loggedIn) return "DANG_NHAP";
  const canBuy = maxQty(s, slug) > 0;
  if (!getMedicine(slug)?.rx) return canBuy ? "THEM_VAO_GIO" : "GAP_DUOC_SI";
  if (canBuy) return "GIU_TAI_NHA_THUOC";
  const approved = approvedFor(s, slug);
  return approved.length > 0 && approved.every(isExpired) ? "DON_HET_HAN" : "GUI_DON";
}

export const canBuy = (action: PurchaseAction) => action === "THEM_VAO_GIO" || action === "GIU_TAI_NHA_THUOC";

/** Giỏ sau khi thêm một hộp. Không được phép mua thì giỏ giữ nguyên. */
export function addItem(s: Source & Pick<AppState, "cart">, slug: string): CartItem[] {
  if (!canBuy(purchaseAction(s, slug, true))) return s.cart;
  const cur = s.cart.find((i) => i.slug === slug)?.qty ?? 0;
  const qty = Math.min(cur + 1, maxQty(s, slug));
  return cur ? s.cart.map((i) => (i.slug === slug ? { ...i, qty } : i)) : [...s.cart, { slug, qty }];
}

/** Lý do món trong giỏ không đặt được, hoặc null nếu hợp lệ. Giỏ có thể cũ hơn đơn thuốc nên phải xét lại. */
export function cartProblem(s: Source, item: CartItem): string | null {
  if (!Number.isInteger(item.qty) || item.qty < 1) return "Số lượng không hợp lệ.";
  switch (purchaseAction(s, item.slug, true)) {
    case "GAP_DUOC_SI":
      return "Thuốc này chưa được dược sĩ duyệt.";
    case "GUI_DON":
      return "Chưa có đơn bác sĩ đã duyệt, hoặc đơn đã mua đủ số lượng.";
    case "DON_HET_HAN":
      return `Đơn đã quá ${RX_VALID_DAYS} ngày kể từ ngày kê. Bạn cần đi khám lại.`;
  }
  const max = maxQty(s, item.slug);
  return item.qty > max ? `Đơn đã duyệt chỉ còn mua được ${max}. Hãy giảm số lượng.` : null;
}

/**
 * Tạo đơn đặt từ giỏ, bỏ qua món không hợp lệ. Mỗi đơn đặt trỏ về đúng một đơn thuốc, như CSDL.
 * Thuốc kê đơn chỉ đi với "giu" (nhận và trả tiền tại quầy), không bao giờ với "giao".
 */
export function buildOrders(
  s: Source & Pick<AppState, "cart">,
  method: Order["method"],
  place: string,
): { orders: Order[]; cart: CartItem[] } {
  const items = s.cart.filter(
    (i) => getMedicine(i.slug)?.rx === (method === "giu") && cartProblem(s, i) === null,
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
    status: "dang-chuan-bi",
  }));
  return { orders, cart: s.cart.filter((i) => !items.includes(i)) };
}
