
import LandingHeader from "../components/landing/LandingHeader";
import HeroSection from "../components/landing/HeroSection";
import DashboardPreview from "../components/landing/DashboardPreview";
import FeaturesSection from "../components/landing/FeaturesSection";
import BenefitsSection from "../components/landing/BenefitsSection";
import AISection from "../components/landing/AISection";
import PricingSection from "../components/landing/PricingSection";
import FAQSection from "../components/landing/FAQSection";
import CTASection from "../components/landing/CTASection";
import LandingFooter from "../components/landing/LandingFooter";

interface LandingPageProps {
  onLogin: () => void;
  onRegister: () => void;
  onOpenLegalPage: (page: "privacy" | "terms") => void;
}

export default function LandingPage({
  onLogin,
  onRegister,
  onOpenLegalPage,
}: LandingPageProps) {
  return (
    <div className="min-h-dvh w-full bg-white text-slate-900">

      <LandingHeader
        onLogin={onLogin}
        onRegister={onRegister}
      />

      <main>
        <HeroSection
          onRegister={onRegister}
        />

        <DashboardPreview />

        <FeaturesSection />

        <BenefitsSection
          onRegister={onRegister}
        />

        <AISection />

        <PricingSection
          onRegister={onRegister}
        />

        <FAQSection />

        <CTASection
          onLogin={onLogin}
          onRegister={onRegister}
        />
      </main>

      <LandingFooter
        onLogin={onLogin}
        onRegister={onRegister}
        onTerms={() => onOpenLegalPage("terms")}
        onPrivacy={() => onOpenLegalPage("privacy")}
      />
    </div>
  );
}
