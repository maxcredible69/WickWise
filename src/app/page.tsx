import "../styles/landing.css";
import { Bento } from "@/components/landing/Bento";
import { Faq } from "@/components/landing/Faq";
import { FinalCta } from "@/components/landing/FinalCta";
import { Footer } from "@/components/landing/Footer";
import { Hero } from "@/components/landing/Hero";
import { LandingEffects } from "@/components/landing/LandingEffects";
import { Nav } from "@/components/landing/Nav";
import { Pricing } from "@/components/landing/Pricing";
import { ScrollStory } from "@/components/landing/ScrollStory";

/** Landing page: light, one idea per section. Server component; only the parts that react to scrolling or clicks are client components. */
export default function LandingPage() {
  return (
    <div className="wl">
      <a href="#main" className="wl-skip">
        Skip to content
      </a>
      <Nav />
      <main id="main">
        <Hero />
        <ScrollStory />
        <Bento />
        <Pricing />
        <Faq />
        <FinalCta />
      </main>
      <Footer />
      <LandingEffects />
    </div>
  );
}
