// data/portfolio-data.ts
// All portfolio content as typed constants

export interface PersonalInfo {
  fullName: string;
  location: string;
  phone: string;
  email: string;
  linkedIn: string;
  github: string;
  dateOfBirth: string;
  tagline: string; // Max 100 characters
  bio: string; // 50-200 words
}

export interface Education {
  institution: string;
  degree: string;
  period: string;
  highlights: string[];
}

export interface Achievement {
  icon: string; // Lucide icon name (e.g., "trophy", "award", "star")
  title: string; // Short title
  description: string; // Brief context
  category: "competition" | "academic" | "leadership" | "award";
}

export interface Project {
  title: string;
  description: string; // Max 150 characters
  role: string;
  technologies: string[];
  sourceUrl: string;
  demoUrl?: string;
}

export interface SkillCategory {
  name: string;
  skills: Skill[];
}

export interface Skill {
  name: string;
  iconKey: string; // Maps to icon component
}

export interface Certification {
  title: string;
  provider: string;
  hours: number;
}

export interface KeyFact {
  label: string;
  value: string;
  icon: string;
}

export interface SocialLinkData {
  platform: string;
  url: string;
  iconKey: string;
  isEmail: boolean;
}

export interface ThemeConfig {
  defaultMode: "dark" | "light" | "system";
  storageKey: string;
  transitionDuration: number; // ms for theme transition
}

export interface PortfolioData {
  personal: PersonalInfo;
  education: Education[];
  achievements: Achievement[];
  projects: Project[];
  skillCategories: SkillCategory[];
  certifications: Certification[];
  keyFacts: KeyFact[];
  socialLinks: SocialLinkData[];
  themeConfig: ThemeConfig;
}


export const portfolioData: PortfolioData = {
  personal: {
    fullName: "Justin O. Del Rosario",
    location: "Olongapo City, Zambales, Philippines",
    phone: "0926 116 2058",
    email: "justin.delrosario.dev@gmail.com",
    linkedIn: "https://www.linkedin.com/in/justin-del-rosario-103a17427/",
    github: "https://github.com/JustDev9",
    dateOfBirth: "October 10, 2005",
    tagline:
      "Full Stack Developer | Building Software That Entertains & Helps People",
    bio: "I'm Justin, a Bachelor of Science in Information Technology student at Gordon College in Olongapo City, Philippines. I'm passionate about building software that entertains and helps people. From placing 3rd in the HackTheKitty International Hackathon to earning Valedictorian honors in senior high school, I bring the same drive and attention to detail to every project I work on. My experience spans full stack web development with modern technologies like React, Next.js, and TypeScript on the frontend, and PHP, MySQL, and Supabase on the backend. I enjoy creating polished user experiences and solving challenging problems through clean, maintainable code. When I'm not coding, you can find me exploring new frameworks, contributing to open source, or collaborating with fellow developers on creative projects. I'm always looking for opportunities to grow and make a meaningful impact through technology.",
  },
  education: [
    {
      institution: "Gordon College",
      degree: "BSIT",
      period: "2023–Expected July 2027",
      highlights: ["GPA: 1.3", "Dean's Lister"],
    },
    {
      institution: "Columban College Asinan Campus",
      degree: "TVL ICT",
      period: "2022–2023",
      highlights: ["Valedictorian", "Top 1 TVL Strand", "Merit Awardee"],
    },
  ],
  achievements: [
    {
      icon: "trophy",
      title: "3rd Place - HackTheKitty International Hackathon",
      description:
        "129 submissions, 118 teams, 417 participants worldwide",
      category: "competition",
    },
    {
      icon: "graduation-cap",
      title: "Dean's Lister",
      description: "GPA: 1.3 — Gordon College BSIT",
      category: "academic",
    },
    {
      icon: "award",
      title: "Valedictorian",
      description: "Senior High School — Columban College Asinan Campus",
      category: "academic",
    },
    {
      icon: "star",
      title: "Top 1 TVL Strand",
      description: "Highest ranking in TVL-ICT track",
      category: "academic",
    },
    {
      icon: "medal",
      title: "Merit Awardee",
      description: "Academic excellence recognition",
      category: "award",
    },
    {
      icon: "video",
      title: "Video Editing Award",
      description: "Creative media production recognition",
      category: "award",
    },
    {
      icon: "newspaper",
      title: "Division & Regional School Press Conference",
      description: "Representative for journalism and media",
      category: "leadership",
    },
    {
      icon: "users",
      title: "ELITES 2nd & 3rd Year Representative",
      description: "Student leadership organization representative",
      category: "leadership",
    },
  ],
  projects: [
    {
      title: "Meowderer",
      description:
        "HackTheKitty Hackathon 3rd place entry — a web application built as a PWA",
      role: "Frontend Developer",
      technologies: ["React", "Next.js", "Supabase", "PWA"],
      sourceUrl: "https://github.com/JustDev9",
      demoUrl: "https://meowderer.vercel.app/home",
    },
    {
      title: "Sandyfeet Reserve",
      description:
        "Full stack camp reservation and event booking system — capstone project",
      role: "Full Stack Developer",
      technologies: ["PHP", "MySQL", "HTML", "CSS", "JavaScript"],
      sourceUrl: "https://github.com/JustDev9",
    },
    {
      title: "Confidential NDA Project",
      description:
        "Software development project under non-disclosure agreement",
      role: "Software Developer",
      technologies: ["NDA"],
      sourceUrl: "https://github.com/JustDev9",
    },
  ],
  skillCategories: [
    {
      name: "Languages",
      skills: [
        { name: "JavaScript", iconKey: "javascript" },
        { name: "TypeScript", iconKey: "typescript" },
        { name: "Java", iconKey: "java" },
        { name: "Python", iconKey: "python" },
        { name: "PHP", iconKey: "php" },
        { name: "C", iconKey: "c" },
        { name: "HTML", iconKey: "html" },
        { name: "CSS", iconKey: "css" },
        { name: "SQL", iconKey: "sql" },
      ],
    },
    {
      name: "Frameworks & Libraries",
      skills: [
        { name: "React", iconKey: "react" },
        { name: "Next.js", iconKey: "nextjs" },
        { name: "Vue.js", iconKey: "vuejs" },
      ],
    },
    {
      name: "Tools & Platforms",
      skills: [
        { name: "Git", iconKey: "git" },
        { name: "GitHub", iconKey: "github" },
        { name: "VS Code", iconKey: "vscode" },
        { name: "Figma", iconKey: "figma" },
        { name: "Supabase", iconKey: "supabase" },
        { name: "MySQL", iconKey: "mysql" },
      ],
    },
  ],
  certifications: [
    {
      title: "CCNA: Introduction to Networks",
      provider: "Cisco",
      hours: 70,
    },
    {
      title: "Networking Devices and Initial Configuration",
      provider: "Cisco",
      hours: 22,
    },
    { title: "Endpoint Security", provider: "Cisco", hours: 27 },
    { title: "Computer Hardware Basics", provider: "Cisco", hours: 6 },
    { title: "UI/UX Design with Figma", provider: "Udemy", hours: 16.5 },
  ],
  keyFacts: [
    {
      label: "Location",
      value: "Olongapo City, Philippines",
      icon: "map-pin",
    },
    {
      label: "Education",
      value: "BSIT @ Gordon College",
      icon: "graduation-cap",
    },
    {
      label: "Focus",
      value: "Full Stack Web Development",
      icon: "code",
    },
    {
      label: "Achievement",
      value: "3rd Place - HackTheKitty Intl.",
      icon: "trophy",
    },
  ],
  socialLinks: [
    {
      platform: "GitHub",
      url: "https://github.com/JustDev9",
      iconKey: "github",
      isEmail: false,
    },
    {
      platform: "LinkedIn",
      url: "https://www.linkedin.com/in/justin-del-rosario-103a17427/",
      iconKey: "linkedin",
      isEmail: false,
    },
    {
      platform: "Email",
      url: "mailto:justin.delrosario.dev@gmail.com",
      iconKey: "mail",
      isEmail: true,
    },
  ],
  themeConfig: {
    defaultMode: "system",
    storageKey: "portfolio-theme",
    transitionDuration: 300,
  },
};
