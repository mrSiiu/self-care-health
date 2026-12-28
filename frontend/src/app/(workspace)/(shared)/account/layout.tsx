import { PersonalShell } from "@/features/account/personal-shell";

export default function PersonalLayout({ children }: { children: React.ReactNode }) {
  return <PersonalShell>{children}</PersonalShell>;
}
