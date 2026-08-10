"use client";

import {
  MapPin,
  GraduationCap,
  Code,
  Trophy,
  type LucideIcon,
} from "lucide-react";
import SectionWrapper from "@/components/ui/SectionWrapper";
import { PlaceholderImage } from "@/components/ui/PlaceholderImage";
import {
  resolveJustinIdentityAsset,
  selectResponsiveSource,
} from "@/lib/governance/assets";
import { cn } from "@/lib/utils";

interface AboutSectionProps {
  bio: string;
  keyFacts: { label: string; value: string; icon: string }[];
}

/** Maps icon string identifiers to Lucide icon components */
const iconMap: Record<string, LucideIcon> = {
  "map-pin": MapPin,
  "graduation-cap": GraduationCap,
  code: Code,
  trophy: Trophy,
};

const justinProfile = resolveJustinIdentityAsset();
const justinProfileAboutSource = selectResponsiveSource(justinProfile, 200);

/**
 * AboutSection — parallax bio section with key facts grid.
 * Displays a two-column layout (image + bio) and a responsive key facts grid below.
 *
 * Validates: Requirements 3.1, 3.2, 3.3, 3.4
 */
export default function AboutSection({
  bio,
  keyFacts,
}: AboutSectionProps) {
  return (
    <SectionWrapper
      id="about"
      className="py-20 px-4 sm:px-6 lg:px-8 max-w-6xl mx-auto"
    >
      {/* Section Heading */}
      <h2 className="text-3xl sm:text-4xl font-bold text-text-primary mb-12 text-center">
        About Me
      </h2>

      {/* Two-column layout: image left, bio right */}
      <div className="flex flex-col md:flex-row items-center gap-8 md:gap-12 mb-16">
        {/* Avatar / Image */}
        <div className="flex-shrink-0">
          <PlaceholderImage
            src={justinProfileAboutSource}
            alt={justinProfile.alt}
            variant="circle"
            size={200}
            className="border-2 border-accent shadow-lg"
          />
        </div>

        {/* Bio paragraph */}
        <p className="text-text-secondary leading-relaxed text-base sm:text-lg max-w-2xl text-center md:text-left">
          {bio}
        </p>
      </div>

      {/* Key Facts Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        {keyFacts.map((fact) => {
          const IconComponent = iconMap[fact.icon] || Code;
          return (
            <div
              key={fact.label}
              className={cn(
                "flex flex-col items-center text-center p-4 sm:p-6 rounded-xl",
                "bg-surface border border-border",
                "transition-colors duration-200 hover:border-accent"
              )}
            >
              <IconComponent
                className="w-8 h-8 text-accent mb-3"
                aria-hidden="true"
              />
              <span className="text-sm font-bold text-text-primary mb-1">
                {fact.label}
              </span>
              <span className="text-sm text-text-secondary">{fact.value}</span>
            </div>
          );
        })}
      </div>
    </SectionWrapper>
  );
}
