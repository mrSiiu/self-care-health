"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { images } from "@/assets/images";
import { SafeImage } from "@/components/media/safe-image";
import { Badge, Notice, RxBadge } from "@/components/ui";
import {
  Bolt,
  Bot,
  Check,
  ChevronDown,
  ChevronRight,
  ClipboardCheck,
  Clock,
  FileUp,
  MapPin,
  Minus,
  Package,
  PackageCheck,
  Phone,
  Plus,
  Share2,
  ShieldCheck,
  ShoppingCart,
  Store,
} from "@/components/ui/icons";
import { requestOpenAssistant } from "@/features/assistant/assistant-widget";
import { requestOpenAuth } from "@/features/auth/auth-drawer";
import { requestOpenConsultation } from "@/features/consultation/consultation-widget";
import { BuyButton } from "@/features/medicines/buy-button";
import { packshotForMedicine } from "@/features/medicines/packshot";
import { requestOpenCart } from "@/features/orders/cart-drawer";
import { cx, money } from "@/lib/utils";
import { useStore } from "@/store";
import { canBuy, maxQty, packsByPrescription, purchaseAction } from "@/store/rules";
import type { Medicine } from "@/types";

export interface OrderMedicineModel {
  source: "api" | "demo";
  slug: string;
  name: string;
  rx: boolean;
  price: number;
  pack: string | null;
  dosageForm: string | null;
  registrationNumber: string | null;
  maker: string | null;
  group: string | null;
  summary: string | null;
  ingredients: { name: string; strength?: string | null }[];
  cautions: string[];
  storage: string;
  branches: {
    id: string;
    name: string;
    address?: string | null;
    hours?: string | null;
    phone?: string | null;
    distanceKm?: number | null;
  }[];
  related: {
    slug: string;
    name: string;
    pack?: string | null;
    price: number;
    rx: boolean;
  }[];
  demoMedicine?: Medicine;
}

const RECOMMENDED_CATEGORIES = [
  { label: "Giảm đau & Hạ sốt", sub: "Paracetamol, Ibuprofen", href: "/medicines?q=Paracetamol", img: images.cat_pain_fever },
  { label: "Cảm cúm & Sổ mũi", sub: "Hỗ trợ triệu chứng thông thường", href: "/medicines?q=Loratadine", img: images.cat_cold_flu },
  { label: "Tiêu hóa & Dạ dày", sub: "Thuốc dạ dày, men vi sinh", href: "/medicines?q=Omeprazole", img: images.cat_digestive },
  { label: "Dị ứng & Mẩn ngứa", sub: "Cetirizine, Fexofenadine", href: "/medicines?q=Cetirizine", img: images.cat_allergy },
];

const PRECAUTIONS = [
  {
    id: "pregnancy",
    title: "Mang thai & cho con bú",
    status: "Cần hỏi dược sĩ",
    tone: "amber" as const,
    body: "Trao đổi với bác sĩ hoặc dược sĩ trước khi sử dụng bất kỳ loại thuốc nào nếu bạn đang mang thai, dự định mang thai hoặc cho con bú.",
  },
  {
    id: "allergy",
    title: "Dị ứng & thuốc đang dùng",
    status: "Cần hỏi dược sĩ",
    tone: "amber" as const,
    body: "Khai báo đầy đủ các hoạt chất đã từng gây dị ứng và toàn bộ thuốc/thực phẩm bổ sung bạn đang dùng khi gửi đơn hoặc nhờ dược sĩ tư vấn.",
  },
  {
    id: "dosage",
    title: "Liều dùng & thời gian dùng",
    status: "Theo đơn & HDSD",
    tone: "teal" as const,
    body: "Trang này không tự đưa liều dùng. Hãy dùng đúng theo đơn bác sĩ, tờ hướng dẫn trong hộp thuốc hoặc chỉ dẫn trực tiếp của dược sĩ.",
  },
  {
    id: "redflag",
    title: "Dấu hiệu bất thường",
    status: "Đi khám ngay",
    tone: "danger" as const,
    body: "Ngừng dùng và liên hệ cơ sở y tế ngay khi có dấu hiệu nghiêm trọng như khó thở, sưng mặt/họng, phát ban lan nhanh hoặc choáng váng.",
  },
];

const FAQS = [
  {
    q: "Thuốc này có cần đơn bác sĩ để đặt không?",
    a: "Thuốc kê đơn bắt buộc có đơn bác sĩ còn hạn 5 ngày đã được dược sĩ duyệt và chỉ nhận, thanh toán tại quầy. Thuốc không kê đơn vẫn đi qua bước dược sĩ xác nhận phiếu trước khi đặt theo quy định của hệ thống.",
  },
  {
    q: "Giá hiển thị có thay đổi khi tôi xác nhận đặt không?",
    a: "Giá cuối cùng và tổng tiền đơn hàng luôn được backend kiểm tra lại từ bảng giá hiện hành cùng tồn kho theo lô ngay tại thời điểm bạn xác nhận đặt.",
  },
  {
    q: "Tôi có thể nhờ trợ lý AI chọn giúp thuốc hoặc liều dùng không?",
    a: "Không. Trợ lý AI chỉ hỗ trợ thu thập thông tin triệu chứng, tóm tắt và chuyển tiếp cho dược sĩ khi bạn đồng ý. AI không chẩn đoán, kê đơn hay thêm thuốc vào giỏ.",
  },
  {
    q: "Làm sao để kiểm tra số đăng ký thuốc?",
    a: "Bạn có thể đối chiếu số đăng ký ngay trên bao bì hoặc dùng trang Kiểm tra số đăng ký của Trạm Thuốc Xa Nhà (dữ liệu đối chiếu từ Cục Quản lý Dược – Bộ Y tế).",
  },
];

export function MedicineOrderView({ item }: { item: OrderMedicineModel }) {
  const { account, state, cart, addToCart, setQty } = useStore();
  const router = useRouter();
  const [copied, setCopied] = useState(false);
  const [openPrecaution, setOpenPrecaution] = useState<string | null>("pregnancy");
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [activeSection, setActiveSection] = useState("tong-quan");
  const [buyQty, setBuyQty] = useState(1);

  const sections = [
    { id: "tong-quan", label: "Tổng quan & đặt thuốc" },
    { id: "hoat-chat", label: "Thông tin & hoạt chất" },
    { id: "luu-y", label: "Lưu ý an toàn" },
    { id: "bao-quan", label: "Bảo quản" },
    { id: "quy-trinh-dat", label: "Quy trình duyệt & nhận" },
    { id: "nha-thuoc", label: "Chi nhánh nhà thuốc" },
    { id: "faq", label: "Câu hỏi thường gặp" },
    ...(item.related.length > 0 ? [{ id: "thuoc-lien-quan", label: "Thuốc cùng nhóm / hoạt chất" }] : []),
  ];

  useEffect(() => {
    const ids = [
      "tong-quan",
      "hoat-chat",
      "luu-y",
      "bao-quan",
      "quy-trinh-dat",
      "nha-thuoc",
      "faq",
      ...(item.related.length > 0 ? ["thuoc-lien-quan"] : []),
    ];
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.find((e) => e.isIntersecting);
        if (visible?.target.id) {
          setActiveSection(visible.target.id);
        }
      },
      { rootMargin: "-130px 0px -60% 0px", threshold: 0.05 },
    );
    for (const id of ids) {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    }
    return () => observer.disconnect();
  }, [item.related.length]);

  function handleShare() {
    const url = `${window.location.origin}${window.location.pathname}`;
    if (navigator.clipboard?.writeText) {
      void navigator.clipboard.writeText(url).then(() => {
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      });
    }
  }

  const packshot = packshotForMedicine(item.group, item.rx, item.name);
  const isStaff = !!account && account.role !== "customer";
  const demoMed = item.source === "demo" ? item.demoMedicine : undefined;
  const demoAction = demoMed ? purchaseAction(state, demoMed.slug, !!account) : null;
  const demoMax = demoMed ? maxQty(state, demoMed.slug) : 0;
  const demoInCart = demoMed ? (cart.find((c) => c.slug === demoMed.slug)?.qty ?? 0) : 0;
  const demoAvail = Math.max(0, demoMax - demoInCart);
  const clampedBuyQty = Math.min(Math.max(1, buyQty), Math.max(1, demoAvail));
  const demoPrimaryRx = demoMed ? packsByPrescription(state, demoMed.slug)[0] : undefined;

  const statusReason: Record<string, string> = {
    SIGN_IN: "Đăng nhập để kiểm tra đơn đã duyệt và mở nút đặt mua cho sản phẩm này.",
    SUBMIT_PRESCRIPTION: "Thuốc kê đơn cần ảnh đơn bác sĩ còn hạn 5 ngày đã được dược sĩ duyệt (luật L1, L2).",
    CONSULT_PHARMACIST: "Thuốc không kê đơn cần dược sĩ xác nhận phiếu tư vấn trước khi thêm vào giỏ (luật L1).",
    PRESCRIPTION_EXPIRED: "Đơn đã duyệt cho thuốc này đã quá hạn 5 ngày kể từ ngày kê. Hãy tái khám để cập nhật đơn mới.",
  };

  const metaCols = [
    { label: "SỐ ĐĂNG KÝ", value: item.registrationNumber || "Đang cập nhật" },
    { label: "DẠNG BÀO CHẾ", value: item.dosageForm || "—" },
    { label: item.maker ? "NHÀ SẢN XUẤT" : "QUY CÁCH", value: item.maker || item.pack || "—" },
  ];

  return (
    <div className="space-y-5">
      {/* Breadcrumb & nguồn dữ liệu */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <nav aria-label="Đường dẫn trang" className="flex flex-wrap items-center gap-1.5 text-sm text-pe-muted">
          <Link href="/" className="hover:text-pe-teal">
            Trang chủ
          </Link>
          <ChevronRight aria-hidden className="size-3.5 text-pe-subtle" />
          <Link href="/medicines" className="hover:text-pe-teal">
            Tra cứu thuốc
          </Link>
          <ChevronRight aria-hidden className="size-3.5 text-pe-subtle" />
          <span className="font-semibold text-pe-teal">{item.name}</span>
        </nav>
        <Badge tone={item.source === "api" ? "teal" : "amber"}>
          {item.source === "api" ? "Kết nối API · Danh mục DAV" : "Dữ liệu minh họa"}
        </Badge>
      </div>

      {/* Bố cục 3 cột giống PharmEasy PDP */}
      <div className="grid items-start gap-6 lg:grid-cols-[200px_minmax(0,1fr)_295px] xl:grid-cols-[220px_minmax(0,1fr)_330px]">
        {/* Cột trái: Nguồn đối chiếu & Mục lục nhanh sticky */}
        <aside className="hidden lg:sticky lg:top-32 lg:flex lg:flex-col lg:gap-4">
          <div className="rounded-card border border-pe-border bg-white p-4">
            <p className="text-xs font-semibold tracking-wider text-pe-muted uppercase">
              Nguồn đối chiếu
            </p>
            <p className="mt-1.5 text-sm font-semibold text-pe-ink">
              {item.source === "api" ? "Cục Quản lý Dược – Bộ Y tế" : "Danh mục mẫu cục bộ"}
            </p>
            <div className="my-3 h-px bg-pe-border" />
            <p className="text-xs font-semibold tracking-wider text-pe-muted uppercase">
              Kiểm soát chuyên môn
            </p>
            <div className="mt-2 flex items-center gap-2.5">
              <SafeImage
                src={images.pharmacist_avatar}
                alt="Dược sĩ"
                round
                className="size-9 shrink-0"
                sizes="36px"
              />
              <span className="text-xs leading-4 text-pe-ink">
                <strong className="block">Dược sĩ phụ trách</strong>
                <span className="text-pe-muted">Duyệt đơn trước khi đặt</span>
              </span>
            </div>
          </div>

          <nav
            aria-label="Mục lục thông tin thuốc"
            className="rounded-card border border-pe-border bg-white p-4"
          >
            <p className="mb-2.5 text-sm font-bold text-pe-ink">Mục lục nhanh</p>
            <ul className="space-y-0.5">
              {sections.map((sec) => {
                const isActive = activeSection === sec.id;
                return (
                  <li key={sec.id}>
                    <a
                      href={`#${sec.id}`}
                      onClick={() => setActiveSection(sec.id)}
                      className={cx(
                        "block rounded-md px-2.5 py-2 text-xs leading-4 transition-colors",
                        isActive
                          ? "bg-pe-teal-soft font-bold text-pe-teal"
                          : "font-medium text-pe-muted hover:bg-pe-surface hover:text-pe-ink",
                      )}
                    >
                      {sec.label}
                    </a>
                  </li>
                );
              })}
            </ul>
          </nav>

          <div className="rounded-card border border-pe-border bg-white p-4">
            <p className="text-xs font-bold text-pe-ink">Cần trao đổi thêm?</p>
            <p className="mt-1 text-xs leading-4.5 text-pe-muted">
              Mở trợ lý AI để tóm tắt thông tin và chuyển dược sĩ khi bạn đồng ý.
            </p>
            <button
              type="button"
              onClick={requestOpenAssistant}
              className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-field border border-pe-teal/30 bg-pe-teal-soft px-3 py-2 text-xs font-semibold text-pe-teal transition-colors hover:bg-pe-teal hover:text-white"
            >
              <Bot aria-hidden className="size-3.5" /> Mở trợ lý AI
            </button>
          </div>
        </aside>

        {/* Cột giữa: Thẻ đặt thuốc & chi tiết lâm sàng */}
        <article className="min-w-0 space-y-6">
          {/* StickyAnchorNav ngang trên di động */}
          <nav
            aria-label="Chuyển nhanh mục thông tin"
            className="sticky top-16 z-20 -mx-1 flex gap-2 overflow-x-auto rounded-card border border-pe-border bg-white/95 p-2 shadow-card backdrop-blur-xs lg:hidden"
          >
            {sections.map((sec) => {
              const isActive = activeSection === sec.id;
              return (
                <a
                  key={sec.id}
                  href={`#${sec.id}`}
                  onClick={() => setActiveSection(sec.id)}
                  className={cx(
                    "inline-flex min-h-10 shrink-0 items-center rounded-full px-3.5 text-xs font-semibold whitespace-nowrap transition-colors",
                    isActive
                      ? "bg-pe-teal text-white"
                      : "bg-pe-surface text-pe-body hover:bg-pe-teal-soft hover:text-pe-teal",
                  )}
                >
                  {sec.label}
                </a>
              );
            })}
          </nav>

          {/* 1. Product Hero & Order Box */}
          <section
            id="tong-quan"
            className="scroll-mt-32 rounded-card border border-pe-border bg-white p-5 sm:p-6"
          >
            <div className="grid gap-5 sm:grid-cols-[minmax(0,1fr)_200px]">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <RxBadge rx={item.rx} />
                  {item.group && <Badge tone="gray">{item.group}</Badge>}
                </div>
                <h1 className="mt-3 text-[22px] leading-[1.3] font-bold text-pe-ink sm:text-[28px]">
                  {item.name}
                </h1>
                {item.pack && <p className="mt-1 text-sm text-pe-muted">{item.pack}</p>}
                {item.summary && (
                  <p className="mt-2.5 max-w-[70ch] text-base leading-[1.6] font-normal text-pe-body">
                    {item.summary}
                  </p>
                )}

                {/* Giá do backend / danh mục quyết định */}
                <div className="mt-4">
                  <p className="text-lg leading-[1.2] font-bold text-pe-teal tabular-nums sm:text-xl">
                    {money(Number(item.price))}
                    <span className="ml-1.5 text-sm font-medium text-pe-muted">
                      / {item.pack ? item.pack.split(" ")[0].toLowerCase() : "đơn vị"}
                    </span>
                  </p>
                  <p className="mt-0.5 text-xs text-pe-muted">
                    Giá tham chiếu đơn vị; tổng tiền cuối cùng do backend xác nhận khi đặt.
                  </p>
                </div>

                {/* Chọn quy cách đóng gói (Unit Selector dạng pill radio) */}
                <div className="mt-4">
                  <p className="mb-2 text-xs font-semibold tracking-wider text-pe-muted uppercase">
                    Quy cách
                  </p>
                  <div role="radiogroup" aria-label="Quy cách" className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      role="radio"
                      aria-checked="true"
                      className="inline-flex min-h-11 items-center gap-2 rounded-full border-2 border-pe-teal bg-pe-teal-soft px-4 py-2 text-sm font-semibold text-pe-teal-dark"
                    >
                      <Check aria-hidden className="size-4 text-pe-teal" />
                      <span>{item.pack || item.dosageForm || "Đơn vị chuẩn"}</span>
                      <span className="text-xs font-medium text-pe-muted tabular-nums">
                        · {money(Number(item.price))}
                      </span>
                    </button>
                  </div>
                </div>

                {/* Hình thức nhận hàng hỗ trợ */}
                <div className="mt-4 flex flex-wrap gap-2">
                  {!item.rx && (
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-pe-teal/25 bg-pe-teal-soft px-3 py-1 text-xs font-semibold text-pe-teal">
                      <Package aria-hidden className="size-3.5" /> Giao tận nơi (COD)
                    </span>
                  )}
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-pe-border bg-pe-surface px-3 py-1 text-xs font-semibold text-pe-ink">
                    <Store aria-hidden className="size-3.5 text-pe-teal" />
                    {item.rx ? "Giữ & thanh toán tại quầy (bắt buộc)" : "Nhận tại quầy"}
                  </span>
                </div>

                {/* Dải tóm tắt nhanh */}
                <div className="mt-4 inline-flex flex-wrap items-center gap-2 rounded-field bg-pe-surface px-3 py-2 text-xs text-pe-ink">
                  <Bolt aria-hidden className="size-4 text-pe-teal" />
                  <span>
                    {item.rx ? (
                      <>
                        <strong>Thuốc kê đơn:</strong> giữ hàng &amp; nhận tại quầy sau khi dược sĩ duyệt đơn.
                      </>
                    ) : (
                      <>
                        <strong>Không kê đơn:</strong> giao tận nơi hoặc nhận tại quầy sau bước dược sĩ duyệt phiếu.
                      </>
                    )}
                  </span>
                </div>
              </div>

              {/* Khung ảnh studio & nút chia sẻ */}
              <div className="flex flex-col items-center sm:items-end">
                <div className="relative aspect-[4/3] w-full max-w-[220px] overflow-hidden rounded-card border border-pe-border bg-pe-surface">
                  <SafeImage
                    src={packshot}
                    alt={`Hình minh họa nhóm sản phẩm cho ${item.name}`}
                    preload
                    bleed
                    className="h-full w-full"
                    imgClassName="object-cover"
                    sizes="220px"
                  />
                  <span className="absolute bottom-2 left-2 rounded bg-white/90 px-1.5 py-0.5 text-xs font-semibold text-pe-muted border border-pe-border">
                    Ảnh minh họa
                  </span>
                </div>
                <div className="mt-3 flex items-center gap-2">
                  <span
                    className={cx(
                      "grid h-9 min-w-9 place-items-center rounded-full border px-2 text-xs font-bold",
                      item.rx
                        ? "border-pe-coral/40 bg-pe-danger-soft text-pe-danger"
                        : "border-pe-teal/35 bg-pe-teal-soft text-pe-teal",
                    )}
                    title={item.rx ? "Thuốc kê đơn" : "Không kê đơn"}
                  >
                    {item.rx ? "Kê đơn" : "Không kê đơn"}
                  </span>
                  <button
                    type="button"
                    onClick={handleShare}
                    aria-label="Sao chép liên kết thuốc"
                    className="inline-flex h-9 items-center gap-1.5 rounded-full border border-pe-border bg-white px-3 text-xs font-semibold text-pe-ink transition-colors hover:border-pe-teal hover:text-pe-teal"
                  >
                    {copied ? (
                      <>
                        <Check aria-hidden className="size-3.5 text-pe-success" /> Đã sao chép
                      </>
                    ) : (
                      <>
                        <Share2 aria-hidden className="size-3.5" /> Chia sẻ
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>

            {/* 3 cột metadata nhanh */}
            <dl className="mt-5 grid grid-cols-1 divide-y divide-pe-border border-y border-pe-border sm:grid-cols-3 sm:divide-x sm:divide-y-0">
              {metaCols.map((m) => (
                <div key={m.label} className="py-3 sm:px-4 sm:first:pl-0 sm:last:pr-0">
                  <dt className="text-xs font-semibold tracking-wider text-pe-muted uppercase">
                    {m.label}
                  </dt>
                  <dd className="mt-1 truncate text-sm font-semibold text-pe-ink">{m.value}</dd>
                </div>
              ))}
            </dl>

            {/* Nút hành động chính / phụ kiểu trang bán hàng */}
            <div className="mt-5 space-y-3">
              {demoMed && demoAction && !isStaff ? (
                canBuy(demoAction) ? (
                  demoAvail > 0 ? (
                    <>
                      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-pe-border bg-pe-surface/70 px-4 py-3">
                        <div>
                          <p className="text-xs font-bold text-pe-ink">Số lượng muốn đặt</p>
                          <p className="text-xs text-pe-muted">
                            {demoPrimaryRx ? `Đơn ${demoPrimaryRx.prescriptionId} · ` : ""}
                            Còn mua được <strong className="text-pe-ink">{demoAvail}</strong>
                            {demoInCart > 0 ? ` (đã có ${demoInCart} trong giỏ)` : ""}
                          </p>
                        </div>
                        <div className="flex items-center gap-4">
                          <div className="inline-flex items-center rounded-full border border-pe-border-strong bg-white">
                            <button
                              type="button"
                              aria-label="Giảm số lượng"
                              disabled={clampedBuyQty <= 1}
                              onClick={() => setBuyQty((q) => Math.max(1, q - 1))}
                              className="grid size-11 place-items-center rounded-l-full text-pe-ink hover:bg-pe-teal-soft disabled:opacity-35"
                            >
                              <Minus aria-hidden className="size-3.5" />
                            </button>
                            <span className="w-9 text-center text-sm font-bold text-pe-ink tabular-nums">
                              {clampedBuyQty}
                            </span>
                            <button
                              type="button"
                              aria-label="Tăng số lượng"
                              disabled={clampedBuyQty >= demoAvail}
                              onClick={() => setBuyQty((q) => Math.min(demoAvail, q + 1))}
                              className="grid size-11 place-items-center rounded-r-full text-pe-ink hover:bg-pe-teal-soft disabled:opacity-35"
                            >
                              <Plus aria-hidden className="size-3.5" />
                            </button>
                          </div>
                          <div className="text-right">
                            <p className="text-xs text-pe-muted">Tạm tính</p>
                            <p className="text-base font-bold text-pe-teal tabular-nums">
                              {money(clampedBuyQty * Number(item.price))}
                            </p>
                          </div>
                        </div>
                      </div>

                      <div className="grid gap-3 sm:grid-cols-2">
                        <button
                          type="button"
                          onClick={() => {
                            if (addToCart(demoMed.slug, clampedBuyQty)) {
                              router.push("/cart");
                            }
                          }}
                          className="btn btn-primary h-12 w-full justify-center rounded-full text-[15px] font-bold"
                        >
                          {item.rx ? (
                            <>
                              <Store aria-hidden className="size-4.5" /> Giữ tại nhà thuốc ngay
                            </>
                          ) : (
                            <>
                              <Bolt aria-hidden className="size-4.5" /> Mua ngay
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (addToCart(demoMed.slug, clampedBuyQty)) {
                              requestOpenCart();
                            }
                          }}
                          className="btn btn-outline h-12 w-full justify-center rounded-full border-pe-teal bg-pe-teal-soft/50 text-[15px] font-bold text-pe-teal hover:bg-pe-teal hover:text-white"
                        >
                          <ShoppingCart aria-hidden className="size-4.5" /> Thêm vào giỏ
                        </button>
                      </div>
                    </>
                  ) : (
                    <div className="space-y-2.5 rounded-xl border border-pe-teal/30 bg-pe-teal-soft/40 p-4">
                      <p className="text-xs font-semibold text-pe-teal-dark">
                        Bạn đã thêm đủ {demoInCart}/{demoMax} theo đơn được duyệt vào giỏ hàng.
                      </p>
                      <div className="flex flex-wrap items-center gap-3">
                        <div className="inline-flex items-center rounded-full border border-pe-border-strong bg-white">
                          <button
                            type="button"
                            aria-label={`Bớt ${item.name}`}
                            onClick={() => setQty(demoMed.slug, demoInCart - 1)}
                            className="grid size-10 place-items-center rounded-l-full text-pe-ink hover:bg-pe-teal-soft"
                          >
                            <Minus aria-hidden className="size-3.5" />
                          </button>
                          <span className="w-10 text-center text-sm font-bold tabular-nums">
                            {demoInCart}
                          </span>
                          <button
                            type="button"
                            aria-label={`Thêm ${item.name}`}
                            disabled
                            className="grid size-10 place-items-center rounded-r-full text-pe-ink opacity-35"
                          >
                            <Plus aria-hidden className="size-3.5" />
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={requestOpenCart}
                          className="btn btn-primary h-11 flex-1 justify-center rounded-full text-sm font-bold"
                        >
                          <ShoppingCart aria-hidden className="size-4" /> Mở giỏ hàng &amp; đặt thuốc
                        </button>
                      </div>
                    </div>
                  )
                ) : (
                  <>
                    {statusReason[demoAction] && (
                      <p className="rounded-field border border-pe-amber/30 bg-pe-amber-soft/60 px-3.5 py-2.5 text-xs leading-5 text-pe-amber">
                        {statusReason[demoAction]}
                      </p>
                    )}
                    <BuyButton
                      med={demoMed}
                      className="h-12 w-full justify-center rounded-full text-[15px] font-bold"
                    />
                    <button
                      type="button"
                      onClick={requestOpenConsultation}
                      className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-full border border-pe-teal/30 bg-pe-teal-soft px-4 text-sm font-semibold text-pe-teal transition-colors hover:border-pe-teal hover:bg-pe-teal hover:text-white"
                    >
                      Hỏi dược sĩ về thuốc này
                    </button>
                  </>
                )
              ) : item.source === "api" ? (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-pe-border bg-pe-surface/70 px-4 py-2.5 text-xs">
                    <span className="font-semibold text-pe-ink">
                      {item.branches.length > 0
                        ? `${item.branches.length} chi nhánh hỗ trợ kiểm tồn theo lô`
                        : "Kiểm tra tồn kho khi xác nhận đặt"}
                    </span>
                    <Badge tone="teal">Danh mục DAV</Badge>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <Link
                      href={item.rx ? "/submit-prescription" : "/cart"}
                      className={cx(
                        "btn h-12 w-full justify-center rounded-full text-sm font-semibold",
                        item.rx ? "btn-prescription" : "btn-primary",
                      )}
                    >
                      {item.rx ? "Gửi đơn thuốc" : "Đặt từ đơn đã duyệt"}
                    </Link>
                    {item.rx ? (
                      <Link
                        href="/cart"
                        className="btn btn-outline h-12 w-full justify-center rounded-full border-pe-teal bg-pe-teal-soft/40 text-sm font-bold text-pe-teal hover:bg-pe-teal hover:text-white"
                      >
                        Đã có đơn duyệt? Đặt ngay
                      </Link>
                    ) : (
                      <button
                        type="button"
                        onClick={requestOpenConsultation}
                        className="btn btn-outline h-12 w-full justify-center rounded-full border-pe-teal bg-pe-teal-soft/40 text-sm font-bold text-pe-teal hover:bg-pe-teal hover:text-white"
                      >
                        Nhờ dược sĩ tư vấn
                      </button>
                    )}
                  </div>
                  {!account && (
                    <button
                      type="button"
                      onClick={() => requestOpenAuth("login")}
                      className="mt-1 block w-full text-center text-xs font-semibold text-pe-teal hover:underline"
                    >
                      Đăng nhập / Đăng ký để gửi đơn và theo dõi đơn hàng
                    </button>
                  )}
                </>
              ) : null}
            </div>
          </section>

          {/* 2. Dải cam kết tin cậy */}
          <div className="grid gap-3 rounded-card border border-pe-border bg-pe-tint px-4 py-3.5 sm:grid-cols-3">
            {[
              { icon: ShieldCheck, text: "Đối chiếu danh mục DAV" },
              { icon: ClipboardCheck, text: "Dược sĩ kiểm tra đơn" },
              { icon: Store, text: "Giữ tồn theo lô tại chi nhánh" },
            ].map(({ icon: Icon, text }) => (
              <div key={text} className="flex items-center gap-2.5 text-sm font-semibold text-pe-ink">
                <span className="grid size-8 shrink-0 place-items-center rounded-full bg-white text-pe-teal">
                  <Icon aria-hidden className="size-4" />
                </span>
                <span>{text}</span>
              </div>
            ))}
          </div>

          {/* 3. Thông tin chung & hoạt chất */}
          <section
            id="hoat-chat"
            className="scroll-mt-32 rounded-card border border-pe-border bg-white p-5 sm:p-6"
          >
            <h2 className="text-lg leading-[1.4] font-semibold text-pe-ink sm:text-xl">
              Thông tin chung &amp; Hoạt chất
            </h2>
            <dl className="mt-4 divide-y divide-pe-border border-y border-pe-border text-sm">
              <div className="grid grid-cols-[135px_1fr] gap-4 py-3">
                <dt className="text-pe-muted">Hoạt chất</dt>
                <dd className="flex flex-wrap gap-x-2 gap-y-1 font-medium text-pe-ink">
                  {item.ingredients.length ? (
                    item.ingredients.map((ing, idx) => (
                      <Link
                        key={`${ing.name}-${idx}`}
                        href={`/medicines?q=${encodeURIComponent(ing.name)}`}
                        className="font-semibold text-pe-teal underline underline-offset-2 hover:text-pe-teal-dark"
                      >
                        {[ing.name, ing.strength].filter(Boolean).join(" ")}
                        {idx < item.ingredients.length - 1 ? "," : ""}
                      </Link>
                    ))
                  ) : (
                    <span>Chưa ghi hoạt chất</span>
                  )}
                </dd>
              </div>
              <div className="grid grid-cols-[135px_1fr] gap-4 py-3">
                <dt className="text-pe-muted">Quy cách đóng gói</dt>
                <dd className="font-medium text-pe-ink">{item.pack || "—"}</dd>
              </div>
              <div className="grid grid-cols-[135px_1fr] gap-4 py-3">
                <dt className="text-pe-muted">Dạng bào chế</dt>
                <dd className="font-medium text-pe-ink">{item.dosageForm || "—"}</dd>
              </div>
              <div className="grid grid-cols-[135px_1fr] gap-4 py-3">
                <dt className="text-pe-muted">Số đăng ký</dt>
                <dd className="flex flex-wrap items-center gap-3 font-medium text-pe-ink">
                  <span className="tabular-nums">{item.registrationNumber || "—"}</span>
                  <Link href="/registration-check" className="text-xs font-semibold text-pe-teal hover:underline">
                    Kiểm tra SĐK
                  </Link>
                </dd>
              </div>
              <div className="grid grid-cols-[135px_1fr] gap-4 py-3">
                <dt className="text-pe-muted">Điều kiện mua</dt>
                <dd className="font-medium text-pe-ink">
                  {item.rx
                    ? "Thuốc kê đơn (cần đơn bác sĩ còn hạn 5 ngày, nhận & trả tại quầy)"
                    : "Thuốc không kê đơn (cần dược sĩ duyệt phiếu trước khi đặt)"}
                </dd>
              </div>
            </dl>
          </section>

          {/* 4. Lưu ý an toàn & Thận trọng */}
          <section
            id="luu-y"
            className="scroll-mt-32 rounded-card border border-pe-border bg-white p-5 sm:p-6"
          >
            <h2 className="text-lg leading-[1.4] font-semibold text-pe-ink sm:text-xl">
              Lưu ý an toàn &amp; Thận trọng
            </h2>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {PRECAUTIONS.map((p) => {
                const isOpen = openPrecaution === p.id;
                return (
                  <div
                    key={p.id}
                    className="rounded-field border border-pe-border bg-pe-surface/60 transition-colors"
                  >
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => setOpenPrecaution(isOpen ? null : p.id)}
                      className="flex w-full items-center justify-between gap-2 p-3.5 text-left"
                    >
                      <span className="min-w-0">
                        <span className="block text-sm font-semibold text-pe-ink">{p.title}</span>
                        <span className="mt-1 inline-block">
                          <Badge tone={p.tone}>{p.status}</Badge>
                        </span>
                      </span>
                      <ChevronDown
                        aria-hidden
                        className={cx(
                          "size-4 shrink-0 text-pe-muted transition-transform",
                          isOpen && "rotate-180",
                        )}
                      />
                    </button>
                    {isOpen && (
                      <p className="max-w-[70ch] border-t border-pe-border px-3.5 py-3 text-base leading-[1.6] font-normal text-pe-body">
                        {p.body}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>

            {item.cautions.length > 0 && (
              <div className="safety-callout">
                <p className="text-sm font-bold text-pe-callout-ink">
                  Lưu ý &amp; Chống chỉ định quan trọng
                </p>
                <ul className="mt-2 max-w-[70ch] list-disc space-y-2 pl-5 text-base leading-[1.6] font-normal text-pe-callout-ink">
                  {item.cautions.map((c) => (
                    <li key={c}>{c}</li>
                  ))}
                </ul>
              </div>
            )}

            <div className="mt-5">
              <Notice>
                Trang này không ghi liều dùng cá nhân. Dùng đúng theo đơn bác sĩ, tờ hướng dẫn trong hộp
                thuốc hoặc lời dặn của dược sĩ.
              </Notice>
            </div>
          </section>

          {/* 5. Bảo quản */}
          <section
            id="bao-quan"
            className="scroll-mt-32 rounded-card border border-pe-border bg-white p-5 sm:p-6"
          >
            <h2 className="text-lg leading-[1.4] font-semibold text-pe-ink sm:text-xl">
              Bảo quản thuốc
            </h2>
            <p className="mt-2.5 max-w-[70ch] text-base leading-[1.6] font-normal text-pe-ink">
              {item.storage}
            </p>
            <p className="mt-2 text-xs leading-5 text-pe-muted">
              Luôn kiểm tra hạn sử dụng và tình trạng nguyên vẹn của vỉ/chai trước khi dùng. Để xa tầm tay
              trẻ em.
            </p>
          </section>

          {/* 6. Quy trình duyệt & nhận thuốc */}
          <section
            id="quy-trinh-dat"
            className="scroll-mt-32 rounded-card border border-pe-border bg-white p-5 sm:p-6"
          >
            <h2 className="text-lg leading-[1.4] font-semibold text-pe-ink sm:text-xl">
              Quy trình đặt thuốc an toàn
            </h2>
            <ol className="mt-4 grid gap-4 sm:grid-cols-3">
              {[
                {
                  step: "1",
                  icon: FileUp,
                  title: "Gửi đơn / Tư vấn",
                  desc: "Tải ảnh đơn bác sĩ hoặc trao đổi với dược sĩ cho thuốc không kê đơn.",
                },
                {
                  step: "2",
                  icon: ClipboardCheck,
                  title: "Dược sĩ xác minh",
                  desc: "Dược sĩ kiểm tra đơn, đối chiếu thuốc và xác nhận số lượng được duyệt.",
                },
                {
                  step: "3",
                  icon: PackageCheck,
                  title: "Đặt & Nhận thuốc",
                  desc: "Backend kiểm tra lại giá, giữ tồn theo lô và xác nhận hình thức nhận.",
                },
              ].map(({ step, icon: Icon, title, desc }) => (
                <li
                  key={step}
                  className="rounded-field border border-pe-border bg-pe-surface/70 p-4"
                >
                  <span className="inline-flex size-8 items-center justify-center rounded-full bg-pe-teal text-xs font-bold text-white">
                    {step}
                  </span>
                  <div className="mt-3 flex items-center gap-1.5 text-sm font-bold text-pe-ink">
                    <Icon aria-hidden className="size-4 text-pe-teal" />
                    {title}
                  </div>
                  <p className="mt-1 text-xs leading-5 text-pe-muted">{desc}</p>
                </li>
              ))}
            </ol>
          </section>

          {/* 7. Chi nhánh nhà thuốc */}
          <section
            id="nha-thuoc"
            className="scroll-mt-32 rounded-card border border-pe-border bg-white p-5 sm:p-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg font-bold text-pe-ink">Chi nhánh nhà thuốc</h2>
              <Link href="/cart" className="text-xs font-semibold text-pe-teal hover:underline">
                Chọn chi nhánh khi đặt &rarr;
              </Link>
            </div>
            {item.branches.length ? (
              <ul className="mt-4 divide-y divide-pe-border">
                {item.branches.map((b) => (
                  <li key={b.id} className="flex items-start gap-3.5 py-3.5 first:pt-1 last:pb-1">
                    <SafeImage
                      src={images.pharmacy_storefront}
                      alt=""
                      className="hidden size-16 shrink-0 rounded-field sm:block"
                      sizes="64px"
                    />
                    <div className="min-w-0 flex-1 text-sm">
                      <p className="font-semibold text-pe-ink">{b.name}</p>
                      {b.address && (
                        <p className="mt-1 flex items-start gap-2 text-xs text-pe-muted">
                          <MapPin aria-hidden className="mt-0.5 size-3.5 shrink-0 text-pe-teal" />
                          <span>
                            {b.address}
                            {typeof b.distanceKm === "number"
                              ? `, cách ${b.distanceKm.toLocaleString("vi-VN")} km`
                              : ""}
                          </span>
                        </p>
                      )}
                      <div className="mt-0.5 flex flex-wrap gap-x-4 gap-y-1 text-xs text-pe-muted">
                        {b.hours && (
                          <span className="inline-flex items-center gap-1.5">
                            <Clock aria-hidden className="size-3.5 text-pe-teal" />
                            {b.hours}
                          </span>
                        )}
                        {b.phone && (
                          <span className="inline-flex items-center gap-1.5 tabular-nums">
                            <Phone aria-hidden className="size-3.5 text-pe-teal" />
                            {b.phone}
                          </span>
                        )}
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-3 text-sm text-pe-muted">Chưa có thông tin chi nhánh từ máy chủ.</p>
            )}
          </section>

          {/* 8. FAQs */}
          <section
            id="faq"
            className="scroll-mt-32 rounded-card border border-pe-border bg-white p-5 sm:p-6"
          >
            <h2 className="text-lg font-bold text-pe-ink">Câu hỏi thường gặp</h2>
            <div className="mt-4 space-y-2.5">
              {FAQS.map((faq, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div key={faq.q} className="rounded-field border border-pe-border">
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => setOpenFaq(isOpen ? null : idx)}
                      className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left text-sm font-semibold text-pe-ink hover:text-pe-teal"
                    >
                      <span>{faq.q}</span>
                      <ChevronDown
                        aria-hidden
                        className={cx(
                          "size-4 shrink-0 text-pe-muted transition-transform",
                          isOpen && "rotate-180",
                        )}
                      />
                    </button>
                    {isOpen && (
                      <p className="border-t border-pe-border px-4 py-3 text-sm leading-6 text-pe-muted">
                        {faq.a}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </section>

          {/* 9. Thuốc liên quan */}
          {item.related.length > 0 && (
            <section
              id="thuoc-lien-quan"
              className="scroll-mt-32 rounded-card border border-pe-border bg-white p-5 sm:p-6"
            >
              <div className="mb-4 flex items-center justify-between gap-2">
                <h2 className="text-lg font-bold text-pe-ink">Thuốc cùng nhóm / hoạt chất</h2>
                <Link href="/medicines" className="text-xs font-semibold text-pe-teal hover:underline">
                  Xem tất cả &rarr;
                </Link>
              </div>
              <div className="flex gap-3 overflow-x-auto pb-2">
                {item.related.map((rel) => (
                  <Link
                    key={rel.slug}
                    href={`/medicines/${rel.slug}`}
                    className="group flex w-44 shrink-0 flex-col rounded-card border border-pe-border bg-white p-3 transition-colors hover:border-pe-teal"
                  >
                    <div className="aspect-[4/3] overflow-hidden rounded-field border border-pe-border/70 bg-pe-surface">
                      <SafeImage
                        src={packshotForMedicine(null, rel.rx, rel.name)}
                        alt=""
                        bleed
                        className="h-full w-full"
                        imgClassName="object-cover"
                        sizes="150px"
                      />
                    </div>
                    <p className="mt-2.5 line-clamp-2 min-h-[36px] text-xs font-semibold text-pe-ink group-hover:text-pe-teal">
                      {rel.name}
                    </p>
                    {rel.pack && (
                      <p className="mt-0.5 truncate text-xs text-pe-muted">{rel.pack}</p>
                    )}
                    <div className="mt-auto flex items-center justify-between gap-1 pt-2">
                      <span className="text-sm font-bold text-pe-teal tabular-nums">
                        {money(Number(rel.price))}
                      </span>
                      <span
                        className={cx(
                          "rounded px-1.5 py-0.5 text-xs font-bold",
                          rel.rx ? "bg-pe-danger-soft text-pe-danger" : "bg-pe-teal-soft text-pe-teal",
                        )}
                      >
                        {rel.rx ? "Kê đơn" : "Không kê đơn"}
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          )}
        </article>

        {/* Cột phải sticky: Gửi đơn, Tư vấn dược sĩ/AI & Gợi ý danh mục */}
        <aside className="flex flex-col gap-4 lg:sticky lg:top-32">
          {/* Card gửi đơn viền đứt nét */}
          <div className="rounded-card border border-dashed border-pe-teal/55 bg-pe-tint/80 p-5">
            <p className="text-xs font-bold tracking-wider text-pe-teal uppercase">
              Đặt qua đơn bác sĩ
            </p>
            <h2 className="mt-1.5 text-base font-bold text-pe-ink">
              Đã có sẵn đơn thuốc?
            </h2>
            <p className="mt-1 text-xs leading-5 text-pe-muted">
              Tải ảnh đơn (JPEG/PNG) để dược sĩ kiểm tra và xác nhận số lượng được phép mua.
            </p>
            <Link href="/submit-prescription" className="btn btn-primary mt-4 h-10 w-full justify-center text-sm">
              <FileUp aria-hidden className="size-4" /> Gửi ảnh đơn thuốc
            </Link>
            <Link
              href="/prescriptions"
              className="mt-2.5 block text-center text-xs font-semibold text-pe-teal hover:underline"
            >
              Xem ví đơn của tôi
            </Link>
          </div>

          {/* Card tư vấn dược sĩ & AI */}
          <div className="rounded-card border border-pe-teal/20 bg-gradient-to-br from-pe-teal-soft to-white p-5">
            <div className="flex items-center gap-3">
              <div className="min-w-0 flex-1">
                <h2 className="text-sm font-bold leading-5 text-pe-ink">
                  Cần tư vấn về {item.name}?
                </h2>
                <button
                  type="button"
                  onClick={requestOpenConsultation}
                  className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-pe-teal hover:underline"
                >
                  Gặp dược sĩ <ChevronRight aria-hidden className="size-3.5" />
                </button>
              </div>
              <SafeImage
                src={images.pharmacist_avatar}
                alt="Dược sĩ tư vấn"
                round
                className="size-16 shrink-0 border-2 border-white shadow-card"
                sizes="64px"
              />
            </div>
            <button
              type="button"
              onClick={requestOpenAssistant}
              className="mt-4 inline-flex h-10 w-full items-center justify-center gap-2 rounded-field border border-pe-teal/30 bg-white px-3 text-xs font-semibold text-pe-teal transition-colors hover:bg-pe-teal hover:text-white"
            >
              <Bot aria-hidden className="size-4" /> Hỏi trợ lý AI (tóm tắt chuyển dược sĩ)
            </button>
          </div>

          {/* Card gợi ý theo nhóm thuốc */}
          <div className="rounded-card border border-pe-border bg-white p-5">
            <h2 className="text-sm font-bold text-pe-ink">Khám phá theo nhóm thuốc</h2>
            <ul className="mt-3 space-y-2.5">
              {RECOMMENDED_CATEGORIES.map((cat) => (
                <li key={cat.label}>
                  <Link
                    href={cat.href}
                    className="flex items-center gap-3 rounded-field border border-pe-border p-2.5 transition-colors hover:border-pe-teal hover:bg-pe-teal-soft/50"
                  >
                    <SafeImage
                      src={cat.img}
                      alt=""
                      round
                      className="size-11 shrink-0 border border-pe-border/60"
                      imgClassName="object-cover"
                      sizes="44px"
                    />
                    <span className="min-w-0 flex-1">
                      <strong className="block truncate text-xs font-bold text-pe-ink">
                        {cat.label}
                      </strong>
                      <span className="block truncate text-xs text-pe-muted">{cat.sub}</span>
                    </span>
                    <ChevronRight aria-hidden className="size-4 shrink-0 text-pe-teal" />
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </aside>
      </div>
    </div>
  );
}
