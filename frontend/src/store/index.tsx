"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { apiLogout, type BackendRole } from "@/lib/api-client";
import { clearPrescriptionImages } from "@/lib/prescription-images";
import { MEDICINES, getMedicine } from "@/mocks";
import type { Account, Order, Prescription, Role } from "@/types";
import { addItem, buildOrders, canBuy, maxQty, purchaseAction } from "./rules";
import { SEED, type AppState } from "./state";

/**
 * Kho dữ liệu phía trình duyệt.
 * - Khi đăng nhập qua backend (`authMode === "api"`), phiên Bearer lưu trong sessionStorage.
 * - Khi dùng tài khoản demo (`authMode === "demo"`), giữ nguyên luồng dữ liệu mẫu cục bộ.
 */
const KEY = "tram-thuoc-xa-nha/v3";
const OLD_KEY = "tram-thuoc-xa-nha/v2";
const SESSION_KEY = "tram-thuoc-xa-nha/phien";
const API_SESSION_KEY = "tram-thuoc-xa-nha/api-session";

export interface ApiUser {
  id: string;
  email: string;
  name: string;
  role: Role;
  backendRole: BackendRole;
  verified: boolean;
}

export interface ApiSession {
  token: string;
  expiresAt: number;
  user: ApiUser;
}

export type AuthMode = "api" | "demo" | "guest";

const ROLE_MAP: Record<BackendRole, Role> = {
  NGUOI_DUNG: "nguoi-dung",
  DUOC_SI: "duoc-si",
  BAC_SI: "bac-si",
  QUAN_TRI: "quan-tri",
};

export function mapBackendRole(role: BackendRole): Role {
  return ROLE_MAP[role];
}

function restoreApiSession(raw: string | null): ApiSession | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<ApiSession>;
    if (
      typeof parsed.token !== "string" ||
      typeof parsed.expiresAt !== "number" ||
      !parsed.user ||
      typeof parsed.user.id !== "string" ||
      typeof parsed.user.role !== "string"
    ) {
      return null;
    }
    if (Date.now() >= parsed.expiresAt) return null;
    return parsed as ApiSession;
  } catch {
    return null;
  }
}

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
  const added = SEED.accounts.filter((a) => !state.accounts.some((x) => x.id === a.id));
  return added.length ? { ...state, accounts: [...state.accounts, ...added] } : state;
}

function useStoreValue() {
  const [state, setState] = useState<AppState>(SEED);
  const [accountId, setAccountId] = useState<string | null>(null);
  const [apiSession, setApiSession] = useState<ApiSession | null>(null);
  const [ready, setReady] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const loaded = useRef(false);
  const fromOtherTab = useRef(false);

  useEffect(() => {
    try {
      const savedApi = restoreApiSession(sessionStorage.getItem(API_SESSION_KEY));
      if (savedApi) {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setApiSession(savedApi);
      } else {
        sessionStorage.removeItem(API_SESSION_KEY);
        setAccountId(sessionStorage.getItem(SESSION_KEY) ?? localStorage.getItem(SESSION_KEY));
      }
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

  useEffect(() => {
    const sync = (e: StorageEvent) => {
      if (e.key !== KEY && e.key !== null) return;
      try {
        const next = restore(e.newValue);
        fromOtherTab.current = true;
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
    if (fromOtherTab.current) {
      fromOtherTab.current = false;
      return;
    }
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
    } catch {
      /* Hết dung lượng hoặc bị chặn */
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
        setApiSession(null);
        setAccountId(a.id);
        try {
          sessionStorage.removeItem(API_SESSION_KEY);
          sessionStorage.setItem(SESSION_KEY, a.id);
          localStorage.setItem(SESSION_KEY, a.id);
        } catch {
          /* Trình duyệt chặn lưu trữ */
        }
        setToast(`Xin chào ${a.name} (chế độ minh họa)`);
      },
      signInApi: (session: ApiSession) => {
        setAccountId(null);
        setApiSession(session);
        try {
          sessionStorage.removeItem(SESSION_KEY);
          localStorage.removeItem(SESSION_KEY);
          sessionStorage.setItem(API_SESSION_KEY, JSON.stringify(session));
        } catch {
          /* Trình duyệt chặn lưu trữ */
        }
        setToast(`Đã đăng nhập ${session.user.name}`);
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
      cancelDemoOrder: (orderId: string) => {
        let cancelled = false;
        patch((s) => {
          const target = s.orders.find((o) => o.id === orderId);
          if (!target || target.status !== "dang-chuan-bi") return {};
          cancelled = true;
          return {
            orders: s.orders.map((o) => (o.id === orderId ? { ...o, status: "da-huy" } : o)),
          };
        });
        if (cancelled) {
          setToast(`Đã hủy đơn ${orderId} và hoàn lại số lượng được duyệt.`);
        }
      },
    }),
    [patch],
  );

  const signOut = useCallback(() => {
    const token = apiSession?.token;
    setApiSession(null);
    setAccountId(null);
    try {
      sessionStorage.removeItem(API_SESSION_KEY);
      sessionStorage.removeItem(SESSION_KEY);
      localStorage.removeItem(SESSION_KEY);
    } catch {}
    if (token) {
      void apiLogout(token).catch(() => {
        /* Phiên cục bộ đã được xóa kể cả khi mạng lỗi */
      });
    }
    setToast("Đã đăng xuất");
  }, [apiSession]);

  const demoAccount = state.accounts.find((a) => a.id === accountId && a.state === "hoat-dong") ?? null;
  const account: Account | null = apiSession
    ? {
        id: apiSession.user.id,
        name: apiSession.user.name,
        email: apiSession.user.email,
        role: apiSession.user.role,
        state: "hoat-dong",
      }
    : demoAccount;
  const authMode: AuthMode = apiSession ? "api" : demoAccount ? "demo" : "guest";
  const apiToken = apiSession?.token ?? null;
  const apiUser = apiSession?.user ?? null;

  /** Trả về false nếu quy tắc mua không cho phép */
  const addToCart = (slug: string, qtyDelta = 1) => {
    if (!account || !canBuy(purchaseAction(state, slug, true))) {
      setToast("Thuốc này cần được duyệt trước khi mua");
      return false;
    }
    const steps = Math.max(1, Math.floor(qtyDelta));
    patch((s) => {
      let nextCart = s.cart;
      for (let i = 0; i < steps; i++) {
        nextCart = addItem({ ...s, cart: nextCart }, slug);
      }
      return { cart: nextCart };
    });
    const medName = getMedicine(slug)?.name ?? slug;
    setToast(steps > 1 ? `Đã thêm ${steps} × ${medName} vào giỏ` : `Đã thêm ${medName} vào giỏ`);
    return true;
  };

  /** Xét lại quy tắc mua ngay lúc đặt. Trả về danh sách đơn mới tạo (rỗng nếu không hợp lệ). */
  const placeOrderWithReceipt = (method: Order["method"], place: string): Order[] => {
    const built = buildOrders(state, method, place);
    if (!account || !built.orders.length) {
      setToast("Chưa đặt được. Hãy xem lại giỏ hàng");
      return [];
    }
    patch((s) => {
      const next = buildOrders(s, method, place);
      return { orders: [...next.orders, ...s.orders], cart: next.cart };
    });
    setToast(method === "giu" ? "Đã gửi yêu cầu giữ thuốc" : "Đã đặt giao thuốc");
    return built.orders;
  };

  /** Xét lại quy tắc mua ngay lúc đặt. Trả về false nếu không món nào đặt được. */
  const placeOrder = (method: Order["method"], place: string) =>
    placeOrderWithReceipt(method, place).length > 0;

  const visibleMedicines = useMemo(
    () => MEDICINES.filter((m) => !state.hiddenMedicines.includes(m.slug)),
    [state.hiddenMedicines],
  );

  return {
    ...state,
    state,
    ready,
    account,
    authMode,
    apiToken,
    apiUser,
    visibleMedicines,
    toast,
    ...actions,
    signOut,
    addToCart,
    placeOrder,
    placeOrderWithReceipt,
  };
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
          <p className="rounded-field bg-pe-teal-dark px-5 py-3 font-medium text-white shadow-card">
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
