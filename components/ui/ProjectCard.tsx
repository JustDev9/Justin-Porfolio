"use client";

import { Tilt } from "react-tilt";
import { motion } from "framer-motion";
import { Globe } from "lucide-react";
import { FaGithub } from "react-icons/fa";
import { cn } from "@/lib/utils";
import { useMediaQuery } from "@/hooks/useMediaQuery";

interface ProjectCardProps {
  title: string;
  description: string;
  technologies: string[];
  sourceUrl: string;
  demoUrl?: string;
  index: number;
}

const tiltOptions = {
  max: 10,
  scale: 1.02,
  speed: 400,
};

export default function ProjectCard({
  title,
  description,
  technologies,
  sourceUrl,
  demoUrl,
  index,
}: ProjectCardProps) {
  const isMobile = !useMediaQuery("(min-width: 768px)");

  const cardContent = (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.25 }}
      transition={{ duration: 0.4, delay: index * 0.1, ease: "easeOut" }}
      className={cn(
        "group flex flex-col h-full",
        "bg-surface rounded-xl border border-border p-6",
        "transition-all duration-200 ease-in-out",
        "hover:shadow-lg hover:border-accent hover:scale-[1.02]",
        "focus-within:shadow-lg focus-within:border-accent focus-within:scale-[1.02]"
      )}
    >
      {/* Title */}
      <h3 className="text-lg font-bold text-text-primary">{title}</h3>

      {/* Description (max 150 chars) */}
      <p className="text-sm text-text-secondary mt-2">
        {description.length > 150 ? `${description.slice(0, 147)}...` : description}
      </p>

      {/* Technologies */}
      <div className="flex flex-wrap gap-2 mt-3">
        {technologies.map((tech) => (
          <span
            key={tech}
            className="bg-accent-subtle text-accent px-2 py-0.5 rounded text-xs"
          >
            {tech}
          </span>
        ))}
      </div>

      {/* Links */}
      <div className="mt-auto pt-4 border-t border-border flex gap-3">
        <a
          href={sourceUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`View source code for ${title}`}
          className={cn(
            "inline-flex items-center gap-1.5",
            "text-sm text-text-secondary hover:text-accent",
            "transition-colors duration-200",
            "focus:outline-none focus:ring-2 focus:ring-accent focus:ring-offset-2 focus:ring-offset-surface rounded-sm",
            "min-w-[44px] min-h-[44px] items-center"
          )}
        >
          <FaGithub className="w-4 h-4" />
          <span>Source</span>
        </a>

        {demoUrl && (
          <a
            href={demoUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`View live demo for ${title}`}
            className={cn(
              "inline-flex items-center gap-1.5",
              "text-sm text-text-secondary hover:text-accent",
              "transition-colors duration-200",
              "focus:outline-none focus:ring-2 focus:ring-accent focus:ring-offset-2 focus:ring-offset-surface rounded-sm",
              "min-w-[44px] min-h-[44px] items-center"
            )}
          >
            <Globe className="w-4 h-4" />
            <span>Demo</span>
          </a>
        )}
      </div>
    </motion.div>
  );

  // On mobile/touch, render without tilt
  if (isMobile) {
    return cardContent;
  }

  // On desktop, wrap with Tilt for 3D effect
  return (
    <Tilt className="h-full" options={tiltOptions}>
      {cardContent}
    </Tilt>
  );
}
