"use client";

import { motion } from "framer-motion";
import {
  Trophy,
  GraduationCap,
  Award,
  Star,
  Medal,
  Video,
  Newspaper,
  Users,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  CARD_ENTRANCE_DURATION,
  STAGGER_DELAY,
  EASE_OUT,
} from "@/lib/animations";

export interface AchievementCardProps {
  icon: string;
  title: string;
  description: string;
  index: number;
}

const iconMap: Record<string, LucideIcon> = {
  trophy: Trophy,
  "graduation-cap": GraduationCap,
  award: Award,
  star: Star,
  medal: Medal,
  video: Video,
  newspaper: Newspaper,
  users: Users,
};

export default function AchievementCard({
  icon,
  title,
  description,
  index,
}: AchievementCardProps) {
  const IconComponent = iconMap[icon] ?? Award;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: CARD_ENTRANCE_DURATION,
        delay: index * STAGGER_DELAY,
        ease: EASE_OUT,
      }}
      className={cn(
        "bg-surface rounded-xl border border-border p-5",
        "flex flex-row items-start gap-4",
        "hover:shadow-lg hover:border-accent",
        "focus-within:shadow-lg focus-within:border-accent",
        "transition-all duration-200"
      )}
    >
      <div className="flex-shrink-0">
        <IconComponent className="w-9 h-9 text-accent" aria-hidden="true" />
      </div>
      <div className="flex flex-col gap-1">
        <h3 className="font-bold text-text-primary leading-tight">{title}</h3>
        <p className="text-sm text-text-secondary">{description}</p>
      </div>
    </motion.div>
  );
}
