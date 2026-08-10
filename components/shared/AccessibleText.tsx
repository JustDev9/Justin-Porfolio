import { cn } from "@/lib/utils";

interface AccessibleTextProps {
  /** The full phrase announced to assistive technology. */
  fullPhrase: string;
  /** Individual visual fragments (may be animated/split visually). */
  visualFragments: string[];
  className?: string;
  as?: "h1" | "h2" | "h3" | "span" | "p";
}

/**
 * Renders visually split/animated text as one accessible phrase.
 * Visual fragments are hidden from the accessibility tree while a
 * screen-reader-only span provides the complete phrase.
 */
export default function AccessibleText({
  fullPhrase,
  visualFragments,
  className,
  as: Tag = "span",
}: AccessibleTextProps) {
  return (
    <Tag className={cn(className)}>
      {/* Complete phrase for assistive technology */}
      <span className="sr-only">{fullPhrase}</span>

      {/* Visual fragments — hidden from AT */}
      {visualFragments.map((fragment, index) => (
        <span key={index} aria-hidden="true">
          {fragment}
        </span>
      ))}
    </Tag>
  );
}
