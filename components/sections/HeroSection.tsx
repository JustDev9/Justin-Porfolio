"use client";

import dynamic from "next/dynamic";
import { ParticleGrid } from "@/components/effects/ParticleGrid";
import { GradientBlobs } from "@/components/effects/GradientBlobs";
import Lanyard from "@/components/hero/Lanyard";
import IDCard from "@/components/hero/IDCard";
import ScrollIndicator from "@/components/ui/ScrollIndicator";
import {
  resolveJustinIdentityAsset,
  selectResponsiveSource,
} from "@/lib/governance/assets";

/**
 * DynamicHeroScene — Three.js 3D floating shapes loaded client-side only.
 * SSR disabled since Three.js requires browser APIs (WebGL).
 */
const DynamicHeroScene = dynamic(
  () => import("@/components/three/HeroScene"),
  { ssr: false }
);

export interface HeroSectionProps {
  personalInfo: { fullName: string; tagline: string };
}

const justinProfile = resolveJustinIdentityAsset();
const justinProfileCardSource = selectResponsiveSource(justinProfile, 320);

/**
 * HeroSection — composes IDCard, Lanyard, HeroScene, and ScrollIndicator
 * into a full-viewport hero with layered backgrounds.
 *
 * Layer ordering: ParticleGrid → GradientBlobs → HeroScene → IDCard (foreground)
 *
 * Validates: Requirements 1.1, 1.2, 1.3, 1.4, 1.5, 1.6
 */
export default function HeroSection({ personalInfo }: HeroSectionProps) {
  return (
    <section
      id="hero"
      className="relative min-h-screen lg:h-screen overflow-hidden flex flex-col items-center justify-center"
    >
      {/* Background layers — absolute positioned, z-0 */}
      <div className="absolute inset-0 z-0">
        <ParticleGrid />
      </div>
      <div className="absolute inset-0 z-0">
        <GradientBlobs />
      </div>
      <div className="absolute inset-0 z-0">
        <DynamicHeroScene />
      </div>

      {/* Foreground content — relative, z-10, centered */}
      <div className="relative z-10 flex flex-col items-center justify-center w-full px-4">
        {/* H1 heading — largest text element in section (requirement 1.1) */}
        <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold font-heading text-text-primary text-center mb-6">
          {personalInfo.fullName}
        </h1>

        {/* Lanyard + IDCard composition */}
        <div className="relative flex flex-col items-center">
          {/* Lanyard at top center */}
          <Lanyard />

          {/* IDCard below lanyard */}
          <div className="mt-[100px]">
            <IDCard
              name={personalInfo.fullName}
              title={personalInfo.tagline}
              imageSrc={justinProfileCardSource}
              imageAlt={justinProfile.alt}
            />
          </div>
        </div>
      </div>

      {/* ScrollIndicator at the absolute bottom of the section */}
      <ScrollIndicator />
    </section>
  );
}
