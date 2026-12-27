export type Role = "nguoi-dung" | "duoc-si" | "bac-si" | "quan-tri";

export interface Medicine {
  slug: string;
  name: string;
  /** Hoạt chất, dùng để kiểm tra trùng và dị ứng */
  ingredients: string[];
  /** Tên quốc tế để in danh sách mang đi nước ngoài */
  nameEn: string;
  form: string;
  group: string;
  /** true: thuốc kê đơn */
  rx: boolean;
  regNo: string;
  maker: string;
  price: number;
  pack: string;
  /** Số đơn vị (viên, gói, chai) trong một hộp */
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
  /** slug thuốc còn hàng */
  stock: string[];
}

export type RxStatus = "cho-duyet" | "da-duyet" | "can-bo-sung";

export interface RxLine {
  name: string;
  slug?: string;
  strength: string;
  /** Chép nguyên văn từ đơn của bác sĩ */
  usage: string;
  qty: number;
  unit: string;
}

export interface Prescription {
  id: string;
  /** Phiếu dược sĩ chỉ chứa thuốc không kê đơn (L2) */
  kind: "don-bac-si" | "phieu-duoc-si";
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
  /** Mã ảnh trong kho ảnh đơn thuốc; bỏ trống thì dùng đơn mẫu */
  imageId?: string;
}

export type OrderStatus = "dang-chuan-bi" | "san-sang" | "hoan-thanh" | "da-huy";

export interface CartItem {
  slug: string;
  qty: number;
}

export interface Order {
  id: string;
  /** Đơn đã duyệt mà đơn đặt này dựa vào (L1) */
  prescriptionId: string;
  createdAt: string;
  method: "giao" | "giu";
  place: string;
  items: CartItem[];
  status: OrderStatus;
  note?: string;
}

export interface CabinetItem {
  id: string;
  slug: string;
  status: "dang-dung" | "du-tru";
  left: number;
  /** Số đơn vị mỗi ngày theo đơn; 0 là chỉ dùng khi cần */
  perDay: number;
  expiry: string;
}

export interface Reminder {
  id: string;
  slug: string;
  time: string;
  usage: string;
  on: boolean;
  today: "cho" | "da-uong" | "bo-qua";
}

export interface ChatMessage {
  id: string;
  from: "nguoi-dung" | "duoc-si";
  text: string;
  at: string;
}

export interface SideEffectReport {
  id: string;
  patient: string;
  slug: string;
  symptom: string;
  level: "nhe" | "vua" | "nang";
  since: string;
  status: "moi" | "da-tra-loi";
  reply?: string;
}

export interface Follower {
  id: string;
  name: string;
  relation: string;
  kind: "nguoi-than" | "bac-si";
  shares: { lichUong: boolean; donThuoc: boolean; phanAnh: boolean };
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
  state: "hoat-dong" | "cho-xac-minh" | "da-khoa";
}
