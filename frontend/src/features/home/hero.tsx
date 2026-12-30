"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { StaticImageData } from "next/image";
import { images } from "@/assets/images";
import { SafeImage } from "@/components/media/safe-image";
import {
  ArrowRight,
  Bot,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  FileUp,
  ShieldCheck,
  ShoppingCart,
  Sparkles,
  Stethoscope,
  Store,
} from "@/components/ui/icons";
import { requestOpenAssistant } from "@/features/assistant/assistant-widget";
import { requestOpenConsultation } from "@/features/consultation/consultation-widget";
import { cx } from "@/lib/utils";
import { QuickActionsBar } from "./quick-actions-bar";

interface MegaSlide {
  id: string;
  image: StaticImageData;
  imageAlt: string;
  eyebrow: string;
  title: string;
  highlight: string;
  ticketHeadline: string;
  ticketSub: string;
  ticketTag: string;
  desc: string;
  ctaLabel: string;
  ctaHref: string;
  ctaTone: "coral" | "amber" | "cyan";
}

interface HeroSlide {
  id: string;
  image: StaticImageData;
  imageAlt: string;
  badge: string;
  title: string;
  highlight: string;
  desc: string;
  primaryLabel: string;
  primaryHref?: string;
  primaryAction?: () => void;
  primaryIcon: "cart" | "shield" | "bot";
  secondaryLabel: string;
  secondaryHref?: string;
  secondaryAction?: () => void;
  secondaryIcon: "upload" | "shield" | "stethoscope";
  highlights: string[];
}

const MEGA_SLIDES: MegaSlide[] = [
  {
    id: "festival",
    image: images.landing_mega_festival,
    imageAlt: "Minh họa chiến dịch mùa lễ hội khỏe mạnh tại Trạm Thuốc Xa Nhà",
    eyebrow: "Ưu đãi mùa lễ hội",
    title: "Mùa lễ hội khỏe mạnh",
    highlight: "Săn deal tủ thuốc gia đình",
    ticketHeadline: "GIẢM ĐẾN 25%",
    ticketSub: "Tặng túi sơ cứu đơn từ 399K",
    ticketTag: "Ưu đãi lễ hội",
    desc: "Áp dụng cho sản phẩm không kê đơn, không áp dụng thuốc kê đơn.",
    ctaLabel: "XEM NGAY",
    ctaHref: "/medicines?type=otc",
    ctaTone: "coral",
  },
  {
    id: "delivery",
    image: images.landing_mega_delivery,
    imageAlt: "Minh họa đặt giữ quầy nhanh và giao thuốc tận nơi trong 2 giờ",
    eyebrow: "Giao nhanh tận nơi",
    title: "Đặt giữ quầy nhanh",
    highlight: "Giao tận nơi trong 2 giờ",
    ticketHeadline: "FREESHIP 2H",
    ticketSub: "Ưu đãi 30K đơn đầu tiên",
    ticketTag: "Ưu đãi giao nhanh",
    desc: "Đối chiếu danh mục DAV · Xác nhận lô tồn thực tế tại chi nhánh gần bạn.",
    ctaLabel: "MUA NGAY",
    ctaHref: "/medicines",
    ctaTone: "amber",
  },
  {
    id: "rx",
    image: images.landing_mega_rx,
    imageAlt: "Minh họa gửi đơn bác sĩ trực tuyến để dược sĩ duyệt an toàn 24/7",
    eyebrow: "Dược sĩ trực tuyến",
    title: "Gửi đơn bác sĩ trực tuyến",
    highlight: "Dược sĩ duyệt an toàn 24/7",
    ticketHeadline: "DUYỆT ĐƠN 24/7",
    ticketSub: "Kiểm tra hoạt chất miễn phí",
    ticketTag: "Dịch vụ quầy",
    desc: "Tải ảnh đơn riêng tư, kiểm tra tương tác hoạt chất & giữ sẵn đúng lô tại quầy.",
    ctaLabel: "GỬI ĐƠN NGAY",
    ctaHref: "/submit-prescription",
    ctaTone: "cyan",
  },
];

const SLIDES: HeroSlide[] = [
  {
    id: "pharmacy",
    image: images.landing_hero_banner,
    imageAlt: "Dược sĩ Trạm Thuốc Xa Nhà duyệt đơn và hỗ trợ khách hàng",
    badge: "Nhà thuốc trực tuyến Trạm Thuốc Xa Nhà",
    title: "Mua thuốc chính hãng,",
    highlight: "dược sĩ duyệt đơn rõ ràng",
    desc: "Đối chiếu danh mục Cục Quản lý Dược, kiểm tra tồn kho theo chi nhánh và đặt giữ quầy hoặc giao tận nơi sau khi duyệt.",
    primaryLabel: "Mua thuốc ngay",
    primaryHref: "/medicines",
    primaryIcon: "cart",
    secondaryLabel: "Gửi đơn bác sĩ",
    secondaryHref: "/submit-prescription",
    secondaryIcon: "upload",
    highlights: ["Danh mục đối chiếu DAV", "Dược sĩ duyệt 100%", "Lưu ảnh đơn riêng tư"],
  },
  {
    id: "dav",
    image: images.landing_branch_banner,
    imageAlt: "Hệ thống chi nhánh và danh mục thuốc đối chiếu Cục Quản lý Dược",
    badge: "Đối chiếu Cục Quản lý Dược (DAV)",
    title: "Tra cứu danh mục &",
    highlight: "tồn kho theo từng chi nhánh",
    desc: "Tìm nhanh theo tên thuốc, hoạt chất hoặc số đăng ký lưu hành. Giá bán và lô tồn kho luôn được xác nhận minh bạch tại backend.",
    primaryLabel: "Xem danh mục DAV",
    primaryHref: "/medicines",
    primaryIcon: "shield",
    secondaryLabel: "Tra số đăng ký",
    secondaryHref: "/registration-check",
    secondaryIcon: "shield",
    highlights: ["Tách tồn theo lô", "Minh bạch phân loại thuốc", "Kiểm tra số đăng ký"],
  },
  {
    id: "ai",
    image: images.landing_promo_ai,
    imageAlt: "Bác sĩ và trợ lý hỏi đáp sức khỏe trực tuyến",
    badge: "Hỏi đáp sức khỏe kiểu Ada",
    title: "Thu thập triệu chứng,",
    highlight: "chuyển tóm tắt cho dược sĩ",
    desc: "Trợ lý AI hỏi đáp theo kịch bản có cấu trúc để giúp bạn chuẩn bị thông tin trước khi trao đổi với dược sĩ hoặc đi khám.",
    primaryLabel: "Mở trợ lý AI",
    primaryAction: requestOpenAssistant,
    primaryIcon: "bot",
    secondaryLabel: "Tư vấn dược sĩ",
    secondaryAction: requestOpenConsultation,
    secondaryIcon: "stethoscope",
    highlights: ["Không chẩn đoán / kê đơn", "Khách đồng ý mới chuyển", "Độc lập với giỏ hàng"],
  },
];

const MEGA_CTA_TONES: Record<MegaSlide["ctaTone"], string> = {
  coral: "bg-pe-coral text-white hover:bg-pe-danger",
  amber: "bg-pe-amber text-white hover:bg-pe-teal-deep",
  cyan: "btn-prescription",
};

export function Hero() {
  const [megaIndex, setMegaIndex] = useState(0);
  const [megaPaused, setMegaPaused] = useState(false);

  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (megaPaused) return;
    const timer = setInterval(() => {
      setMegaIndex((prev) => (prev + 1) % MEGA_SLIDES.length);
    }, 6500);
    return () => clearInterval(timer);
  }, [megaPaused]);

  useEffect(() => {
    if (paused) return;
    const timer = setInterval(() => {
      setIndex((prev) => (prev + 1) % SLIDES.length);
    }, 6000);
    return () => clearInterval(timer);
  }, [paused]);

  const mega = MEGA_SLIDES[megaIndex];
  const goMegaPrev = () =>
    setMegaIndex((prev) => (prev - 1 + MEGA_SLIDES.length) % MEGA_SLIDES.length);
  const goMegaNext = () => setMegaIndex((prev) => (prev + 1) % MEGA_SLIDES.length);

  const slide = SLIDES[index];
  const goPrev = () => setIndex((prev) => (prev - 1 + SLIDES.length) % SLIDES.length);
  const goNext = () => setIndex((prev) => (prev + 1) % SLIDES.length);

  const PrimaryIcon =
    slide.primaryIcon === "bot"
      ? Bot
      : slide.primaryIcon === "shield"
        ? ShieldCheck
        : ShoppingCart;
  const SecondaryIcon =
    slide.secondaryIcon === "stethoscope"
      ? Stethoscope
      : slide.secondaryIcon === "shield"
        ? ShieldCheck
        : FileUp;

  return (
    <section className="relative overflow-hidden bg-gradient-to-b from-pe-teal-deep via-pe-teal/80 to-transparent pt-0 pb-8 sm:pb-10">
      {/* Full-bleed background banner behind all containers with top-to-bottom transparent fade */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 z-0 h-[480px] sm:h-[540px] lg:h-[600px]"
        style={{
          maskImage:
            "linear-gradient(to bottom, rgba(0,0,0,1) 0%, rgba(0,0,0,1) 46%, rgba(0,0,0,0.45) 75%, rgba(0,0,0,0) 100%)",
          WebkitMaskImage:
            "linear-gradient(to bottom, rgba(0,0,0,1) 0%, rgba(0,0,0,1) 46%, rgba(0,0,0,0.45) 75%, rgba(0,0,0,0) 100%)",
        }}
      >
        <SafeImage
          key={mega.id}
          src={mega.image}
          alt={mega.imageAlt}
          bleed
          preload={megaIndex === 0}
          className="absolute! inset-0 bg-transparent"
          imgClassName="object-cover object-top transition-opacity duration-500"
          sizes="100vw"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-pe-teal-deep/40 via-pe-teal-deep/20 to-transparent" />
      </div>

      {/* Bottom blend veil into tinted canvas */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 bottom-0 z-0 h-28 bg-gradient-to-t from-pe-surface/75 via-pe-surface/35 to-transparent"
      />

      {/* Decorative festive starlight & bokeh glows */}
      <div aria-hidden className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
        <div className="absolute -top-24 left-1/4 size-96 rounded-full bg-pe-teal-soft/15 blur-3xl" />
        <div className="absolute top-16 -right-16 size-96 rounded-full bg-pe-amber-soft/15 blur-3xl" />
        <span className="absolute top-10 left-[8%] size-1.5 rounded-full bg-white/55" />
        <span className="absolute top-28 left-[18%] size-1 rounded-full bg-pe-amber-soft/80" />
        <span className="absolute top-16 right-[14%] size-1.5 rounded-full bg-white/60" />
        <span className="absolute top-40 right-[6%] size-1 rounded-full bg-pe-teal-soft/75" />
        <span className="absolute bottom-20 left-[4%] size-1.5 rounded-full bg-white/40" />
        <span className="absolute bottom-28 right-[11%] size-1.5 rounded-full bg-pe-amber-soft/65" />
      </div>

      {/* Row 1: Frameless Mega-Carousel Stage floating directly over the full-bleed backdrop */}
      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6">
        <div
          onMouseEnter={() => setMegaPaused(true)}
          onMouseLeave={() => setMegaPaused(false)}
          onFocus={() => setMegaPaused(true)}
          onBlur={() => setMegaPaused(false)}
          aria-roledescription="carousel"
          aria-label="Chiến dịch nổi bật"
          className="group relative"
        >
          <div className="relative z-10 flex min-h-[290px] flex-col items-center justify-center px-12 pt-10 pb-12 text-center sm:min-h-[330px] sm:px-20 lg:min-h-[360px]">
            <span className="inline-flex w-fit items-center gap-1.5 rounded-full border border-white/35 bg-white/15 px-3.5 py-1 text-xs font-bold tracking-wider text-white uppercase shadow-xs">
              <Sparkles aria-hidden className="size-3.5 text-pe-amber-soft" />
              {mega.eyebrow}
            </span>

            <div className="mt-4 flex flex-col items-center gap-4 lg:flex-row lg:items-center lg:gap-7">
              <h2 className="text-3xl leading-[1.08] font-bold tracking-tight text-white drop-shadow-md sm:text-4xl lg:text-5xl">
                {mega.title}
                <span className="mt-1 block text-pe-amber-soft drop-shadow-sm">
                  {mega.highlight}
                </span>
              </h2>

              {/* Eye-catching tilted Offer Voucher Ticket */}
              <div className="relative -rotate-2 rounded-2xl border-2 border-dashed border-pe-coral bg-white px-5 py-3 text-center shadow-elevated transition-transform duration-200 hover:rotate-0 sm:px-6 sm:py-3.5">
                <span className="inline-flex items-center gap-1 rounded-full bg-pe-amber-soft px-2.5 py-0.5 text-xs font-bold tracking-wide text-pe-amber uppercase">
                  <Sparkles aria-hidden className="size-3" />
                  {mega.ticketTag}
                </span>
                <div className="mt-1 text-xl leading-none font-bold tracking-tight text-pe-coral sm:text-2xl lg:text-[26px]">
                  {mega.ticketHeadline}
                </div>
                <div className="mt-1 text-xs font-bold text-pe-teal-dark sm:text-[13px]">
                  {mega.ticketSub}
                </div>
              </div>
            </div>

            <p className="mt-4 max-w-2xl text-xs leading-5 font-medium text-white/95 drop-shadow-xs sm:text-sm">
              {mega.desc}
            </p>

            <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
              <Link
                href={mega.ctaHref}
                className={cx(
                  "btn h-12 rounded-full px-8 text-sm font-bold tracking-wide uppercase shadow-elevated transition-all hover:scale-[1.03] sm:text-base",
                  MEGA_CTA_TONES[mega.ctaTone],
                )}
              >
                {mega.ctaLabel}
                <ArrowRight aria-hidden className="size-4.5" />
              </Link>
            </div>
          </div>

          {/* Left / Right circular white arrows */}
          <button
            type="button"
            onClick={goMegaPrev}
            aria-label="Chiến dịch trước"
            className="absolute top-1/2 left-1 z-20 grid size-10 -translate-y-1/2 place-items-center rounded-full bg-white text-pe-teal-dark shadow-elevated transition-transform hover:scale-105 hover:bg-pe-teal-soft focus:outline-2 focus:outline-offset-2 focus:outline-white sm:left-2 sm:size-11"
          >
            <ChevronLeft aria-hidden className="size-5.5" />
          </button>
          <button
            type="button"
            onClick={goMegaNext}
            aria-label="Chiến dịch tiếp theo"
            className="absolute top-1/2 right-1 z-20 grid size-10 -translate-y-1/2 place-items-center rounded-full bg-white text-pe-teal-dark shadow-elevated transition-transform hover:scale-105 hover:bg-pe-teal-soft focus:outline-2 focus:outline-offset-2 focus:outline-white sm:right-2 sm:size-11"
          >
            <ChevronRight aria-hidden className="size-5.5" />
          </button>

          {/* Mega pagination dots */}
          <div
            className="absolute bottom-3 left-1/2 z-20 flex -translate-x-1/2 items-center gap-2"
            role="tablist"
            aria-label="Chọn chiến dịch"
          >
            {MEGA_SLIDES.map((item, i) => {
              const active = i === megaIndex;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  aria-label={`Chiến dịch ${i + 1}: ${item.title}`}
                  onClick={() => setMegaIndex(i)}
                  className={cx(
                    "h-2.5 rounded-full transition-all",
                    active ? "w-7 bg-white shadow-xs" : "w-2.5 bg-white/45 hover:bg-white/75",
                  )}
                />
              );
            })}
          </div>
        </div>
      </div>

      {/* Rows 2 & 3 inside standard container */}
      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6">
        {/* Row 2: 8/4 Asymmetric Hero Grid */}
        <div className="mt-2 grid gap-4 lg:grid-cols-12 lg:gap-5">
          {/* Carousel banner chính bên trái (8/12) */}
          <div
            onMouseEnter={() => setPaused(true)}
            onMouseLeave={() => setPaused(false)}
            onFocus={() => setPaused(true)}
            onBlur={() => setPaused(false)}
            aria-roledescription="carousel"
            aria-label="Khám phá dịch vụ chính"
            className="group relative overflow-hidden rounded-2xl border border-white/25 bg-white shadow-elevated lg:col-span-8"
          >
            <SafeImage
              key={slide.id}
              src={slide.image}
              alt={slide.imageAlt}
              bleed
              className="absolute! inset-0 bg-pe-surface"
              imgClassName="object-cover object-right transition-opacity duration-300"
              sizes="(max-width: 1024px) 100vw, 66vw"
            />
            <div
              aria-hidden
              className="pointer-events-none absolute inset-0 bg-gradient-to-r from-white via-white/95 to-white/25 sm:to-white/10"
            />

            <div className="relative z-10 flex min-h-[320px] max-w-xl flex-col justify-center p-6 sm:min-h-[350px] sm:p-9 lg:p-10">
              <span className="inline-flex w-fit items-center gap-2 rounded-full border border-pe-teal/25 bg-pe-teal-soft px-3.5 py-1 text-xs font-bold text-pe-teal">
                <Store aria-hidden className="size-3.5" />
                {slide.badge}
              </span>

              <h1 className="mt-3.5 text-4xl leading-[1.2] font-bold tracking-[-0.5px] text-pe-ink lg:text-5xl lg:leading-[1.15]">
                {slide.title}{" "}
                <span className="text-pe-teal">{slide.highlight}</span>
              </h1>

              <p className="mt-2.5 max-w-lg text-sm leading-6 text-pe-body sm:text-[15px]">
                {slide.desc}
              </p>

              <div className="mt-5 flex flex-wrap gap-3">
                {slide.primaryHref ? (
                  <Link
                    href={slide.primaryHref}
                    className="btn btn-primary h-11 rounded-full px-6 text-sm font-bold sm:h-11.5 sm:text-[15px]"
                  >
                    <PrimaryIcon aria-hidden className="size-4.5" /> {slide.primaryLabel}
                  </Link>
                ) : (
                  <button
                    type="button"
                    onClick={slide.primaryAction}
                    className="btn btn-primary h-11 rounded-full px-6 text-sm font-bold sm:h-11.5 sm:text-[15px]"
                  >
                    <PrimaryIcon aria-hidden className="size-4.5" /> {slide.primaryLabel}
                  </button>
                )}
                {slide.secondaryHref ? (
                  <Link
                    href={slide.secondaryHref}
                    className={cx(
                      "btn h-11 rounded-full px-5 text-sm font-bold sm:h-11.5 sm:text-[15px]",
                      slide.secondaryHref === "/submit-prescription"
                        ? "btn-prescription"
                        : "btn-outline bg-white",
                    )}
                  >
                    <SecondaryIcon
                      aria-hidden
                      className={cx(
                        "size-4.5",
                        slide.secondaryHref === "/submit-prescription" ? "text-pe-ink" : "text-pe-teal",
                      )}
                    />{" "}
                    {slide.secondaryLabel}
                  </Link>
                ) : (
                  <button
                    type="button"
                    onClick={slide.secondaryAction}
                    className="btn btn-outline h-11 rounded-full bg-white px-5 text-sm font-bold sm:h-11.5 sm:text-[15px]"
                  >
                    <SecondaryIcon aria-hidden className="size-4.5 text-pe-teal" />{" "}
                    {slide.secondaryLabel}
                  </button>
                )}
              </div>

              <ul className="mt-4 flex flex-wrap gap-x-4 gap-y-1.5 text-xs font-semibold text-pe-ink">
                {slide.highlights.map((txt) => (
                  <li key={txt} className="inline-flex items-center gap-1.5">
                    <CheckCircle2 aria-hidden className="size-3.5 text-pe-teal" />
                    <span>{txt}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Nút điều hướng trái / phải */}
            <button
              type="button"
              onClick={goPrev}
              aria-label="Banner trước"
              className="absolute top-1/2 left-3 z-20 grid size-9 -translate-y-1/2 place-items-center rounded-full bg-white/90 text-pe-ink shadow-card transition-all hover:bg-white hover:text-pe-teal sm:opacity-0 sm:group-hover:opacity-100 focus:opacity-100"
            >
              <ChevronLeft aria-hidden className="size-5" />
            </button>
            <button
              type="button"
              onClick={goNext}
              aria-label="Banner tiếp theo"
              className="absolute top-1/2 right-3 z-20 grid size-9 -translate-y-1/2 place-items-center rounded-full bg-white/90 text-pe-ink shadow-card transition-all hover:bg-white hover:text-pe-teal sm:opacity-0 sm:group-hover:opacity-100 focus:opacity-100"
            >
              <ChevronRight aria-hidden className="size-5" />
            </button>

            {/* Dấu chấm phân trang */}
            <div
              className="absolute bottom-3 left-1/2 z-20 flex -translate-x-1/2 items-center gap-2"
              role="tablist"
              aria-label="Chọn banner"
            >
              {SLIDES.map((s, i) => {
                const active = i === index;
                return (
                  <button
                    key={s.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    aria-label={`Banner ${i + 1}: ${s.badge}`}
                    onClick={() => setIndex(i)}
                    className={cx(
                      "h-2 rounded-full transition-all",
                      active ? "w-6 bg-pe-teal" : "w-2 bg-pe-teal/35 hover:bg-pe-teal/65",
                    )}
                  />
                );
              })}
            </div>
          </div>

          {/* Hai thẻ ảnh xếp dọc bên phải (4/12) */}
          <div className="grid gap-4 sm:grid-cols-2 lg:col-span-4 lg:grid-cols-1">
            <Link
              href="/submit-prescription"
              className="group relative flex min-h-[155px] overflow-hidden rounded-2xl border border-white/25 bg-white shadow-elevated transition-all duration-200 hover:-translate-y-0.5 hover:border-white"
            >
              <SafeImage
                src={images.landing_promo_rx}
                alt=""
                bleed
                className="absolute! inset-0"
                imgClassName="object-cover object-right transition-transform duration-300 group-hover:scale-[1.03]"
                sizes="(max-width: 1024px) 50vw, 33vw"
              />
              <div
                aria-hidden
                className="pointer-events-none absolute inset-0 bg-gradient-to-r from-pe-teal-soft via-pe-teal-soft/90 to-pe-teal-soft/20"
              />
              <div className="relative z-10 flex max-w-[66%] flex-col justify-between p-5">
                <div>
                  <span className="inline-block rounded-full bg-white px-2.5 py-0.5 text-xs font-bold text-pe-teal shadow-card">
                    Duyệt đơn an toàn
                  </span>
                  <h2 className="mt-2 text-lg leading-snug font-bold text-pe-ink group-hover:text-pe-teal">
                    Gửi ảnh đơn bác sĩ
                  </h2>
                  <p className="mt-1 text-xs leading-4.5 text-pe-muted">
                    Dược sĩ kiểm tra đơn và mở quyền đặt mua nhanh.
                  </p>
                </div>
                <span className="mt-2.5 inline-flex items-center gap-1 text-xs font-bold text-pe-teal">
                  Tải ảnh đơn <ArrowRight aria-hidden className="size-3.5" />
                </span>
              </div>
            </Link>

            <button
              type="button"
              onClick={requestOpenAssistant}
              className="group relative flex min-h-[155px] overflow-hidden rounded-2xl border border-white/25 bg-white text-left shadow-elevated transition-all duration-200 hover:-translate-y-0.5 hover:border-white"
            >
              <SafeImage
                src={images.landing_promo_ai}
                alt=""
                bleed
                className="absolute! inset-0"
                imgClassName="object-cover object-right transition-transform duration-300 group-hover:scale-[1.03]"
                sizes="(max-width: 1024px) 50vw, 33vw"
              />
              <div
                aria-hidden
                className="pointer-events-none absolute inset-0 bg-gradient-to-r from-pe-tint via-pe-tint/90 to-pe-tint/20"
              />
              <div className="relative z-10 flex max-w-[66%] flex-col justify-between p-5">
                <div>
                  <span className="inline-block rounded-full bg-white px-2.5 py-0.5 text-xs font-bold text-pe-teal shadow-card">
                    Hỏi đáp kiểu Ada
                  </span>
                  <h2 className="mt-2 text-lg leading-snug font-bold text-pe-ink group-hover:text-pe-teal">
                    Trợ lý hỏi đáp AI
                  </h2>
                  <p className="mt-1 text-xs leading-4.5 text-pe-muted">
                    Hỏi đáp thích ứng &amp; tóm tắt chuyển dược sĩ.
                  </p>
                </div>
                <span className="mt-2.5 inline-flex items-center gap-1 text-xs font-bold text-pe-teal">
                  Mở trợ lý AI <ArrowRight aria-hidden className="size-3.5" />
                </span>
              </div>
            </button>
          </div>
        </div>

        {/* Row 3: 6 Crisp White Floating Quick Actions Cards */}
        <QuickActionsBar embedded />
      </div>
    </section>
  );
}
