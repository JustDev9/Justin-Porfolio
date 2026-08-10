import Link from "next/link";

export default function CaseStudyNotFound() {
  return (
    <div className="surface-paper min-h-screen flex flex-col items-center justify-center px-4">
      <h1 className="type-display-md text-[var(--text-primary)] mb-4">
        Project not found
      </h1>
      <p className="type-prose text-[var(--text-secondary)] mb-8">
        The project you&apos;re looking for doesn&apos;t exist or is no longer
        available.
      </p>
      <Link
        href="/work"
        className="inline-flex items-center target-min px-6 py-3 rounded-[var(--radius-md)] bg-[var(--accent-core)] text-[var(--field-paper)] type-meta state-hover-lift"
      >
        View all projects
      </Link>
    </div>
  );
}
