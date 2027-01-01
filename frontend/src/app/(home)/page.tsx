import { DiseaseLookupSection } from "@/features/home/disease-lookup";
import { HealthCheckBanner } from "@/features/home/health-check-banner";
import { Hero } from "@/features/home/hero";
import { HowItWorks } from "@/features/home/how-it-works";
import { PharmacyNetworkBar } from "@/features/home/pharmacy-network-bar";
import { StorefrontShowcase } from "@/features/home/storefront-showcase";

export default function HomePage() {
  return (
    <>
      <Hero />
      <StorefrontShowcase />
      <HealthCheckBanner />
      <DiseaseLookupSection />
      <HowItWorks />
      <PharmacyNetworkBar />
    </>
  );
}
