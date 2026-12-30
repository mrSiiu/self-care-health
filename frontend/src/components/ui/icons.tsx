import { cx } from "@/lib/utils";

/**
 * Hệ icon Flaticon UIcons — Solid Rounded (`@flaticon/flaticon-uicons`, `fi fi-sr-*`).
 * Giữ giao diện prop tương thích (`className`, `aria-hidden`, `strokeWidth` tùy chọn bị bỏ qua).
 */
export interface IconProps extends React.HTMLAttributes<HTMLElement> {
  strokeWidth?: number;
}

export type AppIcon = React.ComponentType<IconProps>;

export function UiIcon({
  name,
  className,
  strokeWidth: _strokeWidth,
  ...rest
}: IconProps & { name: string }) {
  void _strokeWidth;
  return <i className={cx("fi ui-icon shrink-0", `fi-sr-${name}`, className)} {...rest} />;
}

const makeIcon = (name: string): AppIcon => {
  const Icon: AppIcon = (props) => <UiIcon name={name} {...props} />;
  Icon.displayName = `Flaticon(${name})`;
  return Icon;
};

export const AlertTriangle = makeIcon("triangle-warning");
export const ArrowRight = makeIcon("arrow-right");
export const Backpack = makeIcon("backpack");
export const Bell = makeIcon("bell");
export const Bolt = makeIcon("bolt");
export const Bot = makeIcon("chatbot");
export const CalendarClock = makeIcon("calendar-clock");
export const CalendarPlus = makeIcon("calendar-plus");
export const CalendarX2 = makeIcon("calendar-xmark");
export const Camera = makeIcon("camera");
export const Check = makeIcon("check");
export const CheckCircle2 = makeIcon("check-circle");
export const ChevronDown = makeIcon("angle-small-down");
export const ChevronLeft = makeIcon("angle-small-left");
export const ChevronRight = makeIcon("angle-small-right");
export const CircleAlert = makeIcon("exclamation");
export const CircleCheck = makeIcon("check-circle");
export const ClipboardCheck = makeIcon("clipboard-check");
export const Clock = makeIcon("clock");
export const Droplets = makeIcon("raindrops");
export const Eye = makeIcon("eye");
export const EyeOff = makeIcon("eye-crossed");
export const FileCheck2 = makeIcon("document-signed");
export const FileText = makeIcon("document");
export const FileUp = makeIcon("file-upload");
export const HeartPulse = makeIcon("heart-rate");
export const House = makeIcon("home");
export const IdCard = makeIcon("id-badge");
export const ImageOff = makeIcon("image-slash");
export const Info = makeIcon("info");
export const KeyRound = makeIcon("key");
export const LayoutDashboard = makeIcon("apps");
export const Lock = makeIcon("lock");
export const LogIn = makeIcon("sign-in-alt");
export const LogOut = makeIcon("sign-out-alt");
export const Mail = makeIcon("envelope");
export const MapPin = makeIcon("marker");
export const Menu = makeIcon("menu-burger");
export const MessageCircle = makeIcon("comment-alt");
export const MessageSquareWarning = makeIcon("comment-exclamation");
export const Minus = makeIcon("minus");
export const Package = makeIcon("box-alt");
export const PackageCheck = makeIcon("box-check");
export const PackageOpen = makeIcon("box-open");
export const Pause = makeIcon("pause");
export const Phone = makeIcon("phone-call");
export const Pill = makeIcon("capsules");
export const Play = makeIcon("play");
export const Plus = makeIcon("plus");
export const Printer = makeIcon("print");
export const RotateCcw = makeIcon("rotate-left");
export const ScanLine = makeIcon("qr-scan");
export const Search = makeIcon("search");
export const Send = makeIcon("paper-plane");
export const Share2 = makeIcon("share");
export const ShieldAlert = makeIcon("shield-exclamation");
export const ShieldCheck = makeIcon("shield-check");
export const ShoppingCart = makeIcon("shopping-cart");
export const Sparkles = makeIcon("sparkles");
export const Stethoscope = makeIcon("stethoscope");
export const Store = makeIcon("shop");
export const Thermometer = makeIcon("thermometer-half");
export const Trash2 = makeIcon("trash");
export const TriangleAlert = makeIcon("triangle-warning");
export const Undo2 = makeIcon("undo");
export const UserCheck = makeIcon("user-check");
export const UserPlus = makeIcon("user-add");
export const UserRound = makeIcon("user");
export const Users = makeIcon("users");
export const Wind = makeIcon("wind");
export const X = makeIcon("cross-small");
