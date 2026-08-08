import { render, screen } from "@testing-library/react";
import { describe, it, expect, vi } from "vitest";
import ProjectCard from "./ProjectCard";

// Mock framer-motion to render children immediately
vi.mock("framer-motion", () => ({
  motion: {
    div: ({ children, className, ...props }: any) => (
      <div className={className} data-testid="motion-div">
        {children}
      </div>
    ),
  },
}));

// Mock react-tilt
vi.mock("react-tilt", () => ({
  Tilt: ({ children, className, options }: any) => (
    <div className={className} data-testid="tilt-wrapper" data-options={JSON.stringify(options)}>
      {children}
    </div>
  ),
}));

// Mock lucide-react icons
vi.mock("lucide-react", () => ({
  ExternalLink: ({ className }: any) => <svg data-testid="icon-external-link" className={className} />,
  Globe: ({ className }: any) => <svg data-testid="icon-globe" className={className} />,
  Github: ({ className }: any) => <svg data-testid="icon-github" className={className} />,
}));

// Default: desktop (useMediaQuery returns true for min-width: 768px)
let mockMediaQuery = true;
vi.mock("@/hooks/useMediaQuery", () => ({
  useMediaQuery: () => mockMediaQuery,
}));

const defaultProps = {
  title: "Test Project",
  description: "A short project description for testing purposes.",
  technologies: ["React", "TypeScript", "Next.js"],
  sourceUrl: "https://github.com/user/project",
  index: 0,
};

describe("ProjectCard", () => {
  beforeEach(() => {
    mockMediaQuery = true; // default to desktop
  });

  it("renders project title", () => {
    render(<ProjectCard {...defaultProps} />);
    expect(screen.getByText("Test Project")).toBeInTheDocument();
  });

  it("renders project description", () => {
    render(<ProjectCard {...defaultProps} />);
    expect(
      screen.getByText("A short project description for testing purposes.")
    ).toBeInTheDocument();
  });

  it("truncates description longer than 150 characters", () => {
    const longDescription = "A".repeat(160);
    render(<ProjectCard {...defaultProps} description={longDescription} />);
    const displayed = screen.getByText(/^A+\.\.\.$/);
    expect(displayed.textContent!.length).toBeLessThanOrEqual(150);
  });

  it("renders technology labels", () => {
    render(<ProjectCard {...defaultProps} />);
    expect(screen.getByText("React")).toBeInTheDocument();
    expect(screen.getByText("TypeScript")).toBeInTheDocument();
    expect(screen.getByText("Next.js")).toBeInTheDocument();
  });

  it("renders source code link with correct attributes", () => {
    render(<ProjectCard {...defaultProps} />);
    const sourceLink = screen.getByLabelText("View source code for Test Project");
    expect(sourceLink).toHaveAttribute("href", "https://github.com/user/project");
    expect(sourceLink).toHaveAttribute("target", "_blank");
    expect(sourceLink).toHaveAttribute("rel", "noopener noreferrer");
  });

  it("renders demo link when demoUrl is provided", () => {
    render(
      <ProjectCard {...defaultProps} demoUrl="https://demo.example.com" />
    );
    const demoLink = screen.getByLabelText("View live demo for Test Project");
    expect(demoLink).toHaveAttribute("href", "https://demo.example.com");
    expect(demoLink).toHaveAttribute("target", "_blank");
    expect(demoLink).toHaveAttribute("rel", "noopener noreferrer");
  });

  it("does not render demo link when demoUrl is not provided", () => {
    render(<ProjectCard {...defaultProps} />);
    expect(
      screen.queryByLabelText("View live demo for Test Project")
    ).not.toBeInTheDocument();
  });

  it("wraps content with Tilt on desktop", () => {
    mockMediaQuery = true;
    render(<ProjectCard {...defaultProps} />);
    expect(screen.getByTestId("tilt-wrapper")).toBeInTheDocument();
  });

  it("does not wrap with Tilt on mobile", () => {
    mockMediaQuery = false;
    render(<ProjectCard {...defaultProps} />);
    expect(screen.queryByTestId("tilt-wrapper")).not.toBeInTheDocument();
  });

  it("applies hover and focus-within classes for visual effects", () => {
    render(<ProjectCard {...defaultProps} />);
    const card = screen.getByTestId("motion-div");
    expect(card.className).toContain("hover:shadow-lg");
    expect(card.className).toContain("hover:border-accent");
    expect(card.className).toContain("hover:scale-[1.02]");
    expect(card.className).toContain("focus-within:shadow-lg");
    expect(card.className).toContain("focus-within:border-accent");
    expect(card.className).toContain("focus-within:scale-[1.02]");
  });

  it("source link always present on every card", () => {
    render(<ProjectCard {...defaultProps} />);
    const sourceLink = screen.getByText("Source");
    expect(sourceLink.closest("a")).toHaveAttribute("href", defaultProps.sourceUrl);
  });
});
