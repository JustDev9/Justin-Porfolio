"use client";

import SectionWrapper from "@/components/ui/SectionWrapper";
import TextReveal from "@/components/effects/TextReveal";
import AchievementCard from "@/components/ui/AchievementCard";

export interface AchievementsSectionProps {
  achievements: {
    icon: string;
    title: string;
    description: string;
    category: string;
  }[];
}

/**
 * AchievementsSection — first section after the hero.
 * Displays achievements in a responsive grid with staggered entrance animations.
 * Section heading uses TextReveal word-mode animation.
 *
 * Validates: Requirements 3.3, 7.3, 8.1
 */
export default function AchievementsSection({
  achievements,
}: AchievementsSectionProps) {
  return (
    <SectionWrapper
      id="achievements"
      className="py-20 px-4 sm:px-6 lg:px-8 max-w-6xl mx-auto"
    >
      {/* Section Heading with word-by-word reveal */}
      <TextReveal
        text="Achievements & Awards"
        tag="h2"
        mode="word"
        className="text-3xl sm:text-4xl font-bold text-text-primary mb-12 text-center"
      />

      {/* Responsive achievements grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {achievements.map((achievement, index) => (
          <AchievementCard
            key={`${achievement.title}-${index}`}
            icon={achievement.icon}
            title={achievement.title}
            description={achievement.description}
            index={index}
          />
        ))}
      </div>
    </SectionWrapper>
  );
}
