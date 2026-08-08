"use client";

import SectionWrapper from "@/components/ui/SectionWrapper";
import TextReveal from "@/components/effects/TextReveal";
import SkillBadge from "@/components/ui/SkillBadge";

interface SkillsSectionProps {
  skillCategories: {
    name: string;
    skills: { name: string; iconKey: string }[];
  }[];
}

/**
 * SkillsSection — displays skills grouped into named categories
 * with a responsive grid of animated SkillBadges.
 * Staggered entrance animation when 25% enters viewport (≤200ms delay, ≤500ms per item).
 * Running index maintained across categories for continuous stagger effect.
 *
 * Validates: Requirements 5.1, 5.2, 5.3, 8.1, 8.2
 */
export default function SkillsSection({ skillCategories }: SkillsSectionProps) {
  let runningIndex = 0;

  return (
    <SectionWrapper
      id="skills"
      className="py-20 px-4 sm:px-6 lg:px-8 max-w-6xl mx-auto"
    >
      {/* Section Heading */}
      <TextReveal
        text="Skills"
        tag="h2"
        mode="word"
        className="text-3xl sm:text-4xl font-bold text-text-primary mb-12 text-center"
      />

      {/* Skill Categories */}
      <div className="space-y-10">
        {skillCategories.map((category) => {
          const categorySkills = category.skills.map((skill) => {
            const element = (
              <SkillBadge
                key={`${category.name}-${skill.name}`}
                name={skill.name}
                iconKey={skill.iconKey}
                index={runningIndex}
              />
            );
            runningIndex++;
            return element;
          });

          return (
            <div key={category.name}>
              <h3 className="text-xl font-semibold text-text-primary mb-4">
                {category.name}
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
                {categorySkills}
              </div>
            </div>
          );
        })}
      </div>
    </SectionWrapper>
  );
}
