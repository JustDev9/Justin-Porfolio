import Link from "next/link";
import type { PublicStandardProject, PublicNdaProject } from "@/lib/governance/selectors";
import { cn } from "@/lib/utils";
import TechnologyList from "./TechnologyList";
import ExternalLink from "./ExternalLink";

interface ProjectCardProps {
  project: PublicStandardProject | PublicNdaProject;
  /** Mark as priority for LCP-critical rendering. */
  priority?: boolean;
}

/**
 * Server-rendered project summary card.
 *
 * - Title, role, and summary are always visible (no hover-dependency).
 * - Focus and hover states provide identical information/emphasis.
 * - External links include opener isolation; absent URLs show "Unavailable".
 * - Min 44×44 interactive targets per WCAG 2.5.8.
 */
export default function ProjectCard({ project }: ProjectCardProps) {
  if (project.kind === "nda") {
    return <NdaProjectCard project={project} />;
  }

  return <StandardProjectCard project={project} />;
}

function StandardProjectCard({ project }: { project: PublicStandardProject }) {
  const fieldColor = projectFieldColor(project.projectField);

  return (
    <article
      className={cn(
        "group flex flex-col h-full",
        "surface-paper rounded-[var(--radius-lg)] p-6",
        "border border-[var(--border-hairline)]",
        "state-hover-border",
        "focus-within:border-[var(--accent-core)]",
        "transition-colors-fast",
      )}
    >
      {/* Field indicator */}
      <div
        className="w-8 h-1 rounded-full mb-4"
        style={{ backgroundColor: fieldColor }}
        aria-hidden="true"
      />

      {/* Title — always visible */}
      <h3 className="type-display-md text-[var(--text-primary)]">
        {project.title ?? "Untitled Project"}
      </h3>

      {/* Role — always visible */}
      {project.role && (
        <p className="type-meta text-[var(--text-secondary)] mt-1">
          {project.role}
        </p>
      )}

      {/* Summary */}
      {project.summary && (
        <p className="type-prose text-[var(--text-secondary)] mt-3">
          {project.summary}
        </p>
      )}

      {/* Technologies */}
      <div className="mt-4">
        <TechnologyList technologies={project.technologies} />
      </div>

      {/* Actions */}
      <div className="mt-auto pt-6 flex flex-wrap items-center gap-4 border-t border-[var(--border-hairline)]">
        {/* Case study link */}
        <Link
          href={`/work/${project.slug}`}
          className={cn(
            "inline-flex items-center target-min",
            "type-meta text-[var(--accent-dark)]",
            "state-hover-underline transition-colors-fast",
            "focus-visible:outline-2 focus-visible:outline-[var(--focus-ring)] focus-visible:outline-offset-[var(--focus-ring-offset)]",
          )}
        >
          View case study
        </Link>

        {/* Source link */}
        <ExternalLink
          link={project.source}
          label="Source"
          className="type-meta text-[var(--accent-dark)]"
        />

        {/* Live link */}
        <ExternalLink
          link={project.live}
          label="Live"
          className="type-meta text-[var(--accent-dark)]"
        />
      </div>
    </article>
  );
}

function NdaProjectCard({ project }: { project: PublicNdaProject }) {
  const fieldColor = projectFieldColor(project.projectField);

  return (
    <article
      className={cn(
        "group flex flex-col h-full",
        "surface-paper rounded-[var(--radius-lg)] p-6",
        "border border-[var(--border-hairline)]",
        "state-hover-border",
        "focus-within:border-[var(--accent-core)]",
        "transition-colors-fast",
      )}
    >
      {/* Field indicator */}
      <div
        className="w-8 h-1 rounded-full mb-4"
        style={{ backgroundColor: fieldColor }}
        aria-hidden="true"
      />

      {/* Title — NDA projects show generic label */}
      <h3 className="type-display-md text-[var(--text-primary)]">
        Confidential Project
      </h3>

      {/* Role — always visible */}
      {project.role && (
        <p className="type-meta text-[var(--text-secondary)] mt-1">
          {project.role}
        </p>
      )}

      {/* General capability (replaces summary for NDA) */}
      {project.generalCapability && (
        <p className="type-prose text-[var(--text-secondary)] mt-3">
          {project.generalCapability}
        </p>
      )}

      {/* Technology category */}
      {project.technologyCategory && (
        <div className="mt-4">
          <span className="type-meta-sm px-2 py-1 rounded-[var(--radius-sm)] border border-[var(--border-hairline)] text-[var(--text-secondary)]">
            {project.technologyCategory}
          </span>
        </div>
      )}

      {/* NDA limitation notice */}
      {project.ndaLimitation && (
        <p className="type-meta-sm text-[var(--text-muted)] mt-4 italic">
          {project.ndaLimitation}
        </p>
      )}

      {/* Case study link */}
      <div className="mt-auto pt-6 border-t border-[var(--border-hairline)]">
        <Link
          href={`/work/${project.slug}`}
          className={cn(
            "inline-flex items-center target-min",
            "type-meta text-[var(--accent-dark)]",
            "state-hover-underline transition-colors-fast",
            "focus-visible:outline-2 focus-visible:outline-[var(--focus-ring)] focus-visible:outline-offset-[var(--focus-ring-offset)]",
          )}
        >
          View case study
        </Link>
      </div>
    </article>
  );
}

function projectFieldColor(field: string): string {
  switch (field) {
    case "clay":
      return "var(--project-clay)";
    case "moss":
      return "var(--project-moss)";
    case "slate":
      return "var(--project-slate)";
    default:
      return "var(--border-rule)";
  }
}
