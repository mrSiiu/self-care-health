"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Card, Empty } from "@/components/ui";
import {
  apiGetMedicine,
  apiListBranches,
  apiListMedicines,
  type ApiBranch,
  type ApiMedicine,
  type ApiMedicineDetail,
} from "@/lib/api-client";
import { MedicineOrderView, type OrderMedicineModel } from "./medicine-order-view";

export function LiveMedicineDetail({ slug }: { slug: string }) {
  const [detail, setDetail] = useState<ApiMedicineDetail | null>(null);
  const [branches, setBranches] = useState<ApiBranch[]>([]);
  const [related, setRelated] = useState<ApiMedicine[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    Promise.all([apiGetMedicine(slug), apiListBranches().catch(() => [] as ApiBranch[])])
      .then(async ([med, br]) => {
        if (!active) return;
        setDetail(med);
        setBranches(br);

        const firstIngredient = med.ingredients[0]?.name?.trim();
        if (firstIngredient) {
          try {
            const page = await apiListMedicines({ q: firstIngredient, page: 0 });
            if (active) {
              setRelated(page.items.filter((m) => m.id !== med.medicine.id).slice(0, 6));
            }
          } catch {
            /* Không chặn trang chính nếu tải gợi ý thất bại */
          }
        }
      })
      .catch((err: unknown) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : "Không tìm thấy thông tin thuốc trên máy chủ.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [slug]);

  if (loading) {
    return <Card className="py-12 text-center text-pe-muted">Đang tải thông tin thuốc từ máy chủ...</Card>;
  }

  if (error || !detail) {
    return (
      <Empty title="Không tìm thấy thuốc">
        <p>{error ?? "Sản phẩm không tồn tại trên máy chủ."}</p>
        <Link href="/medicines" className="btn btn-teal mt-4">
          Quay lại tra cứu
        </Link>
      </Empty>
    );
  }

  const { medicine, ingredients } = detail;

  const model: OrderMedicineModel = {
    id: medicine.id,
    units: detail.units,
    slug: medicine.slug,
    name: medicine.name,
    rx: medicine.prescription,
    price: medicine.price,
    pack: medicine.packageSize,
    dosageForm: medicine.dosageForm,
    registrationNumber: medicine.registrationNumber,
    maker: null,
    group: medicine.prescription ? "Thuốc kê đơn" : "Thuốc không kê đơn",
    summary: medicine.prescription
      ? "Thuốc kê đơn trong danh mục đối chiếu Cục Quản lý Dược – Bộ Y tế. Chỉ bán khi có đơn bác sĩ hợp lệ đã được dược sĩ duyệt."
      : "Thuốc trong danh mục đối chiếu Cục Quản lý Dược – Bộ Y tế. Vui lòng trao đổi dược sĩ trước khi đặt mua.",
    ingredients: ingredients.map((i) => ({ name: i.name, strength: i.strength })),
    cautions: medicine.prescription
      ? [
          "Thuốc kê đơn bắt buộc có đơn bác sĩ còn hạn 5 ngày đã được dược sĩ duyệt.",
          "Chỉ nhận và thanh toán tại quầy nhà thuốc; mang theo đơn gốc khi đến nhận.",
          "Không tự ý tăng/giảm liều hoặc chia sẻ thuốc cho người khác.",
        ]
      : [
          "Đọc kỹ hướng dẫn sử dụng in trên hộp thuốc trước khi dùng.",
          "Kiểm tra hoạt chất trùng lặp nếu bạn đang dùng nhiều loại thuốc cùng lúc.",
          "Trao đổi dược sĩ hoặc bác sĩ nếu triệu chứng kéo dài hoặc nặng hơn.",
        ],
    storage:
      "Bảo quản nơi khô ráo, thoáng mát, tránh ánh sáng trực tiếp và nhiệt độ cao theo đúng hướng dẫn trên bao bì.",
    branches: branches.map((b) => ({
      id: b.id,
      name: b.name,
      address: b.address,
      hours: b.hours,
    })),
    related: related.map((m) => ({
      slug: m.slug,
      name: m.name,
      pack: m.packageSize,
      price: m.price,
      rx: m.prescription,
    })),
  };

  return <MedicineOrderView item={model} />;
}
