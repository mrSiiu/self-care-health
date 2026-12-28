import { describe, expect, it } from "vitest";
import { addDays } from "@/lib/utils";
import { DEMO_TODAY } from "@/mocks";
import type { CartItem, Order, Prescription } from "@/types";
import { PURCHASE_LABEL, addItem, buildOrders, cartProblem, maxQty, purchaseAction } from "./rules";
import { SEED } from "./state";

const RX = "montelukast-10"; // Rx, 30 tablets per pack
const OTC = "paracetamol-500"; // OTC, 20 tablets per pack

const rxDoc = (slug: string, qty: number, overrides: Partial<Prescription> = {}): Prescription => ({
  id: "DT-1",
  kind: "doctor_prescription",
  patient: "Người thử",
  mine: true,
  allergies: [],
  doctor: "BS thử",
  clinic: "PK thử",
  date: DEMO_TODAY,
  sentAt: "",
  status: "approved",
  lines: [{ name: slug, slug, strength: "", usage: "theo đơn", qty, unit: "viên" }],
  ...overrides,
});

const storeSlice = (
  prescriptions: Prescription[],
  cart: CartItem[] = [],
  orders: Order[] = [],
) => ({
  prescriptions,
  cart,
  orders,
});

const labelFor = (s: ReturnType<typeof storeSlice>, slug: string, loggedIn = true) =>
  PURCHASE_LABEL[purchaseAction(s, slug, loggedIn)];

describe('6 scenarios from the "Buy button" matrix', () => {
  it("1. signed out", () => {
    expect(labelFor(storeSlice([rxDoc(RX, 30)]), RX, false)).toBe("Đăng nhập để gửi đơn");
    expect(labelFor(storeSlice([]), OTC, false)).toBe("Đăng nhập để gửi đơn");
  });
  it("2. Rx medicine without approved prescription", () => {
    expect(labelFor(storeSlice([]), RX)).toBe("Gửi đơn thuốc");
    expect(labelFor(storeSlice([rxDoc(RX, 30, { status: "pending_review" })]), RX)).toBe("Gửi đơn thuốc");
    expect(labelFor(storeSlice([rxDoc(RX, 30, { status: "needs_revision" })]), RX)).toBe("Gửi đơn thuốc");
  });
  it("3. Rx medicine with valid approved prescription", () => {
    expect(labelFor(storeSlice([rxDoc(RX, 30)]), RX)).toBe("Giữ tại nhà thuốc");
  });
  it("4. OTC medicine without approval", () => {
    expect(labelFor(storeSlice([]), OTC)).toBe("Gặp dược sĩ");
    expect(labelFor(storeSlice([rxDoc(OTC, 20, { status: "pending_review" })]), OTC)).toBe("Gặp dược sĩ");
  });
  it("5. OTC medicine with approval", () => {
    expect(labelFor(storeSlice([rxDoc(OTC, 20)]), OTC)).toBe("Thêm vào giỏ");
    expect(labelFor(storeSlice([rxDoc(OTC, 20, { kind: "pharmacist_note" })]), OTC)).toBe("Thêm vào giỏ");
  });
  it("6. prescription older than 5 days", () => {
    expect(labelFor(storeSlice([rxDoc(RX, 30, { date: addDays(DEMO_TODAY, -6) })]), RX)).toBe(
      "Đơn hết hạn, cần đi khám lại",
    );
  });
});

describe("edge cases", () => {
  it("day 5 is still valid", () => {
    expect(purchaseAction(storeSlice([rxDoc(RX, 30, { date: addDays(DEMO_TODAY, -5) })]), RX, true)).toBe(
      "PICKUP_AT_PHARMACY",
    );
  });
  it("a newer valid prescription overrides an expired one", () => {
    const expired = rxDoc(RX, 30, { date: addDays(DEMO_TODAY, -30) });
    expect(purchaseAction(storeSlice([expired, rxDoc(RX, 30, { id: "DT-2" })]), RX, true)).toBe(
      "PICKUP_AT_PHARMACY",
    );
    expect(maxQty(storeSlice([expired, rxDoc(RX, 30, { id: "DT-2" })]), RX)).toBe(1);
  });
  it("L2: pharmacist note never unlocks Rx medicine", () => {
    expect(purchaseAction(storeSlice([rxDoc(RX, 30, { kind: "pharmacist_note" })]), RX, true)).toBe(
      "SUBMIT_PRESCRIPTION",
    );
  });
  it("another user's prescription has no effect", () => {
    expect(purchaseAction(storeSlice([rxDoc(RX, 30, { mine: false })]), RX, true)).toBe(
      "SUBMIT_PRESCRIPTION",
    );
    expect(purchaseAction(storeSlice([rxDoc(OTC, 20, { mine: false })]), OTC, true)).toBe(
      "CONSULT_PHARMACIST",
    );
  });
});

describe("cart and checkout rule re-validation", () => {
  it("cannot add unapproved medicines to cart", () => {
    expect(addItem(storeSlice([]), OTC)).toEqual([]);
    expect(addItem(storeSlice([]), RX)).toEqual([]);
  });
  it("cannot exceed approved quantity", () => {
    expect(addItem(storeSlice([rxDoc(OTC, 20)], [{ slug: OTC, qty: 1 }]), OTC)).toEqual([
      { slug: OTC, qty: 1 },
    ]);
  });
  it("items injected directly into cart cannot bypass checkout rules", () => {
    const s = storeSlice(
      [],
      [
        { slug: OTC, qty: 1 },
        { slug: RX, qty: 1 },
      ],
    );
    for (const i of s.cart) expect(cartProblem(s, i)).not.toBeNull();
    for (const method of ["delivery", "pickup"] as const)
      expect(buildOrders(s, method, "x")).toEqual({ orders: [], cart: s.cart });
  });
  it("expired prescription blocks checkout for items already in cart", () => {
    const s = storeSlice([rxDoc(RX, 30, { date: addDays(DEMO_TODAY, -6) })], [{ slug: RX, qty: 1 }]);
    expect(cartProblem(s, s.cart[0])).toContain("quá 5 ngày");
    expect(buildOrders(s, "pickup", "x").orders).toEqual([]);
  });
  it("invalid or excessive quantity blocks checkout", () => {
    const s = storeSlice([rxDoc(OTC, 20)], [{ slug: OTC, qty: 2 }]);
    expect(cartProblem(s, s.cart[0])).toContain("chỉ còn mua được 1");
    expect(buildOrders(s, "delivery", "x").orders).toEqual([]);
    expect(cartProblem(s, { slug: OTC, qty: 0 })).not.toBeNull();
    expect(cartProblem(s, { slug: OTC, qty: 0.5 })).not.toBeNull();
  });
  it("L2: Rx medicines are never placed into delivery orders", () => {
    const s = storeSlice(
      [rxDoc(RX, 30), rxDoc(OTC, 20, { id: "DT-2" })],
      [
        { slug: RX, qty: 1 },
        { slug: OTC, qty: 1 },
      ],
    );
    const delivery = buildOrders(s, "delivery", "x");
    expect(delivery.orders.flatMap((o) => o.items)).toEqual([{ slug: OTC, qty: 1 }]);
    expect(delivery.cart).toEqual([{ slug: RX, qty: 1 }]);
    expect(buildOrders(s, "pickup", "x").orders.flatMap((o) => o.items)).toEqual([
      { slug: RX, qty: 1 },
    ]);
  });
  it("each order references one prescription and cancelling restores allowance", () => {
    const s = storeSlice([rxDoc(OTC, 20), rxDoc(OTC, 20, { id: "DT-2" })], [{ slug: OTC, qty: 2 }]);
    const { orders, cart } = buildOrders(s, "delivery", "x");
    expect(orders.map((o) => [o.id, o.prescriptionId, o.items[0].qty])).toEqual([
      ["DH-1", "DT-1", 1],
      ["DH-2", "DT-2", 1],
    ]);
    expect(cart).toEqual([]);
    expect(purchaseAction(storeSlice(s.prescriptions, [], orders), OTC, true)).toBe(
      "CONSULT_PHARMACIST",
    );
    const cancelled = orders.map((o) => ({ ...o, status: "cancelled" as const }));
    expect(maxQty(storeSlice(s.prescriptions, [], cancelled), OTC)).toBe(2);
  });
});

describe("seed data", () => {
  it("covers all buy actions and satisfies L1 and L2", () => {
    const action = (slug: string) => purchaseAction(SEED, slug, true);
    expect(action("paracetamol-500")).toBe("CONSULT_PHARMACIST");
    expect(action("oresol")).toBe("ADD_TO_CART");
    expect(action("montelukast-10")).toBe("PICKUP_AT_PHARMACY");
    expect(action("salbutamol-xit")).toBe("PRESCRIPTION_EXPIRED");
    expect(action("omeprazole-20")).toBe("SUBMIT_PRESCRIPTION");
    for (const i of SEED.cart) expect(cartProblem(SEED, i)).toBeNull();
    for (const o of SEED.orders) {
      const p = SEED.prescriptions.find((x) => x.id === o.prescriptionId);
      expect(p?.status).toBe("approved");
      for (const i of o.items) expect(p?.lines.some((l) => l.slug === i.slug)).toBe(true);
    }
  });
});
