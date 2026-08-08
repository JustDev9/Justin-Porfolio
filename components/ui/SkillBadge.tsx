"use client";

import { motion } from "framer-motion";
import { type IconType } from "react-icons";
import {
  SiJavascript,
  SiTypescript,
  SiPython,
  SiPhp,
  SiC,
  SiHtml5,
  SiCss,
  SiReact,
  SiNextdotjs,
  SiVuedotjs,
  SiGit,
  SiGithub,
  SiFigma,
  SiSupabase,
  SiMysql,
} from "react-icons/si";
import { FaJava, FaDatabase } from "react-icons/fa";
import { VscVscode } from "react-icons/vsc";
import { cn } from "@/lib/utils";
import { EASE_SPRING } from "@/lib/animations";

export interface SkillBadgeProps {
  name: string;
  iconKey: string;
  index: number;
}

const iconMap: Record<string, IconType> = {
  javascript: SiJavascript,
  typescript: SiTypescript,
  java: FaJava,
  python: SiPython,
  php: SiPhp,
  c: SiC,
  html: SiHtml5,
  css: SiCss,
  sql: FaDatabase,
  react: SiReact,
  nextjs: SiNextdotjs,
  vuejs: SiVuedotjs,
  git: SiGit,
  github: SiGithub,
  vscode: VscVscode,
  figma: SiFigma,
  supabase: SiSupabase,
  mysql: SiMysql,
};

export default function SkillBadge({ name, iconKey, index }: SkillBadgeProps) {
  const IconComponent = iconMap[iconKey];

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.6, rotate: -10 }}
      animate={{ opacity: 1, scale: 1, rotate: 0 }}
      transition={{
        duration: 0.3,
        delay: index * 0.08,
        ease: EASE_SPRING,
      }}
      className={cn(
        "flex items-center gap-3 px-4 py-3 rounded-lg",
        "bg-surface border border-border",
        "transition-colors duration-200"
      )}
    >
      {IconComponent && (
        <IconComponent className="w-6 h-6 text-accent flex-shrink-0" aria-hidden="true" />
      )}
      <span className="text-sm text-text-primary">{name}</span>
    </motion.div>
  );
}
