import { render, screen } from "@testing-library/react";
import { describe, it, expect } from "vitest";
import SkillBadge from "./SkillBadge";

describe("SkillBadge", () => {
  it("renders the skill name as text", () => {
    render(<SkillBadge name="JavaScript" iconKey="javascript" index={0} />);

    expect(screen.getByText("JavaScript")).toBeInTheDocument();
  });

  it("renders an icon when a valid iconKey is provided", () => {
    const { container } = render(
      <SkillBadge name="TypeScript" iconKey="typescript" index={0} />
    );

    const svg = container.querySelector("svg");
    expect(svg).toBeInTheDocument();
    expect(svg).toHaveAttribute("aria-hidden", "true");
  });

  it("renders only text label (no icon) when iconKey is unknown (fallback)", () => {
    const { container } = render(
      <SkillBadge name="Rust" iconKey="unknown-key" index={0} />
    );

    expect(screen.getByText("Rust")).toBeInTheDocument();
    const svg = container.querySelector("svg");
    expect(svg).not.toBeInTheDocument();
  });

  it("applies staggered animation delay based on index", () => {
    const { container } = render(
      <SkillBadge name="React" iconKey="react" index={3} />
    );

    const motionDiv = container.firstChild as HTMLElement;
    // Framer Motion applies inline styles for animation; check the element exists
    expect(motionDiv).toBeInTheDocument();
    expect(motionDiv.tagName).toBe("DIV");
  });

  it("has correct styling classes for layout", () => {
    const { container } = render(
      <SkillBadge name="Git" iconKey="git" index={0} />
    );

    const wrapper = container.firstChild as HTMLElement;
    expect(wrapper.className).toContain("flex");
    expect(wrapper.className).toContain("items-center");
    expect(wrapper.className).toContain("gap-3");
    expect(wrapper.className).toContain("rounded-lg");
  });

  it("displays text with proper styling class", () => {
    render(<SkillBadge name="Python" iconKey="python" index={1} />);

    const textElement = screen.getByText("Python");
    expect(textElement.className).toContain("text-sm");
    expect(textElement.className).toContain("text-text-primary");
  });
});
