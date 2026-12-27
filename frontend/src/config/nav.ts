import {
  Backpack,
  Bell,
  CalendarClock,
  ClipboardCheck,
  FileText,
  House,
  IdCard,
  LayoutDashboard,
  MessageCircle,
  Package,
  Pill,
  ScanLine,
  Search,
  ShieldCheck,
  Stethoscope,
  UserCheck,
  Users,
  type AppIcon,
} from "@/components/ui/icons";
import type { Role } from "@/types";

export interface NavItem {
  href: string;
  label: string;
  icon: AppIcon;
}
export interface NavGroup {
  title: string;
  items: NavItem[];
}

export const ROLES: Record<Role, { label: string; home: string }> = {
  "nguoi-dung": { label: "Người dùng", home: "/tong-quan" },
  "duoc-si": { label: "Dược sĩ", home: "/duoc-si" },
  "bac-si": { label: "Bác sĩ", home: "/bac-si" },
  "quan-tri": { label: "Quản trị", home: "/quan-tri" },
};

const home: NavItem = { href: "/", label: "Trang chủ", icon: House };
const search: NavItem = { href: "/tra-cuu", label: "Tra cứu thuốc", icon: Search };
const regCheck: NavItem = { href: "/kiem-tra-so-dang-ky", label: "Kiểm tra số đăng ký", icon: ShieldCheck };

/** Menu khi chưa đăng nhập */
export const GUEST_NAV: NavItem[] = [home, search, regCheck];

/** Mục hiện thẳng trên thanh menu */
export const MAIN_NAV: Record<Role, NavItem[]> = {
  "nguoi-dung": [
    { href: "/tong-quan", label: "Tổng quan", icon: LayoutDashboard },
    { href: "/gui-don", label: "Gửi đơn", icon: ScanLine },
    { href: "/tu-thuoc", label: "Tủ thuốc", icon: Pill },
    { href: "/lich-nhac", label: "Lịch nhắc", icon: Bell },
    search,
  ],
  "duoc-si": [
    home,
    { href: "/duoc-si", label: "Hàng chờ duyệt", icon: ClipboardCheck },
    { href: "/tu-van", label: "Tin nhắn tư vấn", icon: MessageCircle },
    search,
    regCheck,
  ],
  "bac-si": [home, { href: "/bac-si", label: "Phản ánh khi dùng thuốc", icon: Stethoscope }, search],
  "quan-tri": [
    home,
    { href: "/quan-tri", label: "Tài khoản và xác minh", icon: UserCheck },
    { href: "/quan-tri/danh-muc", label: "Danh mục thuốc", icon: Pill },
  ],
};

/** Mục trong menu "Thêm" của người dùng */
export const MORE_NAV: NavGroup[] = [
  {
    title: "Đơn và mua thuốc",
    items: [
      { href: "/vi-don", label: "Ví đơn thuốc", icon: FileText },
      { href: "/don-cua-toi", label: "Đơn của tôi", icon: Package },
      { href: "/tu-van", label: "Tư vấn dược sĩ", icon: MessageCircle },
      regCheck,
    ],
  },
  {
    title: "Theo dõi khi xa nhà",
    items: [
      { href: "/sap-het", label: "Sắp hết và tái khám", icon: CalendarClock },
      { href: "/mang-di-nuoc-ngoai", label: "Thuốc mang đi nước ngoài", icon: Backpack },
      { href: "/the-khan-cap", label: "Thẻ sức khỏe khẩn cấp", icon: IdCard },
      { href: "/theo-doi", label: "Người thân và bác sĩ", icon: Users },
    ],
  },
];

/** Nơi đến sau khi đăng nhập: trang đang xem dở nếu vai trò đó vào được, còn lại về trang chính */
export function landingPath(role: Role, next: string | null) {
  const items = [...MAIN_NAV[role], ...(role === "nguoi-dung" ? MORE_NAV.flatMap((g) => g.items) : [])];
  const allowed = ["/tai-khoan", ...items.map((i) => i.href)];
  if (role === "nguoi-dung") allowed.push("/gio-hang");
  const medicine = !!next && /^\/tra-cuu\/[a-z0-9-]+$/.test(next);
  return next && (medicine || allowed.includes(next)) ? next : ROLES[role].home;
}
