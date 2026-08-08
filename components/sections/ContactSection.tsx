"use client";

import SectionWrapper from "@/components/ui/SectionWrapper";
import TextReveal from "@/components/effects/TextReveal";
import { MagneticButton } from "@/components/effects/MagneticButton";
import SocialLink from "@/components/ui/SocialLink";

interface ContactSectionProps {
  socialLinks: {
    platform: string;
    url: string;
    iconKey: string;
    isEmail: boolean;
  }[];
  email: string;
}

/**
 * ContactSection — displays social links and email CTA with magnetic button interaction.
 * Social links include at minimum GitHub and LinkedIn.
 * Email link triggers default mail client via mailto.
 * External links open in new tabs.
 *
 * Validates: Requirements 6.1, 6.2, 6.3, 6.4, 6.5
 */
export default function ContactSection({
  socialLinks,
  email,
}: ContactSectionProps) {
  return (
    <SectionWrapper
      id="contact"
      className="py-20 px-4 sm:px-6 lg:px-8 max-w-4xl mx-auto"
    >
      <div className="flex flex-col items-center text-center">
        {/* Section Heading */}
        <TextReveal
          text="Get In Touch"
          tag="h2"
          mode="word"
          className="text-3xl sm:text-4xl font-bold text-text-primary mb-6"
        />

        {/* Intro paragraph */}
        <p className="text-text-secondary text-lg max-w-xl mb-10">
          I&apos;m always open to new opportunities and collaborations. Feel
          free to reach out!
        </p>

        {/* Social links row */}
        <div className="flex items-center justify-center gap-4 mb-10">
          {socialLinks.map((link) => (
            <SocialLink
              key={link.platform}
              platform={link.platform}
              url={link.url}
              iconKey={link.iconKey}
              isEmail={link.isEmail}
            />
          ))}
        </div>

        {/* Email CTA with MagneticButton */}
        <MagneticButton
          as="a"
          href={`mailto:${email}`}
          className="inline-flex items-center gap-2 px-8 py-3 rounded-full bg-accent text-white font-semibold text-lg transition-colors duration-200 hover:bg-accent-hover focus:outline-none focus:ring-2 focus:ring-accent focus:ring-offset-2 focus:ring-offset-background"
        >
          Say Hello
        </MagneticButton>

        {/* Email displayed as clickable text */}
        <a
          href={`mailto:${email}`}
          className="mt-6 text-text-secondary hover:text-accent transition-colors duration-200 underline underline-offset-4 text-sm sm:text-base focus:outline-none focus:ring-2 focus:ring-accent focus:ring-offset-2 focus:ring-offset-background rounded"
        >
          {email}
        </a>
      </div>
    </SectionWrapper>
  );
}
