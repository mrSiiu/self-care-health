import { AssistantWidget } from "@/features/assistant/assistant-widget";
import { ConsultationWidget } from "@/features/consultation/consultation-widget";
import { AuthDrawer } from "@/features/auth/auth-drawer";
import { CartDrawer } from "@/features/orders/cart-drawer";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";

export function StorefrontFrame({ children }: { children: React.ReactNode }) {
  return (
    <>
      <SiteHeader />
      <main id="noi-dung" className="flex-1">
        {children}
      </main>
      <SiteFooter />
      <AssistantWidget />
      <ConsultationWidget />
      <AuthDrawer />
      <CartDrawer />
    </>
  );
}
