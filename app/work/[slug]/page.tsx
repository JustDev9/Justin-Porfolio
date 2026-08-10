import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { portfolioContent } from "@/data/content/portfolio-content";
import {
  selectPublishedProjects,
  selectPublishedProjectBySlug,
  type PublicStandardProject,
  type PublicNdaProject,
} from "@/lib/governance/selectors";
import { TechnologyList, ExternalLink } from "@/components/shared";
import { generateCaseStudyMetadata } from "@/lib/metadata/route-metadata";
import { JsonLd } from "@/components/metadata/JsonLd";
import { generateCreativeWorkJsonLd } from "@/lib/metadata/jsonld";

// ---------------------------------------------------------------------------
// Static params — only published projects get pages
// ---------------------------------------------------------------------------

export function generateStaticParams() {
  const projects = selectPublishedProjects(portfolioContent);
  return projects.map((p) => ({ slug: p.slug }));
}

// No dynamic params — unknown slugs get 404
export const dynamicParams = false;

// ---------------------------------------------------------------------------
// Route metadata from the project data
// ---------------------------------------------------------------------------

export function generateMetadata({
  params,
}: {
  params: { slug: string };
}): Metadata {
  const meta = generateCaseStudyMetadata(params.slug);
  if (!meta) return { title: "Not Found" };
  return meta;
}

// ---------------------------------------------------------------------------
// Page component
// ---------------------------------------------------------------------------

export default function CaseStudyPage({
  params,
}: {
  params: { slug: string };
}) {
  const project = selectPublishedProjectBySlug(portfolioContent, params.slug);
  if (!project) notFound();

  if (project.kind === "nda") return <NdaCaseStudy project={project} />;
  return <StandardCaseStudy project={project} />;
}

// ---------------------------------------------------------------------------
// Standard case study
// ---------------------------------------------------------------------------

function StandardCaseStudy({ project }: { project: PublicStandardProject }) {
  return (
    <div className="surface-paper min-h-screen">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24">
        {/* h1: project title with fallback */}
        <h1 className="type-display-lg text-[var(--text-primary)] mb-4">
          {project.title ?? "Project case study"}
        </h1>

        {/* Role */}
        {project.role && (
          <p className="type-meta text-[var(--text-secondary)] mb-8">
            {project.role}
          </p>
        )}

        {/* Media fallback placeholder */}
        <div
          className="w-full aspect-video rounded-[var(--radius-lg)] border border-[var(--border-hairline)] surface-paper flex items-center justify-center mb-12"
          aria-hidden="true"
        >
          <span className="type-meta text-[var(--text-muted)]">
            Project media
          </span>
        </div>

        {/* Overview */}
        {project.overview && (
          <section className="mb-10">
            <h2 className="type-display-sm text-[var(--text-primary)] mb-3">
              Overview
            </h2>
            <p className="type-prose text-[var(--text-secondary)]">
              {project.overview}
            </p>
          </section>
        )}

        {/* Context */}
        {project.context && (
          <section className="mb-10">
            <h2 className="type-display-sm text-[var(--text-primary)] mb-3">
              Context
            </h2>
            <p className="type-prose text-[var(--text-secondary)]">
              {project.context}
            </p>
          </section>
        )}

        {/* Approach */}
        {project.approach && (
          <section className="mb-10">
            <h2 className="type-display-sm text-[var(--text-primary)] mb-3">
              Approach
            </h2>
            <p className="type-prose text-[var(--text-secondary)]">
              {project.approach}
            </p>
          </section>
        )}

        {/* Outcome / Status */}
        {project.outcomeOrStatus && (
          <section className="mb-10">
            <h2 className="type-display-sm text-[var(--text-primary)] mb-3">
              Outcome
            </h2>
            <p className="type-prose text-[var(--text-secondary)]">
              {project.outcomeOrStatus}
            </p>
          </section>
        )}

        {/* Technologies */}
        {project.technologies.length > 0 && (
          <section className="mb-10">
            <h2 className="type-display-sm text-[var(--text-primary)] mb-3">
              Technologies
            </h2>
            <TechnologyList technologies={project.technologies} />
          </section>
        )}

        {/* External links */}
        <section className="mb-10">
          <h2 className="type-display-sm text-[var(--text-primary)] mb-3">
            Links
          </h2>
          <div className="flex flex-wrap items-center gap-6">
            <ExternalLink
              link={project.source}
              label="Source"
              className="type-meta text-[var(--accent-dark)]"
            />
            <ExternalLink
              link={project.live}
              label="Live"
              className="type-meta text-[var(--accent-dark)]"
            />
          </div>
        </section>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// NDA case study
// ---------------------------------------------------------------------------

function NdaCaseStudy({ project }: { project: PublicNdaProject }) {
  return (
    <div className="surface-paper min-h-screen">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24">
        {/* h1: generic title for NDA projects */}
        <h1 className="type-display-lg text-[var(--text-primary)] mb-4">
          Confidential Project
        </h1>

        {/* Role */}
        {project.role && (
          <p className="type-meta text-[var(--text-secondary)] mb-8">
            {project.role}
          </p>
        )}

        {/* Technology category */}
        {project.technologyCategory && (
          <section className="mb-10">
            <h2 className="type-display-sm text-[var(--text-primary)] mb-3">
              Technology Category
            </h2>
            <span className="type-meta-sm px-2 py-1 rounded-[var(--radius-sm)] border border-[var(--border-hairline)] text-[var(--text-secondary)]">
              {project.technologyCategory}
            </span>
          </section>
        )}

        {/* NDA limitation */}
        {project.ndaLimitation && (
          <section className="mb-10">
            <p className="type-prose text-[var(--text-secondary)] italic">
              {project.ndaLimitation}
            </p>
          </section>
        )}

        {/* Neutral unavailable disclosure */}
        <section className="mb-10">
          <p className="type-prose text-[var(--text-muted)]">
            Details are unavailable due to a non-disclosure agreement.
          </p>
        </section>
      </div>
    </div>
  );
}
