import { RoleGate } from "@/components/layout/role-gate";

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <main id="noi-dung" className="min-w-0 flex-1">
      <RoleGate allow={["pharmacist"]}>{children}</RoleGate>
    </main>
  );
}
