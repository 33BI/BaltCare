import { Suspense } from "react";
import { FeaturedDoctorsSection } from "@/features/home/components/featured-doctors-section";
import { HeroSection } from "@/features/home/components/hero-section";
import {
  ClinicPartnershipSection,
  HowItWorksSection,
  WhyBaltCareSection,
} from "@/features/home/components/information-sections";
import { ContactSection } from "@/features/contact/components/contact-section";
import { SpecialtiesSection } from "@/features/home/components/specialties-section";
import { resolveLocale } from "@/i18n/locale";

export const dynamic = "force-dynamic";

type HomePageProps = {
  params: Promise<{ locale: string }>;
};

export default async function HomePage({ params }: HomePageProps) {
  const locale = await resolveLocale(params);

  return (
    <>
      <HeroSection />
      <Suspense fallback={<div aria-hidden="true" className="min-h-[34rem] sm:min-h-[28rem]" />}>
        <SpecialtiesSection locale={locale} />
      </Suspense>
      <Suspense fallback={<div aria-hidden="true" className="min-h-[96rem] lg:min-h-[52rem]" />}>
        <FeaturedDoctorsSection locale={locale} />
      </Suspense>
      <HowItWorksSection />
      <WhyBaltCareSection />
      <ClinicPartnershipSection />
      <ContactSection />
    </>
  );
}
