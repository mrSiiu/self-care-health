"use client";

import { images } from "@/assets/images";
import Link from "next/link";
import { useState } from "react";
import { SafeImage } from "@/components/media/safe-image";
import { Card, Notice, PageHeader, RxBadge } from "@/components/ui";
import { MEDICINES } from "@/mocks";

export function RegCheck() {
  const [q, setQ] = useState("");
  const [asked, setAsked] = useState<string | null>(null);
  const norm = (s: string) => s.toUpperCase().replace(/\s+/g, "");
  const found = asked ? MEDICINES.find((m) => norm(m.regNo) === norm(asked)) : undefined;
  const run = (v: string) => {
    setQ(v);
    setAsked(v.trim() || null);
  };

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        title="Kiểm tra số đăng ký"
        desc="Nhập số đăng ký in trên vỏ hộp để so tên thuốc, hoạt chất và nhà sản xuất."
      />
      <Card>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            run(q);
          }}
        >
          <label htmlFor="sdk" className="mb-1.5 block font-medium">
            Số đăng ký
          </label>
          <div className="flex flex-wrap gap-3">
            <input
              id="sdk"
              required
              className="field min-w-0 flex-1 basis-56"
              placeholder="MH-1001-26"
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
            <button className="btn btn-primary">Kiểm tra</button>
          </div>
        </form>
        <p className="mt-3 text-brand-muted">
          Thử với{" "}
          <button className="link" onClick={() => run("MH-1001-26")}>
            MH-1001-26
          </button>{" "}
          hoặc{" "}
          <button className="link" onClick={() => run("MH-9999-26")}>
            MH-9999-26
          </button>
        </p>
      </Card>
      <div aria-live="polite" className="mt-6">
        {found && (
          <Card>
            <div className="flex flex-wrap gap-5">
              <SafeImage src={images.product_placeholder} alt="" className="size-32" sizes="128px" />
              <div className="min-w-0 flex-1 basis-60">
                <RxBadge rx={found.rx} />
                <h2 className="mt-2 text-xl font-semibold">{found.name}</h2>
                <p>Hoạt chất: {found.ingredients.join(", ")}</p>
                <p>
                  {found.form}, {found.pack.toLowerCase()}
                </p>
                <p>Nhà sản xuất: {found.maker}</p>
                <Link href={`/tra-cuu/${found.slug}`} className="link mt-2 inline-block">
                  Xem chi tiết thuốc
                </Link>
              </div>
            </div>
            <div className="mt-5">
              <Notice title="Có trong danh mục minh họa">
                So kỹ các thông tin trên với vỏ hộp. Khớp số đăng ký chưa đủ để kết luận thuốc là thật.
              </Notice>
            </div>
          </Card>
        )}
        {asked && !found && (
          <Notice tone="coral" title={`Không thấy số ${asked}`}>
            Kiểm tra lại từng ký tự trên vỏ hộp. Nếu vẫn không thấy, đừng dùng thuốc và mang hộp đến hỏi dược
            sĩ.
          </Notice>
        )}
      </div>
      <p className="mt-6 text-brand-muted">
        Dữ liệu ở đây là minh họa. Với thuốc thật, hãy tra trên cổng của Cục Quản lý Dược, Bộ Y tế.
      </p>
    </div>
  );
}
