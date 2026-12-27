import type { Metadata } from "next";
import { RoleGate } from "@/components/layout/role-gate";
import { Chat } from "@/features/consultation/chat";

export const metadata: Metadata = { title: "Tư vấn dược sĩ" };

export default function Page() {
  return (
    <RoleGate allow={["nguoi-dung", "duoc-si"]}>
      <Chat />
    </RoleGate>
  );
}
