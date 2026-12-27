import {
  SEED_ACCOUNTS,
  SEED_APPOINTMENTS,
  SEED_CABINET,
  SEED_CART,
  SEED_CHAT,
  SEED_FOLLOWERS,
  SEED_ORDERS,
  SEED_PRESCRIPTIONS,
  SEED_REMINDERS,
  SEED_REPORTS,
} from "@/mocks";
import type {
  Account,
  Appointment,
  CabinetItem,
  CartItem,
  ChatMessage,
  Follower,
  Order,
  Prescription,
  Reminder,
  SideEffectReport,
} from "@/types";

export interface AppState {
  timezone: string;
  cart: CartItem[];
  orders: Order[];
  prescriptions: Prescription[];
  cabinet: CabinetItem[];
  reminders: Reminder[];
  chat: ChatMessage[];
  reports: SideEffectReport[];
  followers: Follower[];
  appointments: Appointment[];
  accounts: Account[];
  /** slug thuốc đang ẩn khỏi trang tra cứu */
  hiddenMedicines: string[];
}

/** Trạng thái ban đầu của bản minh họa */
export const SEED: AppState = {
  timezone: "Asia/Ho_Chi_Minh",
  cart: SEED_CART,
  orders: SEED_ORDERS,
  prescriptions: SEED_PRESCRIPTIONS,
  cabinet: SEED_CABINET,
  reminders: SEED_REMINDERS,
  chat: SEED_CHAT,
  reports: SEED_REPORTS,
  followers: SEED_FOLLOWERS,
  appointments: SEED_APPOINTMENTS,
  accounts: SEED_ACCOUNTS,
  hiddenMedicines: [],
};
