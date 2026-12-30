import type { Metadata } from "next";
import { AdminCatalog } from "@/features/admin/catalog";

export const metadata: Metadata = { title: "Danh mục thuốc" };

export default function Page() {
  return <AdminCatalog />;
}
