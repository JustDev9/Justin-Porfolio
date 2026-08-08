"use client";

import { portfolioData } from "@/data/portfolio-data";
import { LoadingScreen } from "@/components/effects/LoadingScreen";
import CustomCursor from "@/components/effects/CustomCursor";
import { Navbar } from "@/components/layout/Navbar";
import HeroSection from "@/components/sections/HeroSection";
import AchievementsSection from "@/components/sections/AchievementsSection";
import AboutSection from "@/components/sections/AboutSection";
import ProjectsSection from "@/components/sections/ProjectsSection";
import SkillsSection from "@/components/sections/SkillsSection";
import ContactSection from "@/components/sections/ContactSection";
import { Footer } from "@/components/layout/Footer";

/**
 * Main page composing all sections in correct order.
 * LoadingScreen, CustomCursor, and Navbar are outside <main> as overlays/global effects.
 * Content sections are inside <main id="main-content"> for accessibility
 * (LoadingScreen manages aria-hidden on this element during intro animation).
 *
 * Section order inside main:
 * HeroSection → AchievementsSection → AboutSection → ProjectsSection → SkillsSection → ContactSection → Footer
 *
 * Validates: Requirements 1.1, 2.2, 7.3, 9.3, 9.6, 9.7
 */
export default function Home() {
  return (
    <>
      {/* Global overlays — outside main */}
      <LoadingScreen />
      <CustomCursor />

      {/* Fixed navigation — outside main */}
      <Navbar />

      {/* Main content area — semantic HTML with ID for accessibility */}
      <main id="main-content">
        <HeroSection
          personalInfo={portfolioData.personal}
          imageSrc="/images/profile.jpg"
        />

        <AchievementsSection achievements={portfolioData.achievements} />

        <AboutSection
          bio={portfolioData.personal.bio}
          keyFacts={portfolioData.keyFacts}
          imageSrc="/images/profile.jpg"
        />

        <ProjectsSection projects={portfolioData.projects} />

        <SkillsSection skillCategories={portfolioData.skillCategories} />

        <ContactSection
          socialLinks={portfolioData.socialLinks}
          email={portfolioData.personal.email}
        />

        <Footer />
      </main>
    </>
  );
}
