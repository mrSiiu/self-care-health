"use client";

import Link from "next/link";
import { ArrowRight, FileUp, ShoppingCart } from "@/components/ui/icons";
import { requestOpenAuth } from "@/features/auth/auth-drawer";
import { container } from "./container";

export function LandingFinalCta() {
  return (
    <section className="bg-pe-surface py-14 sm:py-16">
      <div className={container}>
        <div className="rounded-2xl bg-gradient-to-br from-pe-teal-dark via-pe-teal-dark to-pe-teal p-8 text-center text-white shadow-elevated sm:p-12">
          <h2 className="mx-auto max-w-2xl text-2xl leading-tight font-bold text-white sm:text-4xl">
            Chăm sóc sức khỏe chủ động, minh bạch và đúng quy chuẩn khi xa nhà
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-sm leading-6 text-white/85 sm:text-base">
            Tra cứu danh mục đối chiếu DAV, gửi đơn thuốc cho dược sĩ duyệt và theo dõi mọi đơn hàng ở cùng
            một nơi.
          </p>
          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/medicines"
              className="btn h-12 rounded-full bg-white px-7 text-[15px] font-bold text-pe-teal-dark hover:bg-pe-teal-soft"
            >
              <ShoppingCart aria-hidden className="size-4.5" /> Mua thuốc &amp; Tra cứu danh mục
            </Link>
            <Link
              href="/submit-prescription"
              className="btn h-12 rounded-full border border-white/40 bg-white/10 px-6 text-[15px] font-semibold text-white hover:bg-white/20"
            >
              <FileUp aria-hidden className="size-4.5" /> Gửi đơn thuốc ngay
            </Link>
            <button
              type="button"
              onClick={() => requestOpenAuth("register")}
              className="btn h-12 rounded-full border border-white/40 bg-white/10 px-6 text-[15px] font-semibold text-white hover:bg-white/20"
            >
              Tạo tài khoản <ArrowRight aria-hidden className="size-4" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
