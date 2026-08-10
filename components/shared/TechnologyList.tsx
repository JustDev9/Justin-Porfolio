import { cn } from "@/lib/utils";

interface TechnologyListProps {
  technologies: readonly string[];
  className?: string;
}

/**
 * Renders a semantic list of technology badges using monospace/meta typography.
 * No layout shift on hover — only color transitions are applied.
 */
export default function TechnologyList({ technologies, className }: TechnologyListProps) {
  if (technologies.length === 0) return null;

  return (
    <ul
      className={cn("flex flex-wrap gap-2", className)}
      aria-label="Technologies used"
    >
      {technologies.map((tech) => (
        <li
          key={tech}
          className={cn(
            "type-meta-sm",
            "px-2 py-1 rounded-[var(--radius-sm)]",
            "border border-[var(--border-hairline)]",
            "text-[var(--text-secondary)]",
            "transition-colors-fast",
          )}
        >
          {tech}
        </li>
      ))}
    </ul>
  );
}
