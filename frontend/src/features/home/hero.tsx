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
  Stethoscope,
  Store,
} from "@/components/ui/icons";
import { requestOpenAssistant } from "@/features/assistant/assistant-widget";
import { cx } from "@/lib/utils";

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
  secondaryHref: string;
  secondaryIcon: "upload" | "shield" | "stethoscope";
  highlights: string[];
}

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
    primaryHref: "/tra-cuu",
    primaryIcon: "cart",
    secondaryLabel: "Gửi đơn bác sĩ",
    secondaryHref: "/gui-don",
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
    primaryHref: "/tra-cuu",
    primaryIcon: "shield",
    secondaryLabel: "Tra số đăng ký",
    secondaryHref: "/kiem-tra-so-dang-ky",
    secondaryIcon: "shield",
    highlights: ["Tách tồn theo lô", "Minh bạch Rx / OTC", "Kiểm tra số đăng ký"],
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
    secondaryHref: "/tu-van",
    secondaryIcon: "stethoscope",
    highlights: ["Không chẩn đoán / kê đơn", "Khách đồng ý mới chuyển", "Độc lập với giỏ hàng"],
  },
];

export function Hero() {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused) return;
    const timer = setInterval(() => {
      setIndex((prev) => (prev + 1) % SLIDES.length);
    }, 6000);
    return () => clearInterval(timer);
  }, [paused]);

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
    <section className="border-b border-pe-border bg-gradient-to-b from-pe-teal-soft/50 via-pe-surface to-white pt-6 pb-8 sm:pt-10 sm:pb-12">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="grid gap-5 lg:grid-cols-12 lg:gap-6">
          {/* Carousel banner chính bên trái (8/12) */}
          <div
            onMouseEnter={() => setPaused(true)}
            onMouseLeave={() => setPaused(false)}
            onFocus={() => setPaused(true)}
            onBlur={() => setPaused(false)}
            aria-roledescription="carousel"
            aria-label="Khám phá dịch vụ chính"
            className="group relative overflow-hidden rounded-2xl border border-pe-border bg-white shadow-elevated lg:col-span-8"
          >
            <SafeImage
              key={slide.id}
              src={slide.image}
              alt={slide.imageAlt}
              preload={index === 0}
              bleed
              className="!absolute inset-0 bg-pe-surface"
              imgClassName="object-cover object-right transition-opacity duration-300"
              sizes="(max-width: 1024px) 100vw, 66vw"
            />
            <div
              aria-hidden
              className="pointer-events-none absolute inset-0 bg-gradient-to-r from-white via-white/95 to-white/25 sm:to-white/10"
            />

            <div className="relative z-10 flex min-h-[320px] max-w-xl flex-col justify-center p-7 sm:min-h-[360px] sm:p-10 lg:p-12">
              <span className="inline-flex w-fit items-center gap-2 rounded-full border border-pe-teal/25 bg-pe-teal-soft px-3.5 py-1 text-xs font-bold text-pe-teal">
                <Store aria-hidden className="size-3.5" />
                {slide.badge}
              </span>

              <h1 className="mt-4 text-3xl leading-[1.14] font-bold tracking-tight text-pe-ink sm:text-4xl lg:text-[40px]">
                {slide.title}{" "}
                <span className="text-pe-teal">{slide.highlight}</span>
              </h1>

              <p className="mt-3 max-w-lg text-sm leading-6 text-pe-body sm:text-base">
                {slide.desc}
              </p>

              <div className="mt-6 flex flex-wrap gap-3">
                {slide.primaryHref ? (
                  <Link
                    href={slide.primaryHref}
                    className="btn btn-primary h-11 rounded-full px-6 text-sm font-bold sm:h-12 sm:text-[15px]"
                  >
                    <PrimaryIcon aria-hidden className="size-4.5" /> {slide.primaryLabel}
                  </Link>
                ) : (
                  <button
                    type="button"
                    onClick={slide.primaryAction}
                    className="btn btn-primary h-11 rounded-full px-6 text-sm font-bold sm:h-12 sm:text-[15px]"
                  >
                    <PrimaryIcon aria-hidden className="size-4.5" /> {slide.primaryLabel}
                  </button>
                )}
                <Link
                  href={slide.secondaryHref}
                  className="btn btn-outline h-11 rounded-full bg-white px-5 text-sm font-bold sm:h-12 sm:text-[15px]"
                >
                  <SecondaryIcon aria-hidden className="size-4.5 text-pe-teal" /> {slide.secondaryLabel}
                </Link>
              </div>

              <ul className="mt-5 flex flex-wrap gap-x-4 gap-y-1.5 text-xs font-semibold text-pe-ink">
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
              className="absolute top-1/2 left-3 z-20 grid size-9 -translate-y-1/2 place-items-center rounded-full bg-white/85 text-pe-ink shadow-card transition-all hover:bg-white hover:text-pe-teal sm:opacity-0 sm:group-hover:opacity-100 focus:opacity-100"
            >
              <ChevronLeft aria-hidden className="size-5" />
            </button>
            <button
              type="button"
              onClick={goNext}
              aria-label="Banner tiếp theo"
              className="absolute top-1/2 right-3 z-20 grid size-9 -translate-y-1/2 place-items-center rounded-full bg-white/85 text-pe-ink shadow-card transition-all hover:bg-white hover:text-pe-teal sm:opacity-0 sm:group-hover:opacity-100 focus:opacity-100"
            >
              <ChevronRight aria-hidden className="size-5" />
            </button>

            {/* Dấu chấm phân trang */}
            <div
              className="absolute bottom-3.5 left-1/2 z-20 flex -translate-x-1/2 items-center gap-2"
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
          <div className="grid gap-5 sm:grid-cols-2 lg:col-span-4 lg:grid-cols-1">
            <Link
              href="/gui-don"
              className="group relative flex min-h-[155px] overflow-hidden rounded-2xl border border-pe-border bg-white shadow-card transition-all duration-200 hover:-translate-y-0.5 hover:border-pe-teal hover:shadow-elevated"
            >
              <SafeImage
                src={images.landing_promo_rx}
                alt=""
                bleed
                className="!absolute inset-0"
                imgClassName="object-cover object-right transition-transform duration-300 group-hover:scale-[1.03]"
                sizes="(max-width: 1024px) 50vw, 33vw"
              />
              <div
                aria-hidden
                className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#eef8f7] via-[#eef8f7]/90 to-[#eef8f7]/20"
              />
              <div className="relative z-10 flex max-w-[65%] flex-col justify-between p-5">
                <div>
                  <span className="inline-block rounded-full bg-white px-2.5 py-0.5 text-[11px] font-bold text-pe-teal shadow-card">
                    Duyệt đơn an toàn
                  </span>
                  <h2 className="mt-2.5 text-lg font-bold leading-snug text-pe-ink group-hover:text-pe-teal">
                    Gửi ảnh đơn bác sĩ
                  </h2>
                  <p className="mt-1 text-xs leading-4.5 text-pe-muted">
                    Dược sĩ kiểm tra đơn và mở quyền đặt mua nhanh.
                  </p>
                </div>
                <span className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-pe-teal">
                  Tải ảnh đơn <ArrowRight aria-hidden className="size-3.5" />
                </span>
              </div>
            </Link>

            <button
              type="button"
              onClick={requestOpenAssistant}
              className="group relative flex min-h-[155px] overflow-hidden rounded-2xl border border-pe-border bg-white text-left shadow-card transition-all duration-200 hover:-translate-y-0.5 hover:border-pe-teal hover:shadow-elevated"
            >
              <SafeImage
                src={images.landing_promo_ai}
                alt=""
                bleed
                className="!absolute inset-0"
                imgClassName="object-cover object-right transition-transform duration-300 group-hover:scale-[1.03]"
                sizes="(max-width: 1024px) 50vw, 33vw"
              />
              <div
                aria-hidden
                className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#f0f6ff] via-[#f0f6ff]/90 to-[#f0f6ff]/20"
              />
              <div className="relative z-10 flex max-w-[65%] flex-col justify-between p-5">
                <div>
                  <span className="inline-block rounded-full bg-white px-2.5 py-0.5 text-[11px] font-bold text-pe-teal shadow-card">
                    Hỏi đáp kiểu Ada
                  </span>
                  <h2 className="mt-2.5 text-lg font-bold leading-snug text-pe-ink group-hover:text-pe-teal">
                    Trợ lý hỏi đáp AI
                  </h2>
                  <p className="mt-1 text-xs leading-4.5 text-pe-muted">
                    Hỏi đáp thích ứng &amp; tóm tắt chuyển dược sĩ.
                  </p>
                </div>
                <span className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-pe-teal">
                  Mở trợ lý AI <ArrowRight aria-hidden className="size-3.5" />
                </span>
              </div>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
