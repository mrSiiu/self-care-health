import { Hero } from "@/features/home/hero";
import { HowItWorks } from "@/features/home/how-it-works";
import { Responsibilities } from "@/features/home/responsibilities";
import { Situations } from "@/features/home/situations";
import { TimezoneSection } from "@/features/home/timezone-section";

export default function HomePage() {
  return (
    <>
      <Hero />
      <HowItWorks />
      <Situations />
      <TimezoneSection />
      <Responsibilities />
    </>
  );
}
