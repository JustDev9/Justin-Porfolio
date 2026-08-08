import { describe, it, expect, vi, beforeEach } from "vitest";
import { render } from "@testing-library/react";
import IDCard from "./IDCard";

// Mock GSAP to avoid actual scroll animation setup in tests
vi.mock("gsap", () => ({
  gsap: {
    registerPlugin: vi.fn(),
    to: vi.fn(),
    context: vi.fn(() => ({ revert: vi.fn() })),
  },
}));

vi.mock("gsap/ScrollTrigger", () => ({
  ScrollTrigger: {},
}));

describe("IDCard", () => {
  const defaultProps = {
    name: "Justin Del Rosario",
    title: "Full Stack Developer",
    imageAlt: "Profile photo of Justin",
  };

  beforeEach(() => {
    // Default: reduced motion off
    Object.defineProperty(window, "matchMedia", {
      writable: true,
      value: vi.fn().mockImplementation((query: string) => ({
        matches: false,
        media: query,
        onchange: null,
        addListener: vi.fn(),
        removeListener: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
      })),
    });
  });

  it("renders the card with conference badge styling", () => {
    const { container } = render(<IDCard {...defaultProps} />);
    const card = container.firstElementChild as HTMLElement;
    expect(card).not.toBeNull();
    expect(card.classList.contains("bg-surface")).toBe(true);
    expect(card.classList.contains("rounded-2xl")).toBe(true);
    // tailwind-merge resolves shadow-xl + shadow-2xl to shadow-2xl
    expect(card.classList.contains("shadow-2xl")).toBe(true);
    expect(card.classList.contains("border")).toBe(true);
    expect(card.classList.contains("border-border")).toBe(true);
  });

  it("has origin-top for pendulum swing", () => {
    const { container } = render(<IDCard {...defaultProps} />);
    const card = container.firstElementChild as HTMLElement;
    expect(card.classList.contains("origin-top")).toBe(true);
  });

  it("applies animate-swing class when motion is not reduced", () => {
    const { container } = render(<IDCard {...defaultProps} />);
    const card = container.firstElementChild as HTMLElement;
    expect(card.classList.contains("animate-swing")).toBe(true);
  });

  it("does not apply animate-swing when prefers-reduced-motion is set", () => {
    Object.defineProperty(window, "matchMedia", {
      writable: true,
      value: vi.fn().mockImplementation((query: string) => ({
        matches: query === "(prefers-reduced-motion: reduce)",
        media: query,
        onchange: null,
        addListener: vi.fn(),
        removeListener: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
      })),
    });

    const { container } = render(<IDCard {...defaultProps} />);
    const card = container.firstElementChild as HTMLElement;
    expect(card.classList.contains("animate-swing")).toBe(false);
  });

  it("renders the top notch for lanyard attachment", () => {
    const { container } = render(<IDCard {...defaultProps} />);
    // The notch is a rounded-b-full div
    const notch = container.querySelector(".rounded-b-full");
    expect(notch).not.toBeNull();
  });

  it("renders the lanyard hole/slot", () => {
    const { container } = render(<IDCard {...defaultProps} />);
    // The hole is a small rounded-full div with bg-background
    const hole = container.querySelector(".bg-background.rounded-full");
    expect(hole).not.toBeNull();
  });

  it("renders IDCardContent with passed props", () => {
    const { getByText } = render(<IDCard {...defaultProps} />);
    expect(getByText("Justin Del Rosario")).toBeInTheDocument();
    expect(getByText("Full Stack Developer")).toBeInTheDocument();
  });

  it("constrains max width to 320px", () => {
    const { container } = render(<IDCard {...defaultProps} />);
    const card = container.firstElementChild as HTMLElement;
    expect(card.classList.contains("max-w-[320px]")).toBe(true);
  });

  it("includes motion-reduce:animate-none for accessibility", () => {
    const { container } = render(<IDCard {...defaultProps} />);
    const card = container.firstElementChild as HTMLElement;
    expect(card.classList.contains("motion-reduce:animate-none")).toBe(true);
  });
});
