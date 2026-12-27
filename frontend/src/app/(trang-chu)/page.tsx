import { CategoryCarousel } from "@/features/home/category-carousel";
import { DiseaseLookupSection } from "@/features/home/disease-lookup";
import { HealthCheckBanner } from "@/features/home/health-check-banner";
import { Hero } from "@/features/home/hero";
import { HowItWorks } from "@/features/home/how-it-works";
import { NeedTabsShelf } from "@/features/home/need-tabs-shelf";
import { PharmacyNetworkBar } from "@/features/home/pharmacy-network-bar";
import { QuickActionsBar } from "@/features/home/quick-actions-bar";
import { StorefrontShowcase } from "@/features/home/storefront-showcase";

export default function HomePage() {
  return (
    <>
      <Hero />
      <QuickActionsBar />
      <StorefrontShowcase />
      <CategoryCarousel />
      <HealthCheckBanner />
      <NeedTabsShelf />
      <DiseaseLookupSection />
      <HowItWorks />
      <PharmacyNetworkBar />
    </>
  );
}
