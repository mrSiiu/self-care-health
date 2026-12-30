import { CampaignWideBanner } from "@/features/home/campaign-wide-banner";
import { CategoryCarousel } from "@/features/home/category-carousel";
import { DiseaseLookupSection } from "@/features/home/disease-lookup";
import { HealthCheckBanner } from "@/features/home/health-check-banner";
import { Hero } from "@/features/home/hero";
import { HowItWorks } from "@/features/home/how-it-works";
import { NeedTabsShelf } from "@/features/home/need-tabs-shelf";
import { OtcFlashSale } from "@/features/home/otc-flash-sale";
import { PharmacyNetworkBar } from "@/features/home/pharmacy-network-bar";
import { PromoBannersStrip } from "@/features/home/promo-banners-strip";
import { StorefrontShowcase } from "@/features/home/storefront-showcase";

export default function HomePage() {
  return (
    <>
      <Hero />
      <OtcFlashSale />
      <StorefrontShowcase />
      <PromoBannersStrip />
      <CategoryCarousel />
      <HealthCheckBanner />
      <NeedTabsShelf />
      <CampaignWideBanner />
      <DiseaseLookupSection />
      <HowItWorks />
      <PharmacyNetworkBar />
    </>
  );
}
