import { render, screen } from "@testing-library/react";
import { describe, it, expect } from "vitest";
import SocialLink from "./SocialLink";

describe("SocialLink", () => {
  it("renders an external link with target=_blank and rel=noopener noreferrer", () => {
    render(
      <SocialLink
        platform="GitHub"
        url="https://github.com/JustDev9"
        iconKey="github"
        isEmail={false}
      />
    );

    const link = screen.getByLabelText("GitHub");
    expect(link).toHaveAttribute("href", "https://github.com/JustDev9");
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
  });

  it("renders an email link with mailto and no target/rel", () => {
    render(
      <SocialLink
        platform="Email"
        url="test@example.com"
        iconKey="mail"
        isEmail={true}
      />
    );

    const link = screen.getByLabelText("Email");
    expect(link).toHaveAttribute("href", "mailto:test@example.com");
    expect(link).not.toHaveAttribute("target");
    expect(link).not.toHaveAttribute("rel");
  });

  it("renders LinkedIn icon with correct accessibility label", () => {
    render(
      <SocialLink
        platform="LinkedIn"
        url="https://linkedin.com/in/someone"
        iconKey="linkedin"
        isEmail={false}
      />
    );

    const link = screen.getByLabelText("LinkedIn");
    expect(link).toBeInTheDocument();
    expect(link).toHaveAttribute("href", "https://linkedin.com/in/someone");
  });

  it("has minimum 44x44px tap target via class", () => {
    render(
      <SocialLink
        platform="GitHub"
        url="https://github.com/JustDev9"
        iconKey="github"
        isEmail={false}
      />
    );

    const link = screen.getByLabelText("GitHub");
    expect(link.className).toContain("min-w-[44px]");
    expect(link.className).toContain("min-h-[44px]");
  });

  it("has minimum 24x24px icon size via wrapper class", () => {
    const { container } = render(
      <SocialLink
        platform="GitHub"
        url="https://github.com/JustDev9"
        iconKey="github"
        isEmail={false}
      />
    );

    const iconWrapper = container.querySelector("svg")?.parentElement;
    expect(iconWrapper).toBeInTheDocument();
    expect(iconWrapper?.className).toContain("min-w-[24px]");
    expect(iconWrapper?.className).toContain("min-h-[24px]");
  });

  it("renders fallback text when iconKey is unknown", () => {
    render(
      <SocialLink
        platform="Twitter"
        url="https://twitter.com/someone"
        iconKey="unknown"
        isEmail={false}
      />
    );

    const link = screen.getByLabelText("Twitter");
    expect(link).toBeInTheDocument();
    expect(link.textContent).toBe("T");
  });

  it("applies custom className", () => {
    render(
      <SocialLink
        platform="GitHub"
        url="https://github.com/JustDev9"
        iconKey="github"
        isEmail={false}
        className="custom-class"
      />
    );

    const link = screen.getByLabelText("GitHub");
    expect(link.className).toContain("custom-class");
  });

  it("includes hover:scale-110 for hover effect", () => {
    render(
      <SocialLink
        platform="GitHub"
        url="https://github.com/JustDev9"
        iconKey="github"
        isEmail={false}
      />
    );

    const link = screen.getByLabelText("GitHub");
    expect(link.className).toContain("hover:scale-110");
  });
});
