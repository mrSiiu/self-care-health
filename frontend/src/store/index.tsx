"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { clearPrescriptionImages } from "@/lib/prescription-images";
import { MEDICINES, getMedicine } from "@/mocks";
import type { Account, Order, Prescription } from "@/types";
import { addItem, buildOrders, canBuy, maxQty, purchaseAction } from "./rules";
import { SEED, type AppState } from "./state";

/**
 * Kho dữ liệu phía trình duyệt, thay cho backend trong bản minh họa.
 * Khi nối API thật, giữ nguyên các hàm trong `useStore()` và đổi phần thân sang gọi máy chủ.
 */
const KEY = "tram-thuoc-xa-nha/v3";
/** Bản lưu cũ: đơn đặt chưa gắn đơn thuốc nên không dùng lại được */
const OLD_KEY = "tram-thuoc-xa-nha/v2";
/** Mã tài khoản đang đăng nhập. sessionStorage giữ riêng cho từng tab, localStorage để tab mới mở vào luôn. */
const SESSION_KEY = "tram-thuoc-xa-nha/phien";

/** Đọc dữ liệu đã lưu. Mục nào thiếu hoặc sai kiểu thì lấy dữ liệu mẫu, để bản lưu cũ không làm hỏng trang. */
function restore(raw: string | null): AppState {
  if (!raw) return SEED;
  const saved: unknown = JSON.parse(raw);
  if (!saved || typeof saved !== "object") return SEED;
  const valid = Object.entries(saved).filter(([key, value]) => {
    const seed = SEED[key as keyof AppState];
    return Array.isArray(seed) ? Array.isArray(value) : typeof seed === typeof value;
  });
  const state: AppState = { ...SEED, ...Object.fromEntries(valid) };
  // Bản lưu cũ có thể thiếu tài khoản demo mới thêm
  const added = SEED.accounts.filter((a) => !state.accounts.some((x) => x.id === a.id));
  return added.length ? { ...state, accounts: [...state.accounts, ...added] } : state;
}

function useStoreValue() {
  const [state, setState] = useState<AppState>(SEED);
  const [accountId, setAccountId] = useState<string | null>(null);
  /** Đã đọc xong dữ liệu lưu trên trình duyệt */
  const [ready, setReady] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const loaded = useRef(false);
  const fromOtherTab = useRef(false);

  useEffect(() => {
    try {
      // Phải đọc sau khi hiển thị lần đầu, vì máy chủ không có localStorage
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setAccountId(sessionStorage.getItem(SESSION_KEY) ?? localStorage.getItem(SESSION_KEY));
      setState(restore(localStorage.getItem(KEY)));
      if (localStorage.getItem(OLD_KEY) !== null) {
        localStorage.removeItem(OLD_KEY);
        void clearPrescriptionImages();
      }
    } catch {
      /* Trình duyệt chặn lưu trữ thì dùng dữ liệu mẫu */
    }
    loaded.current = true;
    setReady(true);
  }, []);

  // Mở nhiều tab: nhận thay đổi từ tab khác, nhưng mỗi tab giữ phiên đăng nhập riêng
  useEffect(() => {
    const sync = (e: StorageEvent) => {
      if (e.key !== KEY && e.key !== null) return;
      try {
        const next = restore(e.newValue);
        fromOtherTab.current = true;
        // Luôn tạo đối tượng mới để hiệu ứng lưu bên dưới chạy và xóa cờ
        setState({ ...next });
      } catch {
        /* Tab khác ghi dữ liệu hỏng thì giữ nguyên tab này */
      }
    };
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);

  useEffect(() => {
    if (!loaded.current || state === SEED) return;
    // Không ghi lại dữ liệu vừa nhận, nếu không hai tab sẽ ghi qua lại mãi
    if (fromOtherTab.current) {
      fromOtherTab.current = false;
      return;
    }
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
    } catch {
      /* Hết dung lượng hoặc bị chặn: dữ liệu vẫn còn trong phiên này */
    }
  }, [state]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(t);
  }, [toast]);

  const patch = useCallback(
    (fn: (s: AppState) => Partial<AppState>) => setState((s) => ({ ...s, ...fn(s) })),
    [],
  );

  const actions = useMemo(
    () => ({
      patch,
      notify: setToast,
      signIn: (a: Account) => {
        setAccountId(a.id);
        try {
          sessionStorage.setItem(SESSION_KEY, a.id);
          localStorage.setItem(SESSION_KEY, a.id);
        } catch {
          /* Trình duyệt chặn lưu trữ: phiên mất khi tải lại trang */
        }
        setToast(`Xin chào ${a.name}`);
      },
      signOut: () => {
        setAccountId(null);
        try {
          sessionStorage.removeItem(SESSION_KEY);
          localStorage.removeItem(SESSION_KEY);
        } catch {}
        setToast("Đã đăng xuất");
      },
      reset: () => {
        try {
          localStorage.removeItem(KEY);
        } catch {}
        void clearPrescriptionImages();
        setState(SEED);
        setToast("Đã khôi phục dữ liệu mẫu");
      },
      setQty: (slug: string, qty: number) =>
        patch((s) => {
          const next = Math.min(qty, maxQty(s, slug));
          return {
            cart:
              next < 1
                ? s.cart.filter((i) => i.slug !== slug)
                : s.cart.map((i) => (i.slug === slug ? { ...i, qty: next } : i)),
          };
        }),
      sendPrescription: (p: Omit<Prescription, "id" | "kind" | "status">) => {
        patch((s) => {
          const next = Math.max(...s.prescriptions.map((x) => Number(x.id.slice(3)))) + 1;
          return {
            prescriptions: [
              { ...p, id: `DT-${next}`, kind: "don-bac-si", status: "cho-duyet" },
              ...s.prescriptions,
            ],
          };
        });
        setToast("Đã gửi đơn cho dược sĩ");
      },
      reviewPrescription: (id: string, status: "da-duyet" | "can-bo-sung", note: string) => {
        patch((s) => ({
          prescriptions: s.prescriptions.map((p) => (p.id === id ? { ...p, status, note } : p)),
        }));
        setToast(status === "da-duyet" ? `Đã duyệt đơn ${id}` : `Đã yêu cầu bổ sung đơn ${id}`);
      },
    }),
    [patch],
  );

  // Tài khoản bị khóa giữa chừng thì coi như đã đăng xuất
  const account = state.accounts.find((a) => a.id === accountId && a.state === "hoat-dong") ?? null;

  /** Trả về false nếu quy tắc mua không cho phép */
  const addToCart = (slug: string) => {
    if (!account || !canBuy(purchaseAction(state, slug, true))) {
      setToast("Thuốc này cần được duyệt trước khi mua");
      return false;
    }
    patch((s) => ({ cart: addItem(s, slug) }));
    setToast(`Đã thêm ${getMedicine(slug)?.name} vào giỏ`);
    return true;
  };

  /** Xét lại quy tắc mua ngay lúc đặt. Trả về false nếu không món nào đặt được. */
  const placeOrder = (method: Order["method"], place: string) => {
    if (!account || !buildOrders(state, method, place).orders.length) {
      setToast("Chưa đặt được. Hãy xem lại giỏ hàng");
      return false;
    }
    patch((s) => {
      const next = buildOrders(s, method, place);
      return { orders: [...next.orders, ...s.orders], cart: next.cart };
    });
    setToast(method === "giu" ? "Đã gửi yêu cầu giữ thuốc" : "Đã đặt giao thuốc");
    return true;
  };

  const visibleMedicines = useMemo(
    () => MEDICINES.filter((m) => !state.hiddenMedicines.includes(m.slug)),
    [state.hiddenMedicines],
  );

  return { ...state, state, ready, account, visibleMedicines, toast, ...actions, addToCart, placeOrder };
}

const Ctx = createContext<ReturnType<typeof useStoreValue> | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const value = useStoreValue();
  return (
    <Ctx.Provider value={value}>
      {children}
      <div
        aria-live="polite"
        className="no-print pointer-events-none fixed inset-x-4 bottom-6 z-50 flex justify-center"
      >
        {value.toast && (
          <p className="rounded-field bg-brand-teal-dark px-5 py-3 font-medium text-white shadow-soft">
            {value.toast}
          </p>
        )}
      </div>
    </Ctx.Provider>
  );
}

export function useStore() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useStore phải nằm trong StoreProvider");
  return v;
}
