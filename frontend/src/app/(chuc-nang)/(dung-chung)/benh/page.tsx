import type { Metadata } from "next";
import { DiseaseDirectory } from "@/features/diseases/disease-directory";

export const metadata: Metadata = {
  title: "Tìm hiểu về Bệnh",
  description:
    "Tra cứu các chủ đề sức khỏe thường gặp theo vùng cơ thể và nhóm chuyên khoa. Thông tin tham khảo, không thay thế chẩn đoán bác sĩ.",
};

export default function Page() {
  return <DiseaseDirectory />;
}
