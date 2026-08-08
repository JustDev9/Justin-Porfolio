"use client";

import SectionWrapper from "@/components/ui/SectionWrapper";
import TextReveal from "@/components/effects/TextReveal";
import ProjectCard from "@/components/ui/ProjectCard";

interface ProjectsSectionProps {
  projects: {
    title: string;
    description: string;
    technologies: string[];
    sourceUrl: string;
    demoUrl?: string;
  }[];
}

/**
 * ProjectsSection — responsive grid of project cards with staggered entrance.
 * Displays 3-12 project cards in a responsive grid layout:
 * - 1 column on mobile (<768px)
 * - 2 columns on tablet (768-1024px)
 * - 3 columns on desktop (≥1024px)
 *
 * Each card has a 100ms stagger delay for entrance animation.
 *
 * Validates: Requirements 4.1, 4.6, 8.1, 8.2
 */
export default function ProjectsSection({ projects }: ProjectsSectionProps) {
  return (
    <SectionWrapper
      id="projects"
      className="py-20 px-4 sm:px-6 lg:px-8 max-w-6xl mx-auto"
    >
      {/* Section Heading */}
      <TextReveal
        text="Projects"
        tag="h2"
        mode="word"
        className="text-3xl sm:text-4xl font-bold text-text-primary mb-12 text-center"
      />

      {/* Responsive Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {projects.map((project, index) => (
          <ProjectCard
            key={project.title}
            title={project.title}
            description={project.description}
            technologies={project.technologies}
            sourceUrl={project.sourceUrl}
            demoUrl={project.demoUrl}
            index={index}
          />
        ))}
      </div>
    </SectionWrapper>
  );
}
