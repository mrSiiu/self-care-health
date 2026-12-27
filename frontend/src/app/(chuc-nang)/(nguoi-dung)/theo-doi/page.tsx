import type { Metadata } from "next";
import { Followers } from "@/features/care-circle/followers";

export const metadata: Metadata = { title: "Người thân và bác sĩ" };

export default function Page() {
  return <Followers />;
}
