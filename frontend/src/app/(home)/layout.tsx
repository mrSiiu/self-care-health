import { StorefrontFrame } from "@/components/layout/storefront-frame";

export default function HomeLayout({ children }: { children: React.ReactNode }) {
  return <StorefrontFrame>{children}</StorefrontFrame>;
}
