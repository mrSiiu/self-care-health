import {
  Backpack,
  Bell,
  CalendarClock,
  ClipboardCheck,
  FileText,
  House,
  IdCard,
  LayoutDashboard,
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
  customer: { label: "Người dùng", home: "/overview" },
  pharmacist: { label: "Dược sĩ", home: "/pharmacist" },
  doctor: { label: "Bác sĩ", home: "/doctor" },
  admin: { label: "Quản trị", home: "/admin" },
};

const home: NavItem = { href: "/", label: "Trang chủ", icon: House };
const search: NavItem = { href: "/medicines", label: "Tra cứu thuốc", icon: Search };
const regCheck: NavItem = { href: "/registration-check", label: "Kiểm tra số đăng ký", icon: ShieldCheck };

/** Navigation shown to unauthenticated visitors */
export const GUEST_NAV: NavItem[] = [home, search, regCheck];

/** Primary top-level navigation items per role */
export const MAIN_NAV: Record<Role, NavItem[]> = {
  customer: [
    { href: "/overview", label: "Tổng quan", icon: LayoutDashboard },
    { href: "/submit-prescription", label: "Gửi đơn", icon: ScanLine },
    { href: "/cabinet", label: "Tủ thuốc", icon: Pill },
    { href: "/reminders", label: "Lịch nhắc", icon: Bell },
    search,
  ],
  pharmacist: [
    home,
    { href: "/pharmacist", label: "Hàng chờ duyệt", icon: ClipboardCheck },
    search,
    regCheck,
  ],
  doctor: [home, { href: "/doctor", label: "Phản ánh khi dùng thuốc", icon: Stethoscope }, search],
  admin: [
    home,
    { href: "/admin", label: "Tài khoản và xác minh", icon: UserCheck },
    { href: "/admin/catalog", label: "Danh mục thuốc", icon: Pill },
  ],
};

/** Secondary items displayed under the "More" menu for customers */
export const MORE_NAV: NavGroup[] = [
  {
    title: "Đơn và mua thuốc",
    items: [
      { href: "/prescriptions", label: "Ví đơn thuốc", icon: FileText },
      { href: "/orders", label: "Đơn của tôi", icon: Package },
      regCheck,
    ],
  },
  {
    title: "Theo dõi khi xa nhà",
    items: [
      { href: "/refills", label: "Sắp hết và tái khám", icon: CalendarClock },
      { href: "/travel", label: "Thuốc mang đi nước ngoài", icon: Backpack },
      { href: "/emergency-card", label: "Thẻ sức khỏe khẩn cấp", icon: IdCard },
      { href: "/care-circle", label: "Người thân và bác sĩ", icon: Users },
    ],
  },
];

/** Post-login destination: keep allowed return path or redirect to the role's home route */
export function landingPath(role: Role, next: string | null) {
  const items = [...MAIN_NAV[role], ...(role === "customer" ? MORE_NAV.flatMap((g) => g.items) : [])];
  const allowed = [
    "/account",
    "/account/profile",
    "/account/addresses",
    ...items.map((i) => i.href),
  ];
  if (role === "customer") {
    allowed.push(
      "/cart",
      "/account/orders",
      "/account/prescriptions",
      "/account/reminders",
      "/account/cabinet",
      "/account/refills",
      "/account/health-profile",
    );
  }
  const medicine = !!next && /^\/medicines\/[a-z0-9-]+$/.test(next);
  return next && (medicine || allowed.includes(next)) ? next : ROLES[role].home;
}
