import {
  CalendarClock,
  CalendarPlus,
  FileText,
  IdCard,
  MapPin,
  Package,
  Pill,
  UserRound,
  type AppIcon,
} from "@/components/ui/icons";

export interface PersonalNavItem {
  href: string;
  aliases?: string[];
  label: string;
  shortLabel: string;
  desc: string;
  icon: AppIcon;
  customerOnly: boolean;
}

export const PERSONAL_NAV: PersonalNavItem[] = [
  {
    href: "/account",
    aliases: ["/account/profile"],
    label: "Thông tin cá nhân",
    shortLabel: "Thông tin",
    desc: "Hồ sơ tài khoản, liên hệ và ghi chú an toàn",
    icon: UserRound,
    customerOnly: false,
  },
  {
    href: "/account/orders",
    label: "Đơn hàng của tôi",
    shortLabel: "Đơn hàng",
    desc: "Theo dõi trạng thái giữ quầy & giao hàng",
    icon: Package,
    customerOnly: true,
  },
  {
    href: "/account/prescriptions",
    label: "Đơn thuốc của tôi",
    shortLabel: "Đơn thuốc",
    desc: "Ví đơn bác sĩ, phiếu tư vấn và kết quả duyệt",
    icon: FileText,
    customerOnly: true,
  },
  {
    href: "/account/addresses",
    label: "Quản lý sổ địa chỉ",
    shortLabel: "Sổ địa chỉ",
    desc: "Địa chỉ giao hàng và chi nhánh nhận tại quầy",
    icon: MapPin,
    customerOnly: false,
  },
  {
    href: "/account/reminders",
    label: "Lịch nhắc uống thuốc",
    shortLabel: "Lịch nhắc",
    desc: "Cữ uống trong ngày và múi giờ khi xa nhà",
    icon: CalendarClock,
    customerOnly: true,
  },
  {
    href: "/account/cabinet",
    label: "Tủ thuốc của tôi",
    shortLabel: "Tủ thuốc",
    desc: "Thuốc đang dùng, dự trữ, hạn dùng & trùng hoạt chất",
    icon: Pill,
    customerOnly: true,
  },
  {
    href: "/account/refills",
    label: "Lịch tái khám & sắp hết",
    shortLabel: "Tái khám",
    desc: "Dự tính ngày hết thuốc và lịch hẹn bác sĩ",
    icon: CalendarPlus,
    customerOnly: true,
  },
  {
    href: "/account/health-profile",
    label: "Hồ sơ sức khỏe & Chia sẻ",
    shortLabel: "Hồ sơ",
    desc: "Thẻ khẩn cấp, người thân & phản ánh thuốc",
    icon: IdCard,
    customerOnly: true,
  },
];

export function isPersonalNavActive(item: PersonalNavItem, pathname: string): boolean {
  if (pathname === item.href) return true;
  if (item.aliases?.includes(pathname)) return true;
  return item.href !== "/account" && pathname.startsWith(`${item.href}/`);
}

export function findPersonalNav(pathname: string): PersonalNavItem {
  return PERSONAL_NAV.find((item) => isPersonalNavActive(item, pathname)) ?? PERSONAL_NAV[0];
}
