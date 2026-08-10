/**
 * Task 4.5 — Shell component tests
 *
 * Concrete component tests for Header, Footer, ExternalLink, and ProjectCard.
 * Covers: route links, ARIA labels, unavailable states, opener isolation,
 * NDA variant rendering.
 *
 * Requirements traced: 1.6, 1.7, 1.8, 1.11, 3.5, 3.6, 3.7, 3.10, 3.11,
 * 4.7, 4.8, 4.9, 6.11, 6.14, 8.3, 10.4, 10.5, 13.8
 */
import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen } from "@testing-library/react";
import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import ExternalLink from "@/components/shared/ExternalLink";
import ProjectCard from "@/components/shared/ProjectCard";
import type { PublicLink, PublicStandardProject, PublicNdaProject } from "@/lib/governance/selectors";

// ---------------------------------------------------------------------------
// Mocks — Next.js modules
// ---------------------------------------------------------------------------

vi.mock("next/link", () => ({
  __esModule: true,
  default: ({ href, children, ...props }: { href: string; children: React.ReactNode; [k: string]: unknown }) => (
    <a href={href} {...props}>{children}</a>
  ),
}));

vi.mock("next/navigation", () => ({
  usePathname: () => "/",
}));

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function availableLink(href: string): PublicLink {
  return { availability: "available", href: href as `https://${string}` };
}

function unavailableLink(): PublicLink {
  return { availability: "unavailable" };
}

function makeStandardProject(overrides: Partial<PublicStandardProject> = {}): PublicStandardProject {
  return {
    id: "proj-1",
    slug: "test-project",
    kind: "standard",
    nda: false,
    projectField: "clay",
    mediaAssetIds: [],
    title: "Portfolio Website",
    role: "Full-stack Developer",
    summary: "A modern portfolio with governance features.",
    technologies: ["TypeScript", "Next.js"],
    source: availableLink("https://github.com/user/repo"),
    live: availableLink("https://example.com"),
    ...overrides,
  };
}

function makeNdaProject(overrides: Partial<PublicNdaProject> = {}): PublicNdaProject {
  return {
    id: "proj-nda",
    slug: "confidential-client",
    kind: "nda",
    nda: true,
    projectField: "moss",
    mediaAssetIds: [],
    role: "Backend Engineer",
    generalCapability: "Distributed systems design",
    technologyCategory: "Cloud Infrastructure",
    ndaLimitation: "Details restricted under NDA",
    ...overrides,
  };
}

// ---------------------------------------------------------------------------
// Footer Tests
// ---------------------------------------------------------------------------

describe("Shell Components", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe("Footer", () => {
    it("renders all 4 route links with correct hrefs", () => {
      render(<Footer />);

      const homeLink = screen.getByRole("link", { name: "Home" });
      const workLink = screen.getByRole("link", { name: "Work" });
      const aboutLink = screen.getByRole("link", { name: "About" });
      const contactLink = screen.getByRole("link", { name: "Contact" });

      expect(homeLink).toHaveAttribute("href", "/");
      expect(workLink).toHaveAttribute("href", "/work");
      expect(aboutLink).toHaveAttribute("href", "/about");
      expect(contactLink).toHaveAttribute("href", "/contact");
    });

    it('has aria-label="Footer" navigation', () => {
      render(<Footer />);

      const nav = screen.getByRole("navigation", { name: "Footer" });
      expect(nav).toBeInTheDocument();
    });
  });

  // ---------------------------------------------------------------------------
  // Header Tests
  // ---------------------------------------------------------------------------

  describe("Header", () => {
    it('renders site name link to "/"', () => {
      render(<Header />);

      const siteName = screen.getByRole("link", { name: /Justin Del Rosario/i });
      expect(siteName).toHaveAttribute("href", "/");
    });

    it('has aria-label="Primary" navigation', () => {
      render(<Header />);

      const nav = screen.getByRole("navigation", { name: "Primary" });
      expect(nav).toBeInTheDocument();
    });
  });

  // ---------------------------------------------------------------------------
  // ExternalLink Tests
  // ---------------------------------------------------------------------------

  describe("ExternalLink", () => {
    it('renders "Unavailable" for absent URLs', () => {
      render(<ExternalLink link={unavailableLink()} label="Source" />);

      expect(screen.getByText("Unavailable")).toBeInTheDocument();
      expect(screen.queryByRole("link")).not.toBeInTheDocument();
    });

    it('adds "(opens in a new tab)" for present URLs', () => {
      render(
        <ExternalLink
          link={availableLink("https://github.com/user/repo")}
          label="Source"
        />,
      );

      expect(screen.getByText("(opens in a new tab)")).toBeInTheDocument();
    });

    it('uses target="_blank" rel="noopener noreferrer" for available links', () => {
      render(
        <ExternalLink
          link={availableLink("https://github.com/user/repo")}
          label="Source"
        />,
      );

      const link = screen.getByRole("link");
      expect(link).toHaveAttribute("target", "_blank");
      expect(link).toHaveAttribute("rel", "noopener noreferrer");
    });

    it("sets aria-label with unavailable note for missing links", () => {
      render(<ExternalLink link={unavailableLink()} label="Live Site" />);

      const span = screen.getByLabelText("Live Site — unavailable");
      expect(span).toBeInTheDocument();
    });
  });

  // ---------------------------------------------------------------------------
  // ProjectCard Tests
  // ---------------------------------------------------------------------------

  describe("ProjectCard", () => {
    it("renders title/role/summary without hover", () => {
      const project = makeStandardProject();
      render(<ProjectCard project={project} />);

      expect(screen.getByText("Portfolio Website")).toBeInTheDocument();
      expect(screen.getByText("Full-stack Developer")).toBeInTheDocument();
      expect(screen.getByText("A modern portfolio with governance features.")).toBeInTheDocument();
    });

    it("renders fallback text for title-less standard project", () => {
      const project = makeStandardProject({ title: undefined });
      render(<ProjectCard project={project} />);

      expect(screen.getByText("Untitled Project")).toBeInTheDocument();
    });

    it("NDA variant shows only allowed fields", () => {
      const project = makeNdaProject();
      render(<ProjectCard project={project} />);

      // Allowed fields visible
      expect(screen.getByText("Confidential Project")).toBeInTheDocument();
      expect(screen.getByText("Backend Engineer")).toBeInTheDocument();
      expect(screen.getByText("Distributed systems design")).toBeInTheDocument();
      expect(screen.getByText("Cloud Infrastructure")).toBeInTheDocument();
      expect(screen.getByText("Details restricted under NDA")).toBeInTheDocument();

      // Should NOT show source/live external links (NDA card has no such links)
      expect(screen.queryByText("Source")).not.toBeInTheDocument();
      expect(screen.queryByText("Live")).not.toBeInTheDocument();
    });

    it("NDA variant uses generic title rather than project title", () => {
      const project = makeNdaProject();
      render(<ProjectCard project={project} />);

      // NDA cards always show "Confidential Project" regardless of any title field
      expect(screen.getByText("Confidential Project")).toBeInTheDocument();
    });

    it("standard project shows case study link pointing to slug", () => {
      const project = makeStandardProject({ slug: "my-portfolio" });
      render(<ProjectCard project={project} />);

      const caseStudyLink = screen.getByRole("link", { name: "View case study" });
      expect(caseStudyLink).toHaveAttribute("href", "/work/my-portfolio");
    });
  });
});
