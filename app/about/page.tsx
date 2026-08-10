import type { Metadata } from "next";
import Image from "next/image";
import { portfolioContent } from "@/data/content/portfolio-content";
import {
  selectPublicPerson,
  selectPublicCredentials,
  selectPublicSkillGroups,
} from "@/lib/governance/selectors";
import { generateRouteMetadata } from "@/lib/metadata/route-metadata";

export const metadata: Metadata = generateRouteMetadata("/about");

export default function AboutPage() {
  const person = selectPublicPerson(portfolioContent);
  const credentials = selectPublicCredentials(portfolioContent);
  const skillGroups = selectPublicSkillGroups(portfolioContent);

  return (
    <div className="surface-paper min-h-screen">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24">
        <h1 className="type-display-lg text-[var(--text-primary)] mb-12">
          About
        </h1>

        {/* Hero: portrait + bio */}
        <section aria-labelledby="bio-heading">
          <h2 id="bio-heading" className="sr-only">
            Biography
          </h2>
          <div className="flex flex-col md:flex-row gap-8 md:gap-12 mb-16">
            {/* Profile Image */}
            <div className="shrink-0">
              <Image
                src="/images/profile.jpg"
                alt="Justin O. Del Rosario, full-stack developer"
                width={320}
                height={320}
                className="rounded-[var(--radius-lg)] object-cover"
                priority
              />
            </div>
            {/* Bio text */}
            <div className="prose-width">
              {person.biography && (
                <p className="type-prose-lg text-[var(--text-primary)] mb-4">
                  {person.biography}
                </p>
              )}
              {person.location && (
                <p className="type-meta text-[var(--text-secondary)]">
                  {person.location}
                </p>
              )}
            </div>
          </div>
        </section>

        {/* Education */}
        <section aria-labelledby="education-heading" className="mb-16">
          <h2 id="education-heading" className="type-display-md mb-6">
            Education
          </h2>
          {credentials.education.map((edu) => (
            <article
              key={edu.id}
              className="mb-6 border-b border-[var(--border-hairline)] pb-6"
            >
              {edu.institution && (
                <h3 className="font-semibold text-lg">{edu.institution}</h3>
              )}
              {(edu.program || edu.period) && (
                <p className="type-meta text-[var(--text-secondary)]">
                  {edu.program}
                  {edu.program && edu.period ? " — " : ""}
                  {edu.period}
                </p>
              )}
              {edu.highlights.length > 0 && (
                <ul className="mt-2 list-disc list-inside text-[var(--text-secondary)]">
                  {edu.highlights.map((h, i) => (
                    <li key={i}>{h}</li>
                  ))}
                </ul>
              )}
            </article>
          ))}
        </section>

        {/* Achievements */}
        <section aria-labelledby="achievements-heading" className="mb-16">
          <h2 id="achievements-heading" className="type-display-md mb-6">
            Achievements
          </h2>
          <ul className="space-y-4">
            {credentials.achievements.map((ach) => (
              <li
                key={ach.id}
                className="border-b border-[var(--border-hairline)] pb-4"
              >
                {ach.title && <p className="font-semibold">{ach.title}</p>}
                {ach.description && (
                  <p className="type-meta text-[var(--text-secondary)]">
                    {ach.description}
                  </p>
                )}
              </li>
            ))}
          </ul>
        </section>

        {/* Certifications */}
        <section aria-labelledby="certifications-heading" className="mb-16">
          <h2 id="certifications-heading" className="type-display-md mb-6">
            Certifications
          </h2>
          <ul className="space-y-4">
            {credentials.certifications.map((cert) => (
              <li
                key={cert.id}
                className="border-b border-[var(--border-hairline)] pb-4"
              >
                {cert.title && <p className="font-semibold">{cert.title}</p>}
                {(cert.provider || cert.duration) && (
                  <p className="type-meta text-[var(--text-secondary)]">
                    {cert.provider}
                    {cert.provider && cert.duration ? " — " : ""}
                    {cert.duration}
                  </p>
                )}
              </li>
            ))}
          </ul>
        </section>

        {/* Skills */}
        <section aria-labelledby="skills-heading">
          <h2 id="skills-heading" className="type-display-md mb-6">
            Skills
          </h2>
          <div className="grid-collection">
            {skillGroups.map((group) => (
              <div key={group.category} className="mb-6">
                {group.label && (
                  <h3 className="font-semibold mb-3">{group.label}</h3>
                )}
                {group.skills.length > 0 && (
                  <ul className="flex flex-wrap gap-2">
                    {group.skills.map((skill) => (
                      <li
                        key={skill}
                        className="type-meta-sm px-2 py-1 rounded-[var(--radius-sm)] border border-[var(--border-hairline)] text-[var(--text-secondary)]"
                      >
                        {skill}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
