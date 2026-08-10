import { portfolioContent } from "@/data/content/portfolio-content";
import {
  selectPublishedProjects,
  selectPublicPerson,
  selectPublicSkillGroups,
  selectPublicCredentials,
  selectPublicContacts,
} from "@/lib/governance/selectors";
import { ProjectCard, ExternalLink } from "@/components/shared";
import { JsonLd } from "@/components/metadata/JsonLd";
import { generatePersonJsonLd } from "@/lib/metadata/jsonld";
import Image from "next/image";
import Link from "next/link";

/**
 * Home page — six ordered editorial chapters.
 *
 * Server Component: all content is rendered on the server, visible without
 * JavaScript, hover, pointer movement, or animation completion.
 *
 * Validates: 1.5, 2.1–2.10, 8.1, 10.2, 10.3
 */
export default function HomePage() {
  const person = selectPublicPerson(portfolioContent);
  const projects = selectPublishedProjects(portfolioContent);
  const skillGroups = selectPublicSkillGroups(portfolioContent);
  const credentials = selectPublicCredentials(portfolioContent);
  const contacts = selectPublicContacts(portfolioContent);

  return (
    <>
      {/* Person JSON-LD structured data */}
      <JsonLd data={generatePersonJsonLd()} />

      {/* 1. Opening Statement */}
      <section
        id="opening-statement"
        aria-labelledby="opening-heading"
        className="surface-ink py-[var(--space-24)]"
      >
        <div className="grid-editorial">
          <div className="col-span-full flex flex-col items-center text-center gap-[var(--space-6)]">
            <Image
              src="/images/profile-640.jpg"
              alt="Portrait of Justin O. Del Rosario"
              width={160}
              height={160}
              priority
              className="rounded-full"
            />

            <h1 id="opening-heading" className="type-display-xl">
              {person.name ?? "Justin O. Del Rosario"}
            </h1>

            {person.positioning && (
              <p className="type-prose-lg opacity-90 max-w-[60ch]">
                {person.positioning}
              </p>
            )}

            <div className="flex flex-wrap justify-center gap-[var(--space-4)] mt-[var(--space-4)]">
              <Link
                href="/work"
                className="inline-flex items-center target-min px-[var(--space-6)] py-[var(--space-3)] rounded-[var(--radius-md)] bg-[var(--accent-core)] text-[var(--field-paper)] type-meta state-hover-lift focus-visible:outline-2 focus-visible:outline-[var(--focus-ring)] focus-visible:outline-offset-[var(--focus-ring-offset)]"
              >
                View Work
              </Link>
              <Link
                href="/contact"
                className="inline-flex items-center target-min px-[var(--space-6)] py-[var(--space-3)] rounded-[var(--radius-md)] border border-current type-meta state-hover-lift focus-visible:outline-2 focus-visible:outline-[var(--focus-ring)] focus-visible:outline-offset-[var(--focus-ring-offset)]"
              >
                Get in Touch
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Selected Work */}
      <section
        id="selected-work"
        aria-labelledby="selected-work-heading"
        className="surface-paper py-[var(--space-24)]"
      >
        <div className="grid-editorial">
          <div className="col-span-full">
            <h2 id="selected-work-heading" className="type-display-lg mb-[var(--space-12)]">
              Selected Work
            </h2>
            <div className="grid-collection">
              {projects.map((project) => (
                <ProjectCard key={project.id} project={project} />
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 3. Capabilities */}
      <section
        id="capabilities"
        aria-labelledby="capabilities-heading"
        className="surface-ink py-[var(--space-24)]"
      >
        <div className="grid-editorial">
          <div className="col-span-full">
            <h2 id="capabilities-heading" className="type-display-lg mb-[var(--space-12)]">
              Capabilities
            </h2>
            <div className="grid-collection">
              {skillGroups.map((group) => (
                <div key={group.category} className="flex flex-col gap-[var(--space-4)]">
                  {group.label && (
                    <h3 className="type-meta uppercase tracking-wider opacity-70">
                      {group.label}
                    </h3>
                  )}
                  <ul className="flex flex-wrap gap-[var(--space-2)]" role="list">
                    {group.skills.map((skill) => (
                      <li
                        key={skill}
                        className="type-meta-sm px-[var(--space-3)] py-[var(--space-1)] rounded-[var(--radius-sm)] border border-current opacity-80"
                      >
                        {skill}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 4. Evidence */}
      <section
        id="evidence"
        aria-labelledby="evidence-heading"
        className="surface-paper py-[var(--space-24)]"
      >
        <div className="grid-editorial">
          <div className="col-span-full">
            <h2 id="evidence-heading" className="type-display-lg mb-[var(--space-12)]">
              Evidence
            </h2>

            {/* Education */}
            {credentials.education.length > 0 && (
              <div className="mb-[var(--space-16)]">
                <h3 className="type-display-md mb-[var(--space-6)]">Education</h3>
                <div className="flex flex-col gap-[var(--space-8)]">
                  {credentials.education.map((edu) => (
                    <article key={edu.id} className="border-l-2 border-[var(--accent-core)] pl-[var(--space-6)]">
                      {edu.institution && (
                        <p className="type-meta uppercase tracking-wider text-[var(--text-secondary)]">
                          {edu.institution}
                        </p>
                      )}
                      {edu.program && (
                        <p className="type-prose-lg mt-[var(--space-1)]">{edu.program}</p>
                      )}
                      {edu.period && (
                        <p className="type-meta-sm text-[var(--text-muted)] mt-[var(--space-1)]">
                          {edu.period}
                        </p>
                      )}
                      {edu.highlights.length > 0 && (
                        <ul className="mt-[var(--space-3)] flex flex-col gap-[var(--space-1)]" role="list">
                          {edu.highlights.map((highlight, i) => (
                            <li key={i} className="type-prose text-[var(--text-secondary)]">
                              {highlight}
                            </li>
                          ))}
                        </ul>
                      )}
                    </article>
                  ))}
                </div>
              </div>
            )}

            {/* Achievements */}
            {credentials.achievements.length > 0 && (
              <div className="mb-[var(--space-16)]">
                <h3 className="type-display-md mb-[var(--space-6)]">Achievements</h3>
                <div className="grid-collection">
                  {credentials.achievements.map((ach) => (
                    <article key={ach.id} className="p-[var(--space-6)] rounded-[var(--radius-lg)] border border-[var(--border-hairline)]">
                      {ach.title && (
                        <p className="type-prose-lg font-semibold">{ach.title}</p>
                      )}
                      {ach.description && (
                        <p className="type-prose text-[var(--text-secondary)] mt-[var(--space-2)]">
                          {ach.description}
                        </p>
                      )}
                      {ach.category && (
                        <p className="type-meta-sm text-[var(--text-muted)] mt-[var(--space-3)]">
                          {ach.category}
                        </p>
                      )}
                    </article>
                  ))}
                </div>
              </div>
            )}

            {/* Certifications */}
            {credentials.certifications.length > 0 && (
              <div>
                <h3 className="type-display-md mb-[var(--space-6)]">Certifications</h3>
                <div className="grid-collection">
                  {credentials.certifications.map((cert) => (
                    <article key={cert.id} className="p-[var(--space-6)] rounded-[var(--radius-lg)] border border-[var(--border-hairline)]">
                      {cert.title && (
                        <p className="type-prose-lg font-semibold">{cert.title}</p>
                      )}
                      {cert.provider && (
                        <p className="type-meta text-[var(--text-secondary)] mt-[var(--space-1)]">
                          {cert.provider}
                        </p>
                      )}
                      {cert.duration && (
                        <p className="type-meta-sm text-[var(--text-muted)] mt-[var(--space-2)]">
                          {cert.duration}
                        </p>
                      )}
                    </article>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 5. About Preview */}
      <section
        id="about-preview"
        aria-labelledby="about-preview-heading"
        className="surface-ink py-[var(--space-24)]"
      >
        <div className="grid-editorial">
          <div className="col-span-full max-w-[65ch]">
            <h2 id="about-preview-heading" className="type-display-lg mb-[var(--space-6)]">
              About
            </h2>
            {person.biography && (
              <p className="type-prose-lg opacity-90 mb-[var(--space-6)]">
                {truncateBiography(person.biography)}
              </p>
            )}
            <Link
              href="/about"
              className="inline-flex items-center target-min type-meta state-hover-underline transition-colors-fast focus-visible:outline-2 focus-visible:outline-[var(--focus-ring)] focus-visible:outline-offset-[var(--focus-ring-offset)]"
            >
              Read more
            </Link>
          </div>
        </div>
      </section>

      {/* 6. Contact Finale */}
      <section
        id="contact-finale"
        aria-labelledby="contact-finale-heading"
        className="surface-accent py-[var(--space-24)]"
      >
        <div className="grid-editorial">
          <div className="col-span-full flex flex-col items-center text-center gap-[var(--space-6)]">
            <h2 id="contact-finale-heading" className="type-display-lg">
              Get in Touch
            </h2>
            <div className="flex flex-wrap justify-center gap-[var(--space-6)]">
              {contacts.map((channel) => (
                <ExternalLink
                  key={channel.kind}
                  link={channel.link}
                  label={channel.label}
                  className="type-meta text-[var(--field-paper)] opacity-90"
                />
              ))}
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

/**
 * Extracts the first ~2 sentences from the biography for the preview.
 * Splits on sentence-ending punctuation followed by a space and uppercase letter.
 */
function truncateBiography(bio: string): string {
  const sentences = bio.match(/[^.!?]+[.!?]+/g);
  if (!sentences || sentences.length <= 2) return bio;
  return sentences.slice(0, 2).join("").trim();
}
