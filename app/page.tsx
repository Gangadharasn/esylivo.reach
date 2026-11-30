import { Manrope } from "next/font/google";
import { redirect } from "next/navigation";

import { Footer } from "@/components/home/layout/Footer";
import { Header } from "@/components/home/layout/Header";
import { MotionProvider } from "@/components/home/MotionProvider";
import { Bento } from "@/components/home/sections/Bento";
import { Faq } from "@/components/home/sections/Faq";
import { Features } from "@/components/home/sections/Features";
import { FeaturedRoles } from "@/components/home/sections/FeaturedRoles";
import { Hero } from "@/components/home/sections/Hero";
import { InfoBlocks } from "@/components/home/sections/InfoBlocks";
import { Marquee } from "@/components/home/sections/Marquee";
import { Pricing } from "@/components/home/sections/Pricing";
import { ProductPreview } from "@/components/home/sections/ProductPreview";
import { Statement } from "@/components/home/sections/Statement";
import { getCurrentUser } from "@/lib/auth";

// The landing page uses Manrope; the rest of the app keeps Plus Jakarta Sans.
const manrope = Manrope({ subsets: ["latin"], variable: "--font-manrope", display: "swap" });

export default async function Home() {
  if (await getCurrentUser()) redirect("/dashboard");

  return (
    <div className={`jh ${manrope.variable}`}>
      <MotionProvider>
        <Header />
        <Hero />
        {/* Everything below scrolls up over the sticky hero. */}
        <main className="relative z-10 bg-jh-surface">
          <InfoBlocks />
          <Bento />
          <FeaturedRoles />
          <Statement />
          <ProductPreview />
          <Features />
          <Pricing />
          <Faq />
          <Marquee />
        </main>
        <Footer />
      </MotionProvider>
    </div>
  );
}
