'use client';

import { useRef } from 'react';
import { motion, useInView } from 'framer-motion';
import {
  MapPin, GraduationCap, Code, Trophy, Award, Star,
  Medal, Video, Newspaper, Users, ExternalLink,
} from 'lucide-react';
import { FaGithub } from 'react-icons/fa';
import { portfolioData } from '@/data/portfolio-data';
import SectionWrapper from '@/components/ui/SectionWrapper';
import ScrollIndicator from '@/components/ui/ScrollIndicator';
import SocialLink from '@/components/ui/SocialLink';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import { PlaceholderImage } from '@/components/ui/PlaceholderImage';
import TextReveal from '@/components/effects/TextReveal';
import { cn } from '@/lib/utils';

const { personal, education, achievements, projects, skillCategories, certifications, socialLinks } = portfolioData;

// Icon map for achievements
const achievementIconMap: Record<string, React.ComponentType<{ className?: string }>> = {
  trophy: Trophy,
  'graduation-cap': GraduationCap,
  award: Award,
  star: Star,
  medal: Medal,
  video: Video,
  newspaper: Newspaper,
  users: Users,
};

// Icon map for key facts
const factIconMap: Record<string, React.ComponentType<{ className?: string }>> = {
  'map-pin': MapPin,
  'graduation-cap': GraduationCap,
  code: Code,
  trophy: Trophy,
};

export default function Home() {
  return (
    <>
      {/* Navigation */}
      <Navigation />

      <main id="main-content">
        {/* Hero Section */}
        <HeroSection />

        {/* About Section */}
        <AboutSection />

        {/* Projects Section */}
        <ProjectsSection />

        {/* Skills Section */}
        <SkillsSection />

        {/* Achievements Section */}
        <AchievementsSection />

        {/* Certifications Section */}
        <CertificationsSection />

        {/* Contact Section */}
        <ContactSection />
      </main>

      {/* Footer */}
      <footer className="py-8 text-center text-text-secondary text-sm border-t border-border">
        <p>&copy; {new Date().getFullYear()} {personal.fullName}. All rights reserved.</p>
      </footer>
    </>
  );
}

/* ============================================
   Navigation
   ============================================ */

function Navigation() {
  const links = [
    { href: '#hero', label: 'Home' },
    { href: '#about', label: 'About' },
    { href: '#projects', label: 'Projects' },
    { href: '#skills', label: 'Skills' },
    { href: '#contact', label: 'Contact' },
  ];

  return (
    <header className="fixed top-0 left-0 right-0 z-50 bg-background/80 backdrop-blur-md border-b border-border">
      <nav className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
        <a href="#hero" className="font-heading font-bold text-lg text-accent">
          JDR
        </a>
        <div className="hidden md:flex items-center gap-6">
          {links.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="text-text-secondary hover:text-accent transition-colors text-sm font-medium"
            >
              {link.label}
            </a>
          ))}
          <ThemeToggle />
        </div>
        <div className="md:hidden flex items-center">
          <ThemeToggle />
        </div>
      </nav>
    </header>
  );
}

/* ============================================
   Hero Section
   ============================================ */

function HeroSection() {
  return (
    <section
      id="hero"
      className="relative min-h-screen flex items-center justify-center px-4 sm:px-6 pt-16"
    >
      {/* Background decorative blobs */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none" aria-hidden="true">
        <div className="absolute top-1/4 left-1/4 w-72 h-72 bg-accent/10 rounded-full blur-3xl animate-blob-orbit-1" />
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-accent/5 rounded-full blur-3xl animate-blob-orbit-2" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-64 h-64 bg-accent/8 rounded-full blur-3xl animate-blob-orbit-3" />
      </div>

      <div className="relative z-10 text-center max-w-3xl mx-auto">
        {/* Personal Image */}
        <motion.div
          className="mx-auto mb-8 w-40 h-40 md:w-48 md:h-48"
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
        >
          <PlaceholderImage
            src="/my image.JPG"
            alt="Justin O. Del Rosario — Full Stack Developer"
            variant="circle"
            size={192}
            className="w-full h-full border-4 border-accent/30"
          />
        </motion.div>

        {/* Name */}
        <TextReveal
          text={personal.fullName}
          tag="h1"
          mode="word"
          className="text-4xl md:text-6xl font-heading font-bold text-text-primary mb-4"
          triggerOnScroll={false}
        />

        {/* Tagline */}
        <motion.p
          className="text-lg md:text-xl text-text-secondary max-w-2xl mx-auto mb-8"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4, duration: 0.6 }}
        >
          {personal.tagline}
        </motion.p>

        {/* Social Links */}
        <motion.div
          className="flex items-center justify-center gap-4"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6, duration: 0.6 }}
        >
          {socialLinks.map((link) => (
            <SocialLink key={link.platform} {...link} />
          ))}
        </motion.div>
      </div>

      {/* Scroll Indicator */}
      <ScrollIndicator />
    </section>
  );
}

/* ============================================
   About Section
   ============================================ */

function AboutSection() {
  return (
    <SectionWrapper id="about" className="py-20 md:py-32 px-4 sm:px-6">
      <div className="max-w-6xl mx-auto">
        <TextReveal
          text="About Me"
          tag="h2"
          mode="word"
          className="text-3xl md:text-4xl font-heading font-bold text-text-primary mb-12 text-center"
        />

        <div className="grid md:grid-cols-2 gap-12 items-start">
          {/* Bio */}
          <div>
            <p className="text-text-secondary leading-relaxed text-base md:text-lg mb-8">
              {personal.bio}
            </p>

            {/* Education */}
            <div className="space-y-4">
              <h3 className="text-xl font-heading font-semibold text-text-primary">Education</h3>
              {education.map((edu) => (
                <div key={edu.institution} className="p-4 rounded-lg bg-surface border border-border">
                  <p className="font-semibold text-text-primary">{edu.institution}</p>
                  <p className="text-text-secondary text-sm">{edu.degree} &middot; {edu.period}</p>
                  <div className="flex flex-wrap gap-2 mt-2">
                    {edu.highlights.map((h) => (
                      <span key={h} className="text-xs px-2 py-1 rounded-full bg-accent-subtle text-accent font-medium">
                        {h}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Key Facts */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {portfolioData.keyFacts.map((fact) => {
              const IconComp = factIconMap[fact.icon];
              return (
                <div
                  key={fact.label}
                  className="p-5 rounded-lg bg-surface border border-border flex items-start gap-4"
                >
                  {IconComp && (
                    <div className="w-10 h-10 rounded-lg bg-accent-subtle flex items-center justify-center shrink-0">
                      <IconComp className="w-5 h-5 text-accent" />
                    </div>
                  )}
                  <div>
                    <p className="text-text-tertiary text-xs font-medium uppercase tracking-wide">{fact.label}</p>
                    <p className="text-text-primary font-medium text-sm mt-0.5">{fact.value}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </SectionWrapper>
  );
}

/* ============================================
   Projects Section
   ============================================ */

function ProjectsSection() {
  return (
    <SectionWrapper id="projects" className="py-20 md:py-32 px-4 sm:px-6 bg-surface">
      <div className="max-w-6xl mx-auto">
        <TextReveal
          text="Projects"
          tag="h2"
          mode="word"
          className="text-3xl md:text-4xl font-heading font-bold text-text-primary mb-12 text-center"
        />

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {projects.map((project) => (
            <ProjectCard key={project.title} project={project} />
          ))}
        </div>
      </div>
    </SectionWrapper>
  );
}

function ProjectCard({ project }: { project: typeof projects[0] }) {
  return (
    <div
      className={cn(
        "group p-6 rounded-xl bg-background border border-border",
        "hover:border-accent/50 hover:shadow-lg hover:shadow-accent/5 hover:-translate-y-1",
        "focus-within:border-accent/50 focus-within:shadow-lg focus-within:-translate-y-1",
        "transition-all duration-300"
      )}
    >
      <h3 className="text-lg font-heading font-semibold text-text-primary mb-2">
        {project.title}
      </h3>
      <p className="text-text-secondary text-sm mb-3 leading-relaxed">
        {project.description}
      </p>
      <p className="text-text-tertiary text-xs mb-4">Role: {project.role}</p>

      {/* Tech tags */}
      <div className="flex flex-wrap gap-2 mb-5">
        {project.technologies.map((tech) => (
          <span
            key={tech}
            className="text-xs px-2.5 py-1 rounded-full bg-accent-subtle text-accent font-medium"
          >
            {tech}
          </span>
        ))}
      </div>

      {/* Links */}
      <div className="flex items-center gap-3 pt-3 border-t border-border">
        <a
          href={project.sourceUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 text-sm text-text-secondary hover:text-accent transition-colors min-w-[44px] min-h-[44px]"
        >
          <FaGithub className="w-4 h-4" />
          Source
        </a>
        {project.demoUrl && (
          <a
            href={project.demoUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-sm text-text-secondary hover:text-accent transition-colors min-w-[44px] min-h-[44px]"
          >
            <ExternalLink className="w-4 h-4" />
            Demo
          </a>
        )}
      </div>
    </div>
  );
}

/* ============================================
   Skills Section
   ============================================ */

function SkillsSection() {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, amount: 0.25 });

  return (
    <SectionWrapper id="skills" className="py-20 md:py-32 px-4 sm:px-6">
      <div className="max-w-6xl mx-auto" ref={ref}>
        <TextReveal
          text="Skills & Tools"
          tag="h2"
          mode="word"
          className="text-3xl md:text-4xl font-heading font-bold text-text-primary mb-12 text-center"
        />

        <div className="space-y-10">
          {skillCategories.map((category, catIndex) => (
            <div key={category.name}>
              <h3 className="text-xl font-heading font-semibold text-text-primary mb-4">
                {category.name}
              </h3>
              <div className="flex flex-wrap gap-3">
                {category.skills.map((skill, skillIndex) => (
                  <motion.div
                    key={skill.name}
                    className={cn(
                      "px-4 py-2.5 rounded-lg bg-surface border border-border",
                      "text-text-primary text-sm font-medium",
                      "hover:border-accent/50 hover:bg-accent-subtle transition-all duration-200"
                    )}
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={isInView ? { opacity: 1, scale: 1 } : {}}
                    transition={{
                      delay: catIndex * 0.15 + skillIndex * 0.05,
                      duration: 0.4,
                      ease: [0.16, 1, 0.3, 1],
                    }}
                  >
                    {skill.name}
                  </motion.div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </SectionWrapper>
  );
}

/* ============================================
   Achievements Section
   ============================================ */

function AchievementsSection() {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, amount: 0.25 });

  return (
    <SectionWrapper className="py-20 md:py-32 px-4 sm:px-6 bg-surface">
      <div className="max-w-6xl mx-auto" ref={ref}>
        <TextReveal
          text="Achievements"
          tag="h2"
          mode="word"
          className="text-3xl md:text-4xl font-heading font-bold text-text-primary mb-12 text-center"
        />

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {achievements.map((achievement, index) => {
            const IconComp = achievementIconMap[achievement.icon];
            return (
              <motion.div
                key={achievement.title}
                className="p-5 rounded-lg bg-background border border-border text-center"
                initial={{ opacity: 0, y: 20 }}
                animate={isInView ? { opacity: 1, y: 0 } : {}}
                transition={{ delay: index * 0.08, duration: 0.5 }}
              >
                {IconComp && (
                  <div className="w-10 h-10 rounded-full bg-accent-subtle flex items-center justify-center mx-auto mb-3">
                    <IconComp className="w-5 h-5 text-accent" />
                  </div>
                )}
                <p className="text-text-primary font-medium text-sm mb-1">{achievement.title}</p>
                <p className="text-text-tertiary text-xs">{achievement.description}</p>
              </motion.div>
            );
          })}
        </div>
      </div>
    </SectionWrapper>
  );
}

/* ============================================
   Certifications Section
   ============================================ */

function CertificationsSection() {
  return (
    <SectionWrapper className="py-20 md:py-32 px-4 sm:px-6">
      <div className="max-w-4xl mx-auto">
        <TextReveal
          text="Certifications"
          tag="h2"
          mode="word"
          className="text-3xl md:text-4xl font-heading font-bold text-text-primary mb-12 text-center"
        />

        <div className="space-y-3">
          {certifications.map((cert) => (
            <div
              key={cert.title}
              className="flex items-center justify-between p-4 rounded-lg bg-surface border border-border"
            >
              <div>
                <p className="text-text-primary font-medium text-sm">{cert.title}</p>
                <p className="text-text-tertiary text-xs">{cert.provider}</p>
              </div>
              <span className="text-accent text-xs font-medium whitespace-nowrap ml-4">
                {cert.hours}h
              </span>
            </div>
          ))}
        </div>
      </div>
    </SectionWrapper>
  );
}

/* ============================================
   Contact Section
   ============================================ */

function ContactSection() {
  return (
    <SectionWrapper id="contact" className="py-20 md:py-32 px-4 sm:px-6 bg-surface">
      <div className="max-w-2xl mx-auto text-center">
        <TextReveal
          text="Get in Touch"
          tag="h2"
          mode="word"
          className="text-3xl md:text-4xl font-heading font-bold text-text-primary mb-6"
        />

        <p className="text-text-secondary mb-8 text-base md:text-lg">
          I&apos;m always open to new opportunities, collaborations, or just a friendly chat about tech.
          Feel free to reach out!
        </p>

        <div className="flex items-center justify-center gap-6 mb-8">
          {socialLinks.map((link) => (
            <SocialLink key={link.platform} {...link} className="w-12 h-12 text-lg" />
          ))}
        </div>

        <a
          href={`mailto:${personal.email}`}
          className={cn(
            "inline-flex items-center gap-2 px-6 py-3 rounded-lg",
            "bg-accent hover:bg-accent-hover text-white font-medium",
            "transition-colors duration-200",
            "min-h-[44px]"
          )}
        >
          Say Hello
        </a>
      </div>
    </SectionWrapper>
  );
}
