import type { Metadata } from "next";
import { portfolioContent } from "@/data/content/portfolio-content";
import { selectPublicContacts } from "@/lib/governance/selectors";
import { ExternalLink } from "@/components/shared";
import { generateRouteMetadata } from "@/lib/metadata/route-metadata";

export const metadata: Metadata = generateRouteMetadata("/contact");

export default function ContactPage() {
  const contacts = selectPublicContacts(portfolioContent);

  return (
    <div className="surface-paper min-h-screen">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24">
        <h1 className="type-display-lg text-[var(--text-primary)] mb-4">Contact</h1>
        <p className="type-prose text-[var(--text-secondary)] mb-12 prose-width">
          Interested in working together or have a question? Reach out through any of the channels below.
        </p>

        {/* Contact channels */}
        <div className="space-y-8">
          {contacts.map((channel) => (
            <div key={channel.kind} className="flex items-center gap-4">
              <span className="type-meta text-[var(--text-muted)] w-20">{channel.label}</span>
              {channel.kind === "email" ? (
                // Email uses native mailto: — no new context
                channel.link.availability === "available" && channel.link.href ? (
                  <a
                    href={channel.link.href}
                    className="type-prose text-[var(--accent-dark)] state-hover-underline transition-colors-fast target-min inline-flex items-center"
                  >
                    {channel.value}
                  </a>
                ) : (
                  <span className="type-prose text-[var(--text-muted)]">Unavailable</span>
                )
              ) : (
                // GitHub and LinkedIn open new contexts
                <ExternalLink
                  link={channel.link}
                  label={channel.value ?? channel.label}
                  className="type-prose text-[var(--accent-dark)]"
                />
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
