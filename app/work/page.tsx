import type { Metadata } from "next";
import { selectPublishedProjects } from "@/lib/governance/selectors";
import { portfolioContent } from "@/data/content/portfolio-content";
import { ProjectCard } from "@/components/shared";
import { generateRouteMetadata } from "@/lib/metadata/route-metadata";

export const metadata: Metadata = generateRouteMetadata("/work");

export default function WorkPage() {
  const projects = selectPublishedProjects(portfolioContent, "page");

  return (
    <div className="surface-paper min-h-screen">
      <div className="grid-editorial py-[var(--space-16)] sm:py-[var(--space-24)]">
        {/* Page heading */}
        <div className="col-span-full">
          <h1 className="type-display-lg text-[var(--text-primary)]">Work</h1>
          <p className="type-prose-lg text-[var(--text-secondary)] mt-4">
            Selected projects and case studies.
          </p>
        </div>

        {/* Project grid */}
        <div className="col-span-full grid-collection mt-[var(--space-12)]">
          {projects.map((project) => (
            <ProjectCard key={project.slug} project={project} />
          ))}
        </div>
      </div>
    </div>
  );
}
