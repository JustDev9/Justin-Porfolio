import { render, screen } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import SectionWrapper from "./SectionWrapper";

// Mock GSAP and ScrollTrigger
vi.mock("gsap", () => {
  const scrollTriggerKill = vi.fn();
  const tweenKill = vi.fn();
  return {
    gsap: {
      registerPlugin: vi.fn(),
      set: vi.fn(),
      to: vi.fn(() => ({
        scrollTrigger: { kill: scrollTriggerKill },
        kill: tweenKill,
      })),
    },
  };
});

vi.mock("gsap/ScrollTrigger", () => ({
  ScrollTrigger: {},
}));

describe("SectionWrapper", () => {
  let matchMediaMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    matchMediaMock = vi.fn().mockReturnValue({ matches: false });
    Object.defineProperty(window, "matchMedia", {
      writable: true,
      value: matchMediaMock,
    });
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it("renders children correctly", () => {
    render(
      <SectionWrapper>
        <p>Hello World</p>
      </SectionWrapper>
    );
    expect(screen.getByText("Hello World")).toBeInTheDocument();
  });

  it("renders as a section element by default", () => {
    const { container } = render(
      <SectionWrapper>
        <p>Content</p>
      </SectionWrapper>
    );
    expect(container.querySelector("section")).toBeInTheDocument();
  });

  it("renders as a div when as='div' is provided", () => {
    const { container } = render(
      <SectionWrapper as="div">
        <p>Content</p>
      </SectionWrapper>
    );
    expect(container.querySelector("div div")).toBeInTheDocument();
  });

  it("applies className prop", () => {
    const { container } = render(
      <SectionWrapper className="custom-class">
        <p>Content</p>
      </SectionWrapper>
    );
    expect(container.firstElementChild).toHaveClass("custom-class");
  });

  it("applies id prop", () => {
    render(
      <SectionWrapper id="test-section">
        <p>Content</p>
      </SectionWrapper>
    );
    expect(document.getElementById("test-section")).toBeInTheDocument();
  });

  it("checks prefers-reduced-motion on mount", async () => {
    render(
      <SectionWrapper>
        <p>Content</p>
      </SectionWrapper>
    );
    expect(matchMediaMock).toHaveBeenCalledWith(
      "(prefers-reduced-motion: reduce)"
    );
  });

  it("skips animation when prefers-reduced-motion is enabled", async () => {
    matchMediaMock.mockReturnValue({ matches: true });

    const { gsap } = await import("gsap");

    render(
      <SectionWrapper>
        <p>Content</p>
      </SectionWrapper>
    );

    // When reduced motion is preferred, gsap.set is called (immediate show)
    expect(gsap.set).toHaveBeenCalledWith(expect.anything(), {
      opacity: 1,
      y: 0,
    });
  });

  it("sets up GSAP animation when motion is allowed", async () => {
    matchMediaMock.mockReturnValue({ matches: false });

    const { gsap } = await import("gsap");

    render(
      <SectionWrapper>
        <p>Content</p>
      </SectionWrapper>
    );

    // Initial hidden state should be set
    expect(gsap.set).toHaveBeenCalledWith(expect.anything(), {
      opacity: 0,
      y: 30,
    });

    // Animation should be triggered
    expect(gsap.to).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        opacity: 1,
        y: 0,
        duration: expect.any(Number),
        ease: expect.any(String),
        scrollTrigger: expect.objectContaining({
          start: "top 75%",
          toggleActions: "play none none none",
        }),
      })
    );
  });
});
