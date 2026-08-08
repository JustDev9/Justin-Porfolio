import { render, screen, fireEvent } from "@testing-library/react";
import { describe, it, expect } from "vitest";
import { PlaceholderImage } from "./PlaceholderImage";

describe("PlaceholderImage", () => {
  it("renders gradient placeholder with initials when no src is provided", () => {
    render(<PlaceholderImage alt="Test image" variant="circle" />);
    expect(screen.getByText("JDR")).toBeInTheDocument();
  });

  it("shows placeholder while image is loading", () => {
    render(
      <PlaceholderImage src="/test.jpg" alt="Test image" variant="square" />
    );
    expect(screen.getByText("JDR")).toBeInTheDocument();
    const img = screen.getByRole("img");
    expect(img).toHaveClass("opacity-0");
  });

  it("hides placeholder and shows image after successful load", () => {
    render(
      <PlaceholderImage src="/test.jpg" alt="Test image" variant="circle" />
    );
    const img = screen.getByRole("img");
    fireEvent.load(img);
    expect(img).toHaveClass("opacity-100");
    expect(screen.queryByText("JDR")).not.toBeInTheDocument();
  });

  it("shows placeholder on image load error", () => {
    render(
      <PlaceholderImage src="/broken.jpg" alt="Broken image" variant="square" />
    );
    const img = screen.getByRole("img");
    fireEvent.error(img);
    expect(screen.getByText("JDR")).toBeInTheDocument();
  });

  it("applies rounded-full class for circle variant", () => {
    const { container } = render(
      <PlaceholderImage alt="Circle" variant="circle" size={120} />
    );
    const wrapper = container.firstChild as HTMLElement;
    expect(wrapper).toHaveClass("rounded-full");
  });

  it("applies rounded-lg class for square variant", () => {
    const { container } = render(
      <PlaceholderImage alt="Square" variant="square" size={200} />
    );
    const wrapper = container.firstChild as HTMLElement;
    expect(wrapper).toHaveClass("rounded-lg");
  });

  it("applies no border radius class for pattern variant", () => {
    const { container } = render(
      <PlaceholderImage alt="Pattern" variant="pattern" />
    );
    const wrapper = container.firstChild as HTMLElement;
    expect(wrapper).not.toHaveClass("rounded-full");
    expect(wrapper).not.toHaveClass("rounded-lg");
  });

  it("applies size as inline width and height for circle/square", () => {
    const { container } = render(
      <PlaceholderImage alt="Sized" variant="circle" size={100} />
    );
    const wrapper = container.firstChild as HTMLElement;
    expect(wrapper.style.width).toBe("100px");
    expect(wrapper.style.height).toBe("100px");
  });

  it("does not apply inline size for pattern variant", () => {
    const { container } = render(
      <PlaceholderImage alt="Pattern" variant="pattern" size={100} />
    );
    const wrapper = container.firstChild as HTMLElement;
    expect(wrapper.style.width).toBe("");
    expect(wrapper.style.height).toBe("");
  });

  it("includes alt text on the img element", () => {
    render(
      <PlaceholderImage src="/photo.jpg" alt="Profile photo" variant="circle" />
    );
    const img = screen.getByRole("img");
    expect(img).toHaveAttribute("alt", "Profile photo");
  });

  it("merges custom className", () => {
    const { container } = render(
      <PlaceholderImage alt="Custom" variant="square" className="my-class" />
    );
    const wrapper = container.firstChild as HTMLElement;
    expect(wrapper).toHaveClass("my-class");
  });
});
