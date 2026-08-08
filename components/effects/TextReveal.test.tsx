import { render, screen } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import TextReveal from "./TextReveal";

// Mock GSAP and ScrollTrigger
vi.mock("gsap", () => {
  const kill = vi.fn();
  return {
    gsap: {
      registerPlugin: vi.fn(),
      set: vi.fn(),
      to: vi.fn(() => ({ kill })),
    },
  };
});

vi.mock("gsap/ScrollTrigger", () => ({
  ScrollTrigger: {},
}));

describe("TextReveal", () => {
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

  it("renders the correct semantic tag", () => {
    const { container } = render(
      <TextReveal text="Hello World" tag="h1" mode="word" />
    );
    const heading = container.querySelector("h1");
    expect(heading).toBeInTheDocument();
  });

  it("renders h2 tag when specified", () => {
    const { container } = render(
      <TextReveal text="Title" tag="h2" mode="word" />
    );
    expect(container.querySelector("h2")).toBeInTheDocument();
  });

  it("renders h3 tag when specified", () => {
    const { container } = render(
      <TextReveal text="Subtitle" tag="h3" mode="word" />
    );
    expect(container.querySelector("h3")).toBeInTheDocument();
  });

  it("renders p tag when specified", () => {
    const { container } = render(
      <TextReveal text="Paragraph" tag="p" mode="word" />
    );
    expect(container.querySelector("p")).toBeInTheDocument();
  });

  it("renders span tag when specified", () => {
    const { container } = render(
      <TextReveal text="Inline" tag="span" mode="word" />
    );
    expect(container.querySelector("span span")).toBeInTheDocument();
  });

  it("splits text into words in word mode", () => {
    const { container } = render(
      <TextReveal text="Hello Beautiful World" tag="h1" mode="word" />
    );
    const spans = container.querySelectorAll("h1 > span");
    expect(spans).toHaveLength(3);
  });

  it("splits text into letters in letter mode", () => {
    const { container } = render(
      <TextReveal text="Hi" tag="h1" mode="letter" />
    );
    const spans = container.querySelectorAll("h1 > span");
    expect(spans).toHaveLength(2);
  });

  it("splits text into lines in line mode", () => {
    const { container } = render(
      <TextReveal text={"Line one\nLine two\nLine three"} tag="p" mode="line" />
    );
    const spans = container.querySelectorAll("p > span");
    expect(spans).toHaveLength(3);
  });

  it("applies className to the container element", () => {
    const { container } = render(
      <TextReveal text="Test" tag="h1" mode="word" className="text-4xl font-bold" />
    );
    const heading = container.querySelector("h1");
    expect(heading).toHaveClass("text-4xl", "font-bold");
  });

  it("sets aria-label on the container with the full text", () => {
    render(<TextReveal text="Accessible Text" tag="h2" mode="word" />);
    expect(screen.getByLabelText("Accessible Text")).toBeInTheDocument();
  });

  it("marks individual spans as aria-hidden", () => {
    const { container } = render(
      <TextReveal text="Hidden Spans" tag="h1" mode="word" />
    );
    const spans = container.querySelectorAll("h1 > span");
    spans.forEach((span) => {
      expect(span).toHaveAttribute("aria-hidden", "true");
    });
  });

  it("renders non-breaking space for space characters in letter mode", () => {
    const { container } = render(
      <TextReveal text="A B" tag="span" mode="letter" />
    );
    const spans = container.querySelectorAll("span > span");
    // "A", " ", "B" = 3 spans
    expect(spans).toHaveLength(3);
    // The middle span should contain non-breaking space
    expect(spans[1].textContent).toBe("\u00A0");
  });

  it("shows text immediately when prefers-reduced-motion is set", async () => {
    matchMediaMock.mockReturnValue({ matches: true });

    const { container } = render(
      <TextReveal text="No Motion" tag="h1" mode="word" />
    );

    // Wait for useEffect to run
    await vi.waitFor(() => {
      const spans = container.querySelectorAll("h1 > span");
      expect(spans[0]).toHaveStyle({ opacity: "1" });
    });
  });

  it("checks prefers-reduced-motion media query", () => {
    render(<TextReveal text="Check" tag="h1" mode="word" />);
    expect(matchMediaMock).toHaveBeenCalledWith(
      "(prefers-reduced-motion: reduce)"
    );
  });
});
