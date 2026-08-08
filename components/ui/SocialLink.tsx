"use client";

import { FaGithub, FaLinkedin } from "react-icons/fa";
import { Mail } from "lucide-react";
import { cn } from "@/lib/utils";

interface SocialLinkProps {
  platform: string;
  url: string;
  iconKey: string;
  isEmail: boolean;
  className?: string;
}

const iconMap: Record<string, React.ComponentType<{ className?: string }>> = {
  github: FaGithub,
  linkedin: FaLinkedin,
  mail: Mail,
};

export default function SocialLink({
  platform,
  url,
  iconKey,
  isEmail,
  className,
}: SocialLinkProps) {
  const IconComponent = iconMap[iconKey];

  const linkProps = isEmail
    ? { href: `mailto:${url}` }
    : { href: url, target: "_blank" as const, rel: "noopener noreferrer" };

  return (
    <a
      {...linkProps}
      aria-label={platform}
      className={cn(
        "inline-flex items-center justify-center",
        "min-w-[44px] min-h-[44px]",
        "text-text-secondary hover:text-accent",
        "transition-all duration-200 ease-in-out",
        "hover:scale-110",
        "focus:outline-none focus:ring-2 focus:ring-accent focus:ring-offset-2 focus:ring-offset-background rounded-md",
        className
      )}
    >
      {IconComponent ? (
        <span className="w-6 h-6 min-w-[24px] min-h-[24px] flex items-center justify-center">
          <IconComponent className="w-full h-full" />
        </span>
      ) : (
        <span className="w-6 h-6 min-w-[24px] min-h-[24px] flex items-center justify-center text-xs font-bold">
          {platform.charAt(0).toUpperCase()}
        </span>
      )}
    </a>
  );
}
