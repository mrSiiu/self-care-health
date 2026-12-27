"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { clearPrescriptionImages } from "@/lib/prescription-images";
import { DEMO_TODAY, MEDICINES, getMedicine } from "@/mocks";
import type { Account, CartItem, Order, Prescription } from "@/types";
import { maxQty } from "./rules";
import { SEED, type AppState } from "./state";

/**
 * Kho dữ liệu phía trình duyệt, thay cho backend trong bản minh họa.
 * Khi nối API thật, giữ nguyên các hàm trong `useStore()` và đổi phần thân sang gọi máy chủ.
 */
const KEY = "tram-thuoc-xa-nha/v2";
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
      addToCart: (slug: string) => {
        patch((s) => {
          const cur = s.cart.find((i) => i.slug === slug)?.qty ?? 0;
          const qty = Math.min(cur + 1, maxQty(s, slug));
          if (qty < 1) return {};
          return {
            cart: cur ? s.cart.map((i) => (i.slug === slug ? { ...i, qty } : i)) : [...s.cart, { slug, qty }],
          };
        });
        setToast(`Đã thêm ${getMedicine(slug)?.name} vào giỏ`);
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
      placeOrder: (method: Order["method"], place: string) => {
        patch((s) => {
          const mine = (i: CartItem) => !!getMedicine(i.slug)?.rx === (method === "giu");
          const items = s.cart.filter(mine).filter((i) => i.qty <= maxQty(s, i.slug));
          if (!items.length) return {};
          const next = Math.max(...s.orders.map((o) => Number(o.id.slice(3)))) + 1;
          const order: Order = {
            id: `DH-${next}`,
            createdAt: DEMO_TODAY,
            method,
            place,
            items,
            // Thuốc kê đơn đã có đơn được duyệt; thuốc không kê đơn vẫn chờ dược sĩ xem
            status: method === "giu" ? "dang-chuan-bi" : "cho-duyet",
          };
          return { orders: [order, ...s.orders], cart: s.cart.filter((i) => !items.includes(i)) };
        });
        setToast(method === "giu" ? "Đã gửi yêu cầu giữ thuốc" : "Đã gửi đơn cho dược sĩ duyệt");
      },
      sendPrescription: (p: Omit<Prescription, "id" | "status">) => {
        patch((s) => {
          const next = Math.max(...s.prescriptions.map((x) => Number(x.id.slice(3)))) + 1;
          return { prescriptions: [{ ...p, id: `DT-${next}`, status: "cho-duyet" }, ...s.prescriptions] };
        });
        setToast("Đã gửi đơn cho dược sĩ");
      },
      reviewPrescription: (id: string, status: "da-duyet" | "can-bo-sung", note: string) => {
        patch((s) => ({
          prescriptions: s.prescriptions.map((p) => (p.id === id ? { ...p, status, note } : p)),
        }));
        setToast(status === "da-duyet" ? `Đã duyệt đơn ${id}` : `Đã yêu cầu bổ sung đơn ${id}`);
      },
      reviewOrder: (id: string, ok: boolean, note?: string) => {
        patch((s) => ({
          orders: s.orders.map((o) =>
            o.id === id ? { ...o, status: ok ? "dang-chuan-bi" : "tu-choi", note } : o,
          ),
        }));
        setToast(ok ? `Đã duyệt đơn ${id}` : `Đã từ chối đơn ${id}`);
      },
    }),
    [patch],
  );

  const visibleMedicines = useMemo(
    () => MEDICINES.filter((m) => !state.hiddenMedicines.includes(m.slug)),
    [state.hiddenMedicines],
  );

  // Tài khoản bị khóa giữa chừng thì coi như đã đăng xuất
  const account = state.accounts.find((a) => a.id === accountId && a.state === "hoat-dong") ?? null;

  return { ...state, state, ready, account, visibleMedicines, toast, ...actions };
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
