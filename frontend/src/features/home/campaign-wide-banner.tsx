"use client";

import Link from "next/link";
import { images } from "@/assets/images";
import { SafeImage } from "@/components/media/safe-image";
import { Badge } from "@/components/ui";
import { FileUp, Sparkles, Stethoscope } from "@/components/ui/icons";
import { requestOpenConsultation } from "@/features/consultation/consultation-widget";

export function CampaignWideBanner() {
  return (
    <section aria-label="Chương trình gửi đơn duyệt nhanh" className="bg-transparent py-8 sm:py-10">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="relative min-h-[210px] overflow-hidden rounded-card bg-pe-teal-deep shadow-elevated sm:min-h-[230px]">
          <SafeImage
            src={images.landing_campaign_wide}
            alt=""
            bleed
            className="absolute! inset-0 bg-pe-teal-deep"
            imgClassName="object-cover object-right"
            sizes="(max-width: 1280px) 100vw, 1280px"
          />
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 bg-gradient-to-r from-pe-teal-deep/92 via-pe-teal-deep/65 to-transparent"
          />

          <div className="relative z-10 flex min-h-[210px] max-w-xl flex-col justify-center p-6 text-white sm:min-h-[230px] sm:p-9 lg:p-10">
            <Badge tone="teal" icon={Sparkles}>
              Duyệt đơn trực tuyến
            </Badge>

            <h2 className="mt-3 text-xl leading-tight font-bold tracking-tight text-white sm:text-2xl lg:text-[26px]">
              Gửi đơn bác sĩ trực tuyến — Dược sĩ duyệt nhanh
            </h2>

            <p className="mt-2.5 max-w-lg text-sm leading-6 text-white/90">
              Tải ảnh đơn riêng tư để dược sĩ kiểm tra hoạt chất, xác nhận số lượng và giữ sẵn
              đúng lô tại nhà thuốc.
            </p>

            <div className="mt-5 flex flex-wrap gap-3">
              <Link
                href="/submit-prescription"
                className="btn btn-prescription h-11 rounded-full px-5 text-sm font-bold shadow-card transition-colors"
              >
                <FileUp aria-hidden className="size-4" />
                Gửi đơn thuốc ngay
              </Link>
              <button
                type="button"
                onClick={requestOpenConsultation}
                className="btn h-11 rounded-full border border-white/40 bg-white/10 px-5 text-sm font-semibold text-white transition-colors hover:bg-white/20"
              >
                <Stethoscope aria-hidden className="size-4" />
                Tư vấn dược sĩ
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
