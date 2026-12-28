export type Role = "customer" | "pharmacist" | "doctor" | "admin";

export interface Medicine {
  slug: string;
  name: string;
  /** Active ingredients, used for duplicate and allergy checks */
  ingredients: string[];
  /** International name for printing travel medication lists */
  nameEn: string;
  form: string;
  group: string;
  /** true: prescription-only medicine */
  rx: boolean;
  regNo: string;
  maker: string;
  price: number;
  pack: string;
  /** Number of units (tablets, sachets, bottles) per pack */
  packCount: number;
  unit: string;
  uses: string;
  cautions: string[];
  storage: string;
}

export interface Pharmacy {
  id: string;
  name: string;
  address: string;
  distanceKm: number;
  hours: string;
  phone: string;
  /** Medicine slugs currently in stock */
  stock: string[];
}

export type RxStatus = "pending_review" | "approved" | "needs_revision";

export interface RxLine {
  name: string;
  slug?: string;
  strength: string;
  /** Transcribed verbatim from the doctor's prescription */
  usage: string;
  qty: number;
  unit: string;
}

export interface Prescription {
  id: string;
  /** Pharmacist consultation notes only contain OTC medicines (L2) */
  kind: "doctor_prescription" | "pharmacist_note";
  patient: string;
  mine: boolean;
  allergies: string[];
  doctor: string;
  clinic: string;
  date: string;
  sentAt: string;
  status: RxStatus;
  lines: RxLine[];
  note?: string;
  /** Stored prescription image ID; falls back to sample image when omitted */
  imageId?: string;
}

export type OrderStatus = "preparing" | "ready" | "completed" | "cancelled";

export interface CartItem {
  slug: string;
  qty: number;
}

export interface Order {
  id: string;
  /** Approved prescription that backs this order (L1) */
  prescriptionId: string;
  createdAt: string;
  method: "delivery" | "pickup";
  place: string;
  items: CartItem[];
  status: OrderStatus;
  note?: string;
}

export interface CabinetItem {
  id: string;
  slug: string;
  status: "in_use" | "reserve";
  left: number;
  /** Units used per day per prescription; 0 means as-needed only */
  perDay: number;
  expiry: string;
}

export interface Reminder {
  id: string;
  slug: string;
  time: string;
  usage: string;
  on: boolean;
  today: "pending" | "taken" | "skipped";
}

export interface ChatMessage {
  id: string;
  from: "customer" | "pharmacist";
  text: string;
  at: string;
}

export interface SideEffectReport {
  id: string;
  patient: string;
  slug: string;
  symptom: string;
  level: "mild" | "moderate" | "severe";
  since: string;
  status: "new" | "replied";
  reply?: string;
}

export interface Follower {
  id: string;
  name: string;
  relation: string;
  kind: "family" | "doctor";
  shares: { schedule: boolean; prescriptions: boolean; sideEffects: boolean };
}

export interface Appointment {
  id: string;
  place: string;
  reason: string;
  date: string;
  remind: boolean;
}

export interface Account {
  id: string;
  name: string;
  email: string;
  role: Role;
  license?: string;
  state: "active" | "pending_verification" | "suspended";
}

export type AddressLabel = "home" | "office" | "other";

export interface AddressEntry {
  id: string;
  recipient: string;
  phone: string;
  city: string;
  district: string;
  ward: string;
  street: string;
  label: AddressLabel;
  isDefault: boolean;
}

export interface PersonalProfile {
  phone: string;
  gender: "male" | "female" | "other";
  birth: string;
  blood: string;
  allergies: string[];
  conditions: string[];
  note: string;
}
