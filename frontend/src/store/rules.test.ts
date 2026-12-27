import { describe, expect, it } from "vitest";
import { addDays } from "@/lib/utils";
import { DEMO_TODAY } from "@/mocks";
import type { CartItem, Order, Prescription } from "@/types";
import { PURCHASE_LABEL, addItem, buildOrders, cartProblem, maxQty, purchaseAction } from "./rules";
import { SEED } from "./state";

const RX = "montelukast-10"; // kê đơn, hộp 30 viên
const OTC = "paracetamol-500"; // không kê đơn, hộp 20 viên

const don = (slug: string, qty: number, p: Partial<Prescription> = {}): Prescription => ({
  id: "DT-1",
  kind: "don-bac-si",
  patient: "Người thử",
  mine: true,
  allergies: [],
  doctor: "BS thử",
  clinic: "PK thử",
  date: DEMO_TODAY,
  sentAt: "",
  status: "da-duyet",
  lines: [{ name: slug, slug, strength: "", usage: "theo đơn", qty, unit: "viên" }],
  ...p,
});
const kho = (prescriptions: Prescription[], cart: CartItem[] = [], orders: Order[] = []) => ({
  prescriptions,
  cart,
  orders,
});
const nhan = (s: ReturnType<typeof kho>, slug: string, loggedIn = true) =>
  PURCHASE_LABEL[purchaseAction(s, slug, loggedIn)];

describe('6 tình huống trong bảng "Nút mua"', () => {
  it("1. chưa đăng nhập", () => {
    expect(nhan(kho([don(RX, 30)]), RX, false)).toBe("Đăng nhập để gửi đơn");
    expect(nhan(kho([]), OTC, false)).toBe("Đăng nhập để gửi đơn");
  });
  it("2. thuốc kê đơn, chưa có đơn đã duyệt", () => {
    expect(nhan(kho([]), RX)).toBe("Gửi đơn thuốc");
    expect(nhan(kho([don(RX, 30, { status: "cho-duyet" })]), RX)).toBe("Gửi đơn thuốc");
    expect(nhan(kho([don(RX, 30, { status: "can-bo-sung" })]), RX)).toBe("Gửi đơn thuốc");
  });
  it("3. thuốc kê đơn, đơn đã duyệt và còn hạn", () => {
    expect(nhan(kho([don(RX, 30)]), RX)).toBe("Giữ tại nhà thuốc");
  });
  it("4. thuốc không kê đơn, chưa được duyệt", () => {
    expect(nhan(kho([]), OTC)).toBe("Gặp dược sĩ");
    expect(nhan(kho([don(OTC, 20, { status: "cho-duyet" })]), OTC)).toBe("Gặp dược sĩ");
  });
  it("5. thuốc không kê đơn, đã được duyệt", () => {
    expect(nhan(kho([don(OTC, 20)]), OTC)).toBe("Thêm vào giỏ");
    expect(nhan(kho([don(OTC, 20, { kind: "phieu-duoc-si" })]), OTC)).toBe("Thêm vào giỏ");
  });
  it("6. đơn quá 5 ngày", () => {
    expect(nhan(kho([don(RX, 30, { date: addDays(DEMO_TODAY, -6) })]), RX)).toBe(
      "Đơn hết hạn, cần đi khám lại",
    );
  });
});

describe("trường hợp biên", () => {
  it("đúng 5 ngày vẫn còn hạn", () => {
    expect(purchaseAction(kho([don(RX, 30, { date: addDays(DEMO_TODAY, -5) })]), RX, true)).toBe(
      "GIU_TAI_NHA_THUOC",
    );
  });
  it("có đơn mới thì đơn cũ hết hạn không cản", () => {
    const cu = don(RX, 30, { date: addDays(DEMO_TODAY, -30) });
    expect(purchaseAction(kho([cu, don(RX, 30, { id: "DT-2" })]), RX, true)).toBe("GIU_TAI_NHA_THUOC");
    expect(maxQty(kho([cu, don(RX, 30, { id: "DT-2" })]), RX)).toBe(1);
  });
  it("L2: phiếu dược sĩ không mở được thuốc kê đơn", () => {
    expect(purchaseAction(kho([don(RX, 30, { kind: "phieu-duoc-si" })]), RX, true)).toBe("GUI_DON");
  });
  it("đơn của người khác không có tác dụng", () => {
    expect(purchaseAction(kho([don(RX, 30, { mine: false })]), RX, true)).toBe("GUI_DON");
    expect(purchaseAction(kho([don(OTC, 20, { mine: false })]), OTC, true)).toBe("GAP_DUOC_SI");
  });
});

describe("giỏ hàng và đặt hàng xét lại quy tắc", () => {
  it("không thêm được thuốc chưa duyệt vào giỏ", () => {
    expect(addItem(kho([]), OTC)).toEqual([]);
    expect(addItem(kho([]), RX)).toEqual([]);
  });
  it("không thêm quá số lượng đã duyệt", () => {
    expect(addItem(kho([don(OTC, 20)], [{ slug: OTC, qty: 1 }]), OTC)).toEqual([{ slug: OTC, qty: 1 }]);
  });
  it("món bị chèn thẳng vào giỏ vẫn không đặt được", () => {
    const s = kho(
      [],
      [
        { slug: OTC, qty: 1 },
        { slug: RX, qty: 1 },
      ],
    );
    for (const i of s.cart) expect(cartProblem(s, i)).not.toBeNull();
    for (const method of ["giao", "giu"] as const)
      expect(buildOrders(s, method, "x")).toEqual({ orders: [], cart: s.cart });
  });
  it("đơn hết hạn khi thuốc đã nằm trong giỏ thì không đặt được", () => {
    const s = kho([don(RX, 30, { date: addDays(DEMO_TODAY, -6) })], [{ slug: RX, qty: 1 }]);
    expect(cartProblem(s, s.cart[0])).toContain("quá 5 ngày");
    expect(buildOrders(s, "giu", "x").orders).toEqual([]);
  });
  it("vượt số lượng hoặc số lượng sai thì không đặt được", () => {
    const s = kho([don(OTC, 20)], [{ slug: OTC, qty: 2 }]);
    expect(cartProblem(s, s.cart[0])).toContain("chỉ còn mua được 1");
    expect(buildOrders(s, "giao", "x").orders).toEqual([]);
    expect(cartProblem(s, { slug: OTC, qty: 0 })).not.toBeNull();
    expect(cartProblem(s, { slug: OTC, qty: 0.5 })).not.toBeNull();
  });
  it("L2: thuốc kê đơn không bao giờ vào đơn giao hàng", () => {
    const s = kho(
      [don(RX, 30), don(OTC, 20, { id: "DT-2" })],
      [
        { slug: RX, qty: 1 },
        { slug: OTC, qty: 1 },
      ],
    );
    const giao = buildOrders(s, "giao", "x");
    expect(giao.orders.flatMap((o) => o.items)).toEqual([{ slug: OTC, qty: 1 }]);
    expect(giao.cart).toEqual([{ slug: RX, qty: 1 }]);
    expect(buildOrders(s, "giu", "x").orders.flatMap((o) => o.items)).toEqual([{ slug: RX, qty: 1 }]);
  });
  it("mỗi đơn đặt trỏ về một đơn thuốc, và đặt xong thì hết lượt mua", () => {
    const s = kho([don(OTC, 20), don(OTC, 20, { id: "DT-2" })], [{ slug: OTC, qty: 2 }]);
    const { orders, cart } = buildOrders(s, "giao", "x");
    expect(orders.map((o) => [o.id, o.prescriptionId, o.items[0].qty])).toEqual([
      ["DH-1", "DT-1", 1],
      ["DH-2", "DT-2", 1],
    ]);
    expect(cart).toEqual([]);
    expect(purchaseAction(kho(s.prescriptions, [], orders), OTC, true)).toBe("GAP_DUOC_SI");
    const huy = orders.map((o) => ({ ...o, status: "da-huy" as const }));
    expect(maxQty(kho(s.prescriptions, [], huy), OTC)).toBe(2);
  });
});

describe("dữ liệu mẫu", () => {
  it("minh họa đủ các nút và tuân thủ L1, L2", () => {
    const a = (slug: string) => purchaseAction(SEED, slug, true);
    expect(a("paracetamol-500")).toBe("GAP_DUOC_SI");
    expect(a("oresol")).toBe("THEM_VAO_GIO");
    expect(a("montelukast-10")).toBe("GIU_TAI_NHA_THUOC");
    expect(a("salbutamol-xit")).toBe("DON_HET_HAN");
    expect(a("omeprazole-20")).toBe("GUI_DON");
    for (const i of SEED.cart) expect(cartProblem(SEED, i)).toBeNull();
    for (const o of SEED.orders) {
      const p = SEED.prescriptions.find((x) => x.id === o.prescriptionId);
      expect(p?.status).toBe("da-duyet");
      for (const i of o.items) expect(p?.lines.some((l) => l.slug === i.slug)).toBe(true);
    }
  });
});
