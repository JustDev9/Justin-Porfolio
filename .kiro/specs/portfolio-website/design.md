# Design Document: Portfolio Website

## Overview

This design describes a premium, highly interactive single-page developer portfolio for Justin O. Del Rosario. Built with Next.js 14 (App Router), the site goes beyond a standard portfolio by incorporating 3D elements, scroll-triggered animations, custom cursor interactions, and particle effects — inspired by top-tier developer portfolios (Pierre Nel, Jesse Martinez, Mason Wong, Yanne Sidibe).

The experience features:
- **Hanging ID Card hero** — a conference-badge-style card with lanyard that dangles on page load and transitions on scroll
- **Dark/Light mode toggle** with Tailwind's class strategy for user-controlled theme switching
- **Professional color palette** — deep navy/slate for dark mode, clean white/light gray for light mode, warm indigo accent
- **Achievements section** highlighting hackathon wins, academic awards, and extracurriculars
- **3D floating geometric shapes** in the background that react to mouse movement (React Three Fiber)
- **Custom animated cursor** that morphs when hovering interactive elements
- **GSAP-powered scroll animations** with parallax layers and text reveals
- **Smooth Lenis scrolling** for a butter-smooth feel
- **Magnetic buttons**, **3D tilt cards**, and **animated gradient blobs**
- **Loading intro animation** on first visit

The site satisfies all existing requirements while delivering a "wow factor" interactive experience. Images use a placeholder approach — swap-ready when assets arrive.

## Architecture

### High-Level Architecture

```mermaid
graph TD
    A[Next.js 14 App Router] --> B[Static Site Generation]
    B --> C[Single Page Layout]
    
    C --> D[LoadingScreen - Intro Animation]
    C --> E[CustomCursor - Global]
    C --> F[Navbar - Fixed Nav + Dark Mode Toggle]
    C --> G[HeroSection - Hanging ID Card]
    C --> H[AchievementsSection - Awards & Honors]
    C --> I[AboutSection - Parallax + Facts]
    C --> J[ProjectsSection - 3D Tilt Cards]
    C --> K[SkillsSection - Staggered Grid]
    C --> L[ContactSection - Magnetic Buttons]
    C --> M[Footer]
    
    N[ParticleGrid Background] --> C
    O[GradientBlobs Decorative] --> C
    
    P[Lenis Smooth Scroll] --> C
    Q[GSAP ScrollTrigger] --> G
    Q --> H
    Q --> I
    Q --> J
    Q --> K
    
    R[React Three Fiber] --> G
    S[Framer Motion] --> C
    T[Tailwind CSS + Dark Mode] --> C
    U[Portfolio Data Module] --> G
    U --> H
    U --> I
    U --> J
    U --> K
    U --> L
    
    V[ThemeProvider] --> C
```

### Technology Stack

| Layer | Technology | Rationale |
|-------|-----------|-----------|
| Framework | Next.js 14 (App Router) | SSG, App Router architecture, excellent DX |
| Language | TypeScript | Type safety, IDE support, error prevention |
| Styling | Tailwind CSS v3.4 | Utility-first, dark mode class strategy, responsive design |
| Theme | next-themes | Dark/light mode persistence, SSR-safe, no flash |
| Animations (declarative) | Framer Motion 11 | Component transitions, layout animations, gesture support |
| Animations (scroll/timeline) | GSAP + ScrollTrigger | Advanced scroll-triggered animations, text reveals, parallax |
| 3D Graphics | Three.js + React Three Fiber + Drei | Floating geometric shapes, 3D scene in hero background |
| Smooth Scroll | Lenis | Butter-smooth native-feel scrolling |
| Tilt Effects | react-tilt or vanilla-tilt | 3D perspective tilt on project cards |
| Icons | Lucide React + React Icons | Comprehensive icon set including brand icons |
| Deployment | Vercel | Zero-config Next.js hosting, edge CDN |

### Color Palette — Professional & Friendly

The palette is intentionally clean and corporate-friendly while remaining modern. Good contrast, readable, and not flashy — designed to impress recruiters and employers.

| Token | Dark Mode | Light Mode | Usage |
|-------|-----------|------------|-------|
| `background` | `#0f172a` (deep navy/slate) | `#ffffff` (clean white) | Page background |
| `surface` | `#1e293b` (dark slate) | `#f8fafc` (light gray) | Cards, navbar, elevated surfaces |
| `surface-alt` | `#334155` (medium slate) | `#f1f5f9` (subtle gray) | Hover states, secondary surfaces |
| `accent` | `#6366f1` (warm indigo) | `#4f46e5` (slightly deeper indigo) | Primary accent — links, buttons, highlights |
| `accent-hover` | `#818cf8` (lighter indigo) | `#4338ca` (darker indigo) | Hover/active states |
| `accent-subtle` | `rgba(99,102,241,0.1)` | `rgba(79,70,229,0.08)` | Accent backgrounds, badges |
| `text-primary` | `#f8fafc` (near-white) | `#0f172a` (deep navy) | Headings, body text |
| `text-secondary` | `#94a3b8` (cool gray) | `#64748b` (slate gray) | Subtitles, captions, muted text |
| `text-tertiary` | `#64748b` (darker gray) | `#94a3b8` (lighter gray) | Placeholders, less important |
| `border` | `#334155` (slate border) | `#e2e8f0` (light border) | Dividers, card borders |
| `success` | `#10b981` | `#059669` | Positive states |
| `warning` | `#f59e0b` | `#d97706` | Warnings |

### Rendering Strategy

The portfolio is **statically generated** — all content is known at build time. The 3D scene, animations, interactive effects, and theme toggle are client-side only (loaded via `"use client"` directives). This ensures:
- Fast initial paint (pre-rendered HTML shell)
- Progressive enhancement (content visible before JS hydration)
- No server runtime needed
- Dark/light mode persisted via `localStorage` with SSR-safe hydration (next-themes handles flash prevention)

### Project Structure

```
portfolio/
├── app/
│   ├── layout.tsx              # Root layout: fonts, metadata, ThemeProvider, Lenis
│   ├── page.tsx                # Main page composing all sections
│   └── globals.css             # Tailwind directives, CSS custom properties, cursor styles
├── components/
│   ├── layout/
│   │   ├── Navbar.tsx          # Fixed nav with active section + dark mode toggle
│   │   └── Footer.tsx          # Footer
│   ├── sections/
│   │   ├── HeroSection.tsx     # Hanging ID card + 3D background + scroll indicator
│   │   ├── AchievementsSection.tsx # Awards/honors badge grid
│   │   ├── AboutSection.tsx    # Parallax bio + key facts
│   │   ├── ProjectsSection.tsx # 3D tilt project cards grid
│   │   ├── SkillsSection.tsx   # Staggered animated skill grid
│   │   └── ContactSection.tsx  # Magnetic buttons + social links
│   ├── hero/
│   │   ├── IDCard.tsx          # The badge/ID card component
│   │   ├── Lanyard.tsx         # SVG/CSS lanyard strap + clip
│   │   └── IDCardContent.tsx   # Card inner content (photo, name, title, barcode)
│   ├── three/
│   │   ├── HeroScene.tsx       # R3F Canvas with floating shapes (background)
│   │   ├── FloatingShapes.tsx  # Icosahedron, torus, octahedron meshes
│   │   └── MouseTracker.tsx    # Lerped mouse position for 3D reactivity
│   ├── effects/
│   │   ├── CustomCursor.tsx    # Animated cursor (dot + ring)
│   │   ├── LoadingScreen.tsx   # Intro animation on first visit
│   │   ├── ParticleGrid.tsx    # Responsive particle/grid background
│   │   ├── GradientBlobs.tsx   # Animated gradient blob decorations
│   │   ├── MagneticButton.tsx  # Button that follows cursor when nearby
│   │   └── TextReveal.tsx      # GSAP letter/word staggered text animation
│   └── ui/
│       ├── ThemeToggle.tsx     # Dark/light mode toggle button
│       ├── ProjectCard.tsx     # Card with 3D tilt + hover glow
│       ├── AchievementCard.tsx # Achievement badge/card component
│       ├── SkillBadge.tsx      # Animated skill item
│       ├── SectionWrapper.tsx  # Scroll-triggered section reveal
│       ├── ScrollIndicator.tsx # Animated scroll-down prompt
│       ├── SocialLink.tsx      # Social platform link
│       └── PlaceholderImage.tsx# Gradient/pattern placeholder for images
├── providers/
│   ├── ThemeProvider.tsx        # next-themes ThemeProvider wrapper
│   ├── SmoothScrollProvider.tsx # Lenis initialization
│   └── CursorProvider.tsx       # Cursor state context
├── hooks/
│   ├── useMousePosition.ts     # Normalized mouse position hook
│   ├── useTheme.ts             # Theme state hook (wraps next-themes)
│   ├── useLenis.ts             # Lenis scroll instance hook
│   ├── useMediaQuery.ts        # Responsive breakpoint hook
│   └── useFirstVisit.ts       # Session storage check for loading screen
├── data/
│   └── portfolio-data.ts       # All portfolio content as typed constants
├── lib/
│   ├── utils.ts                # cn() helper, clamp, lerp utilities
│   └── animations.ts           # Shared GSAP/Motion animation configs
├── public/
│   └── images/                 # Placeholder directory for future images
├── tailwind.config.ts
├── next.config.js
├── tsconfig.json
└── package.json
```

## Components and Interfaces

### Component Tree

```mermaid
graph TD
    RootLayout --> ThemeProvider
    ThemeProvider --> SmoothScrollProvider
    SmoothScrollProvider --> CursorProvider
    CursorProvider --> Page
    
    Page --> LoadingScreen
    Page --> CustomCursor
    Page --> ParticleGrid
    Page --> GradientBlobs
    Page --> Navbar
    Page --> HeroSection
    Page --> AchievementsSection
    Page --> AboutSection
    Page --> ProjectsSection
    Page --> SkillsSection
    Page --> ContactSection
    Page --> Footer

    Navbar --> ThemeToggle

    HeroSection --> HeroScene
    HeroSection --> IDCard
    HeroSection --> ScrollIndicator
    IDCard --> Lanyard
    IDCard --> IDCardContent
    HeroScene --> FloatingShapes
    HeroScene --> MouseTracker
    
    AchievementsSection --> SectionWrapper
    AchievementsSection --> AchievementCard

    AboutSection --> SectionWrapper
    AboutSection --> PlaceholderImage
    
    ProjectsSection --> SectionWrapper
    ProjectsSection --> ProjectCard
    ProjectCard --> TiltWrapper
    
    SkillsSection --> SectionWrapper
    SkillsSection --> SkillBadge
    
    ContactSection --> SectionWrapper
    ContactSection --> MagneticButton
    ContactSection --> SocialLink
```

### New & Updated Component Specifications

#### 1. ThemeToggle (NEW)

```typescript
interface ThemeToggleProps {
  className?: string;
}
```

**Behavior:**
- Renders a button in the Navbar that toggles between dark and light mode
- Uses `next-themes` `useTheme()` hook for state management
- Displays a sun icon (☀️/Lucide Sun) in dark mode, moon icon (🌙/Lucide Moon) in light mode
- Smooth rotation/morph animation on toggle (Framer Motion `animate` with `rotate` + `scale`)
- Persists preference to `localStorage` via next-themes
- Respects `prefers-color-scheme` as the initial default if no stored preference
- Button has `aria-label="Toggle dark mode"` / `"Toggle light mode"` depending on current state
- Minimum tap target 44x44px on mobile

**Tailwind Dark Mode Strategy:**
- `darkMode: 'class'` in `tailwind.config.ts`
- `next-themes` adds/removes `dark` class on `<html>` element
- All color utilities use `dark:` prefix variants (e.g., `bg-white dark:bg-slate-900`)
- Transition on theme change: `transition-colors duration-300` on `<body>`

#### 2. HeroSection — Hanging ID Card (REDESIGNED)

```typescript
interface HeroSectionProps {
  personalInfo: PersonalInfo;
  imageSrc?: string;
}
```

**Behavior:**
- Full viewport height on desktop (≥1024px)
- Background layers: ParticleGrid → GradientBlobs → HeroScene (3D shapes, subtle) → ID Card (foreground)
- The centerpiece is a **hanging ID card/badge** that appears to dangle from a lanyard
- On page load: card swings in with a pendulum animation (rotateZ oscillation damping to rest)
- ScrollIndicator at bottom with continuous bounce + fade on scroll
- On scroll down: ID card translates up and scales down, eventually fading out or sliding behind the navbar

#### 3. IDCard (NEW)

```typescript
interface IDCardProps {
  name: string;
  title: string;
  imageSrc?: string;
  imageAlt: string;
}
```

**Behavior:**
- Styled as a physical conference badge / employee ID card
- Rounded corners (`rounded-2xl`), subtle box shadow, solid background (surface color)
- Dimensions: approximately 320px wide × 420px tall on desktop, scales down on mobile
- Top edge has a notch or hole where the lanyard attaches (semi-circle cutout or clip graphic)
- **Slight swing animation on load**: uses GSAP or Framer Motion keyframes — rotateZ oscillates ±3° → ±1.5° → ±0.5° → 0 over ~2s (damped pendulum)
- **Scroll behavior**: GSAP ScrollTrigger pins the card briefly, then translates it upward with scale reduction (0.6x) and opacity fade as user scrolls past 50vh
- Card casts a subtle `drop-shadow` that shifts with the swing
- Border: 1px solid border color, or a subtle gradient border in accent color

#### 4. Lanyard (NEW)

```typescript
interface LanyardProps {
  color?: string;       // Lanyard strap color (defaults to accent)
  clipStyle?: 'metal' | 'plastic';
}
```

**Behavior:**
- Visual element connecting the ID card to the top of the viewport
- Implemented as an SVG path or CSS pseudo-elements
- Consists of: a clip/hook at the top (metallic circle or alligator clip), a strap descending to the card's top notch
- The strap is a subtle gradient (accent color) ribbon, ~6-8px wide
- Strap uses a slight catenary curve (not perfectly straight) for realism
- On card swing animation, the lanyard subtly follows with a slight delay
- `aria-hidden="true"` — purely decorative
- On scroll (as card shrinks/fades), lanyard fades out in sync

#### 5. IDCardContent (NEW)

```typescript
interface IDCardContentProps {
  name: string;
  title: string;
  imageSrc?: string;
  imageAlt: string;
}
```

**Layout (top to bottom):**
1. **Photo area** — circular image (120px diameter on desktop) with 2px accent border, centered. Uses `PlaceholderImage` component with `variant: 'circle'` if no image.
2. **Name** — bold, large text (text-xl or text-2xl), centered, primary text color
3. **Title/Tagline** — smaller text (text-sm), muted/secondary text color, centered
4. **Divider** — thin horizontal line or subtle gradient separator
5. **Decorative barcode/QR element** — a stylized barcode or QR-code-like decorative graphic at the bottom. NOT functional — purely aesthetic. Could be a repeating SVG pattern or CSS-generated bars in accent-subtle color.

**Theming:**
- Card background: `surface` color
- Text: `text-primary` / `text-secondary`
- Barcode/decorative: `accent-subtle` or `border` color
- Adapts to dark/light mode automatically via Tailwind dark: variants

#### 6. AchievementsSection (NEW)

```typescript
interface AchievementsSectionProps {
  achievements: Achievement[];
}
```

**Behavior:**
- Positioned as the FIRST section after the hero (before About)
- Section heading: "Achievements & Awards" with TextReveal word-mode animation
- Displays achievements in a responsive grid: 2 columns on mobile, 3-4 on desktop
- Each achievement rendered as an `AchievementCard`
- Staggered entrance animation when section scrolls into view (100ms stagger per card)
- Cards alternate between a subtle accent-tinted background and neutral surface for visual variety

#### 7. AchievementCard (NEW)

```typescript
interface AchievementCardProps {
  icon: string;         // Lucide icon name
  title: string;        // e.g., "3rd Place - HackTheKitty"
  description: string;  // e.g., "International Hackathon (129 submissions, 118 teams, 417 participants)"
  index: number;        // For stagger delay
}
```

**Behavior:**
- Card with `surface` background, rounded corners, subtle border
- Layout: icon (left or top) + title (bold) + description (muted text)
- Icon displayed in accent color, 32-40px size
- On hover: slight elevation increase (shadow), border becomes accent color
- On hover: icon does a subtle bounce or pulse animation
- Keyboard focus shows same elevated/accent-border state (no motion for a11y)
- Cards animate in via Framer Motion with staggered `y: 20 → 0` + `opacity: 0 → 1`

### Retained Component Specifications (Updated for Theme)

#### 8. CustomCursor

```typescript
interface CursorState {
  x: number;
  y: number;
  isHovering: boolean;
  hoverType: 'default' | 'link' | 'project' | 'button' | 'text';
}
```

**Behavior:**
- Two elements: small dot (8px) + larger ring (40px), both follow mouse with different lerp speeds
- Dot follows instantly, ring trails with 0.15 delay (spring animation)
- On hover over interactive elements: ring expands to 60px, dot scales down, ring gets accent color border
- On hover over text: transforms into a text-select bar shape
- Hidden on mobile (< 768px) — uses native cursor instead
- Uses `mix-blend-mode: difference` for visibility on any background
- Colors adapt to theme: dot uses accent color in both modes

#### 9. HeroScene (3D Floating Shapes — Background)

```typescript
interface HeroSceneProps {
  mousePosition: { x: number; y: number };
}
```

**Behavior:**
- React Three Fiber `<Canvas>` with transparent background, rendered BEHIND the ID card
- 4-6 wireframe geometric shapes floating with sinusoidal motion
- Shapes rotate continuously; mouse position adds rotational offset
- Shapes use accent color (indigo) with varying opacities (0.1-0.3) for subtlety
- In light mode: shapes use slightly darker wireframe. In dark mode: lighter wireframe
- Fallback: if WebGL unavailable, hide Canvas entirely (gradient background remains)

#### 10. TextReveal (unchanged behavior)

```typescript
interface TextRevealProps {
  text: string;
  tag: 'h1' | 'h2' | 'h3' | 'p' | 'span';
  mode: 'letter' | 'word' | 'line';
  staggerDelay: number;
  duration: number;
  triggerOnScroll?: boolean;
  className?: string;
}
```

#### 11. ParticleGrid (theme-aware)

- In dark mode: light-colored particles (white/gray, low opacity)
- In light mode: dark-colored particles (slate/navy, low opacity)
- Behavior otherwise unchanged

#### 12. GradientBlobs (theme-aware)

- Dark mode: indigo + slate-blue blobs at 10-15% opacity
- Light mode: indigo + sky-blue blobs at 5-10% opacity
- Slower animation, more subtle — no electric neon colors
- `pointer-events: none`, `aria-hidden: true`

#### 13. MagneticButton, LoadingScreen, ProjectCard, SkillBadge (unchanged core behavior)

These components retain their existing behavior but update colors via Tailwind dark: variants. No structural changes needed — all colors reference theme tokens.

#### 14. Navbar (UPDATED)

```typescript
interface NavbarState {
  isMobileMenuOpen: boolean;
  activeSection: string;
  isScrolled: boolean;
}
```

**Updates:**
- Now includes `ThemeToggle` button in the right side of the navbar (before hamburger on mobile)
- Active link underline uses accent color (indigo) instead of cyan
- Backdrop blur in both modes: `bg-white/80 dark:bg-slate-900/80 backdrop-blur-md`
- Mobile menu background: `bg-white dark:bg-slate-900` (solid for readability)

### Scroll Reveal Flow (Section Order)

The scroll order after the hero ID card fades away:

1. **Achievements & Awards** — first impression of accomplishments
2. **About** — biography, key facts, personal context
3. **Projects** — technical work showcase
4. **Skills** — technology proficiency
5. **Contact** — call to action

Each section reveals with scroll-triggered GSAP animations:
- Section headings: word-by-word reveal (80ms stagger)
- Section content: fade-in + slide-up with parallax offset (500-700ms)
- Grid items (achievements, projects, skills): staggered entrance (80-100ms per item)

### Animation Strategy

| Element | Trigger | Animation | Duration | Technology |
|---------|---------|-----------|----------|-----------|
| Loading screen | First visit | Initials typewriter → split reveal | 2.5s | Framer Motion |
| ID Card swing | After loading | Pendulum oscillation (damped) | 2s | GSAP/Framer |
| ID Card on scroll | Scroll past 50vh | Translate up + scale(0.6) + fade | Scroll-linked | GSAP ScrollTrigger |
| Lanyard | With card | Follows card movement, fades | Sync with card | CSS/GSAP |
| Hero 3D shapes | Continuous | Sinusoidal float + mouse rotation | Infinite | R3F |
| Section headings | 80% in viewport | Word-by-word reveal | 800ms | GSAP ScrollTrigger |
| Section content | 25% in viewport | Fade-in + slide-up | 500-700ms | GSAP ScrollTrigger |
| Achievement cards | Parent visible | Staggered rise-in (y+opacity) | 400ms, 100ms stagger | Framer Motion |
| Skill badges | Parent visible | Staggered pop-in (scale+rotate) | 300ms, 80ms stagger | Framer Motion |
| Project cards | Parent visible | Staggered rise-in | 400ms, 100ms stagger | Framer Motion |
| Project card hover | Pointer enter | 3D tilt + glow + scale(1.02) | 200ms | react-tilt + CSS |
| Magnetic buttons | Cursor in radius | Spring translate toward cursor | Spring physics | Framer Motion |
| Gradient blobs | Continuous | Scale + translate orbit | 20-40s cycle | CSS keyframes |
| Particle grid | Scroll + mouse | Parallax shift + cursor interaction | 60fps | Canvas RAF |
| Theme toggle | Click | Icon rotation + scale bounce | 300ms | Framer Motion |
| Cursor ring | Pointer move | Spring follow + morph on hover | 150ms spring | Framer Motion |
| Scroll indicator | Page load | Bounce + fade out on scroll | 1.5s loop | CSS + Framer |

### Design Decisions

1. **Professional color palette**: Moved away from electric cyan/purple/pink to a warm indigo accent on deep navy (dark) / clean white (light). This reads as modern-yet-professional — suitable for recruiter/employer audiences while still being visually interesting.

2. **Dark mode toggle with next-themes**: Uses Tailwind's `class` strategy so all components simply add `dark:` variants. `next-themes` handles localStorage persistence, system preference detection, and prevents hydration flash. The toggle in the navbar is always accessible.

3. **Hanging ID Card hero**: Creates a unique, memorable first impression without being unprofessional. The conference-badge metaphor communicates "developer" and "professional" simultaneously. The swing animation adds personality, and the scroll-away transition keeps the flow smooth.

4. **Achievements before About**: Placing achievements first capitalizes on the "just scrolled past the cool ID card" moment to immediately show credibility (hackathon wins, academic honors) before diving into the personal story.

5. **GSAP + Framer Motion coexistence**: Framer handles React component animations (enter/exit, gestures, layout). GSAP handles scroll-triggered timeline animations, text splits, and the ID card scroll behavior. No conflicts.

6. **Performance budget**: 3D scene limited to wireframe materials (no textures), max 6 geometries. ParticleGrid uses canvas (not DOM particles). All heavy effects are client-only with dynamic imports.

7. **Placeholder-first images**: `PlaceholderImage` component ensures the site looks complete even without final photography.

8. **Progressive enhancement**: Site is fully functional without JS. Animations, 3D, cursor, and theme toggle layer on after hydration. `prefers-reduced-motion` disables all animations.

9. **Mobile considerations**: CustomCursor hidden on touch. 3D scene uses lower resolution. Particle density reduced. Magnetic buttons disabled. Tilt effects disabled. ID card swing animation shorter/simpler.

## Data Models

### Portfolio Data Schema

All portfolio content is defined in a single typed data module (`data/portfolio-data.ts`).

```typescript
// data/portfolio-data.ts

export interface PersonalInfo {
  fullName: string;
  location: string;
  phone: string;
  email: string;
  linkedIn: string;
  github: string;
  dateOfBirth: string;
  tagline: string;            // Max 100 characters
  bio: string;                // 50-200 words
}

export interface Education {
  institution: string;
  degree: string;
  period: string;
  highlights: string[];
}

export interface Achievement {
  icon: string;               // Lucide icon name (e.g., "trophy", "award", "star")
  title: string;              // Short title (e.g., "3rd Place - HackTheKitty")
  description: string;        // Brief context (e.g., "International Hackathon...")
  category: 'competition' | 'academic' | 'leadership' | 'award';
}

export interface Project {
  title: string;
  description: string;        // Max 150 characters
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
  iconKey: string;            // Maps to icon component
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
  defaultMode: 'dark' | 'light' | 'system';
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
```

### Data Population

```typescript
export const portfolioData: PortfolioData = {
  personal: {
    fullName: "Justin O. Del Rosario",
    location: "Olongapo City, Zambales, Philippines",
    phone: "0926 116 2058",
    email: "justin.delrosario.dev@gmail.com",
    linkedIn: "https://www.linkedin.com/in/justin-del-rosario-103a17427/",
    github: "https://github.com/JustDev9",
    dateOfBirth: "October 10, 2005",
    tagline: "Full Stack Developer | Building Software That Entertains & Helps People",
    bio: "..." // 50-200 word biography
  },
  education: [
    {
      institution: "Gordon College",
      degree: "BSIT",
      period: "2023–Expected July 2027",
      highlights: ["GPA: 1.3", "Dean's Lister"]
    },
    {
      institution: "Columban College Asinan Campus",
      degree: "TVL ICT",
      period: "2022–2023",
      highlights: ["Valedictorian", "Top 1 TVL Strand", "Merit Awardee"]
    }
  ],
  achievements: [
    {
      icon: "trophy",
      title: "3rd Place - HackTheKitty International Hackathon",
      description: "129 submissions, 118 teams, 417 participants worldwide",
      category: "competition"
    },
    {
      icon: "graduation-cap",
      title: "Dean's Lister",
      description: "GPA: 1.3 — Gordon College BSIT",
      category: "academic"
    },
    {
      icon: "award",
      title: "Valedictorian",
      description: "Senior High School — Columban College Asinan Campus",
      category: "academic"
    },
    {
      icon: "star",
      title: "Top 1 TVL Strand",
      description: "Highest ranking in TVL-ICT track",
      category: "academic"
    },
    {
      icon: "medal",
      title: "Merit Awardee",
      description: "Academic excellence recognition",
      category: "award"
    },
    {
      icon: "video",
      title: "Video Editing Award",
      description: "Creative media production recognition",
      category: "award"
    },
    {
      icon: "newspaper",
      title: "Division & Regional School Press Conference",
      description: "Representative for journalism and media",
      category: "leadership"
    },
    {
      icon: "users",
      title: "ELITES 2nd & 3rd Year Representative",
      description: "Student leadership organization representative",
      category: "leadership"
    }
  ],
  projects: [
    {
      title: "Meowderer",
      description: "HackTheKitty Hackathon 3rd place entry - a web application built as a PWA",
      role: "Frontend Developer",
      technologies: ["React", "Next.js", "Supabase", "PWA"],
      sourceUrl: "https://github.com/JustDev9",
      demoUrl: "https://meowderer.vercel.app/home"
    },
    {
      title: "Sandyfeet Reserve",
      description: "Full stack camp reservation and event booking system — capstone project",
      role: "Full Stack Developer",
      technologies: ["PHP", "MySQL", "HTML", "CSS", "JavaScript"],
      sourceUrl: "https://github.com/JustDev9"
    },
    {
      title: "Confidential NDA Project",
      description: "Software development project under non-disclosure agreement",
      role: "Software Developer",
      technologies: ["NDA"],
      sourceUrl: "https://github.com/JustDev9"
    }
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
        { name: "SQL", iconKey: "sql" }
      ]
    },
    {
      name: "Frameworks & Libraries",
      skills: [
        { name: "React", iconKey: "react" },
        { name: "Next.js", iconKey: "nextjs" },
        { name: "Vue.js", iconKey: "vuejs" }
      ]
    },
    {
      name: "Tools & Platforms",
      skills: [
        { name: "Git", iconKey: "git" },
        { name: "GitHub", iconKey: "github" },
        { name: "VS Code", iconKey: "vscode" },
        { name: "Figma", iconKey: "figma" },
        { name: "Supabase", iconKey: "supabase" },
        { name: "MySQL", iconKey: "mysql" }
      ]
    }
  ],
  certifications: [
    { title: "CCNA: Introduction to Networks", provider: "Cisco", hours: 70 },
    { title: "Networking Devices and Initial Configuration", provider: "Cisco", hours: 22 },
    { title: "Endpoint Security", provider: "Cisco", hours: 27 },
    { title: "Computer Hardware Basics", provider: "Cisco", hours: 6 },
    { title: "UI/UX Design with Figma", provider: "Udemy", hours: 16.5 }
  ],
  keyFacts: [
    { label: "Location", value: "Olongapo City, Philippines", icon: "map-pin" },
    { label: "Education", value: "BSIT @ Gordon College", icon: "graduation-cap" },
    { label: "Focus", value: "Full Stack Web Development", icon: "code" },
    { label: "Achievement", value: "3rd Place - HackTheKitty Intl.", icon: "trophy" }
  ],
  socialLinks: [
    { platform: "GitHub", url: "https://github.com/JustDev9", iconKey: "github", isEmail: false },
    { platform: "LinkedIn", url: "https://www.linkedin.com/in/justin-del-rosario-103a17427/", iconKey: "linkedin", isEmail: false },
    { platform: "Email", url: "mailto:justin.delrosario.dev@gmail.com", iconKey: "mail", isEmail: true }
  ],
  themeConfig: {
    defaultMode: "system",
    storageKey: "portfolio-theme",
    transitionDuration: 300
  }
};
```

### Theme Configuration

```typescript
// tailwind.config.ts
import type { Config } from 'tailwindcss';

const config: Config = {
  darkMode: 'class',
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        background: {
          DEFAULT: '#ffffff',          // Light mode
          dark: '#0f172a',            // Dark mode (deep navy/slate-900)
        },
        surface: {
          DEFAULT: '#f8fafc',          // Light mode (slate-50)
          dark: '#1e293b',            // Dark mode (slate-800)
        },
        'surface-alt': {
          DEFAULT: '#f1f5f9',          // Light mode (slate-100)
          dark: '#334155',            // Dark mode (slate-700)
        },
        accent: {
          DEFAULT: '#4f46e5',          // Light mode (indigo-600)
          dark: '#6366f1',            // Dark mode (indigo-500)
          hover: '#4338ca',           // Light hover (indigo-700)
          'hover-dark': '#818cf8',    // Dark hover (indigo-400)
          subtle: 'rgba(79,70,229,0.08)',
          'subtle-dark': 'rgba(99,102,241,0.1)',
        },
        text: {
          primary: {
            DEFAULT: '#0f172a',        // Light mode (slate-900)
            dark: '#f8fafc',          // Dark mode (slate-50)
          },
          secondary: {
            DEFAULT: '#64748b',        // Light mode (slate-500)
            dark: '#94a3b8',          // Dark mode (slate-400)
          },
          tertiary: {
            DEFAULT: '#94a3b8',        // Light mode (slate-400)
            dark: '#64748b',          // Dark mode (slate-500)
          },
        },
        border: {
          DEFAULT: '#e2e8f0',          // Light mode (slate-200)
          dark: '#334155',            // Dark mode (slate-700)
        },
      },
      fontFamily: {
        heading: ['Space Grotesk', 'sans-serif'],
        body: ['Inter', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
      },
      keyframes: {
        swing: {
          '0%': { transform: 'rotateZ(3deg)' },
          '20%': { transform: 'rotateZ(-2deg)' },
          '40%': { transform: 'rotateZ(1.5deg)' },
          '60%': { transform: 'rotateZ(-1deg)' },
          '80%': { transform: 'rotateZ(0.5deg)' },
          '100%': { transform: 'rotateZ(0deg)' },
        },
      },
      animation: {
        swing: 'swing 2s ease-out forwards',
      },
    },
  },
  plugins: [],
};

export default config;
```

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Portfolio text content constraints

*For any* valid `PortfolioData` object, the tagline field SHALL be at most 100 characters, the biography field SHALL contain between 50 and 200 words (whitespace-separated), and every image alt text string SHALL be between 1 and 150 characters inclusive.

**Validates: Requirements 1.2, 3.1, 9.2**

### Property 2: Navigation links map to sections

*For any* valid set of section IDs defined in the portfolio configuration (including the new Achievements section), the navigation link generator SHALL produce exactly one link per section ID, and every generated link SHALL correspond to a defined section.

**Validates: Requirements 2.2**

### Property 3: Key facts structural validity

*For any* valid portfolio configuration, the key facts array SHALL contain at least 3 items, and each item SHALL have a non-empty label string and a non-empty value string.

**Validates: Requirements 3.3**

### Property 4: Project data validity

*For any* valid portfolio configuration, the projects array SHALL contain between 3 and 12 projects inclusive, each project SHALL have a non-empty title, a description of at most 150 characters, a non-empty technologies array, and a non-empty sourceUrl.

**Validates: Requirements 4.1, 4.2, 4.4**

### Property 5: Skill data validity

*For any* valid portfolio configuration, there SHALL be at least 2 skill categories each with a non-empty name, and each category SHALL contain at least 2 skills where every skill has a non-empty name and a non-empty iconKey.

**Validates: Requirements 5.1, 5.2**

### Property 6: Social link href generation

*For any* social link entry, if `isEmail` is true then the generated href SHALL start with `mailto:` followed by a non-empty email string; if `isEmail` is false then the generated href SHALL be a valid URL starting with `https://`. The social links array SHALL include at least entries for GitHub and LinkedIn platforms. All generated links SHALL have a non-empty platform name.

**Validates: Requirements 6.1, 6.2, 6.5**

### Property 7: Portfolio data serialization round-trip

*For any* valid `PortfolioData` object (including achievements and themeConfig), serializing to JSON via `JSON.stringify` and deserializing via `JSON.parse` SHALL produce an object deeply equal to the original.

**Validates: Requirements 4.1, 5.1, 3.3**

### Property 8: Achievement data validity

*For any* valid portfolio configuration, the achievements array SHALL contain at least 1 achievement, and each achievement SHALL have a non-empty icon string, a non-empty title string, a non-empty description string, and a category value that is one of 'competition', 'academic', 'leadership', or 'award'.

**Validates: Requirements 3.3**

### Property 9: Theme configuration validity

*For any* valid `ThemeConfig` object, the `defaultMode` SHALL be one of 'dark', 'light', or 'system'; the `storageKey` SHALL be a non-empty string; and the `transitionDuration` SHALL be a non-negative number.

**Validates: Requirements 7.1**

## Error Handling

### Image Loading Failures

| Image | Fallback Strategy |
|-------|------------------|
| ID Card photo | Animated gradient placeholder via `PlaceholderImage` with `variant: 'circle'`; shows "JDR" initials |
| About section avatar | CSS-generated initials avatar ("JDR") with decorative gradient background |
| Skill icons | Hide icon element, display text label only with accent-colored underline |
| Project thumbnails (future) | Geometric SVG pattern placeholder matching accent color |

Implementation: `PlaceholderImage` component wraps all images. Uses `onError` + `onLoad` states to manage transitions. Placeholder renders immediately, actual image fades in on load.

### 3D / WebGL Failures

| Scenario | Fallback |
|----------|----------|
| WebGL not supported | Hide `<Canvas>` entirely; CSS gradient + GradientBlobs fill hero background |
| GPU performance too low | `<AdaptiveDpr>` automatically reduces resolution; if still laggy, disable 3D after 5 dropped frames |
| Three.js fails to load | Dynamic import error boundary catches failure; static gradient background shown |

Implementation: Wrap HeroScene in React error boundary. Use `<Canvas fallback={null}>` from R3F.

### Theme Toggle Edge Cases

| Scenario | Handling |
|----------|----------|
| localStorage unavailable | Fall back to system preference via `prefers-color-scheme` media query |
| Theme flash on load | `next-themes` injects a blocking script in `<head>` to set class before paint |
| JavaScript disabled | Site renders in light mode (default HTML), all content visible |
| Invalid stored value | `next-themes` defaults to system preference |

### Animation Graceful Degradation

- `prefers-reduced-motion`: All animations disabled via Tailwind `motion-reduce:` variant + GSAP `matchMedia`
- JavaScript disabled: Content renders immediately (base CSS state is fully visible, no `opacity: 0` defaults)
- GSAP fails to load: Framer Motion handles basic entrance animations as backup
- Lenis fails: Browser native smooth scroll (`scroll-behavior: smooth`) as CSS fallback
- ID card swing animation: falls back to static centered card if animation library fails

### Custom Cursor Fallback

- Touch devices (< 768px or touch capability detected): CustomCursor component unmounts entirely, native cursor used
- If cursor element fails to render: native cursor remains functional

### External Link Handling

- All external links: `target="_blank"` + `rel="noopener noreferrer"`
- URLs hardcoded in data module, verified at build time

### Font Loading

- System font stack as fallback
- `font-display: swap` to prevent invisible text
- Google Fonts loaded via `next/font` for optimized delivery with automatic subsetting

### Loading Screen Edge Cases

- `sessionStorage` unavailable: Skip loading screen, show content immediately
- User navigates away during loading: `useEffect` cleanup cancels animations
- Loading screen respects `prefers-reduced-motion`: Instantly shows content without animation

### ID Card Scroll Behavior Edge Cases

- Very short viewport (< 500px height): Reduce card dimensions, skip pinning
- User scrolls very quickly: GSAP scrub handles gracefully (no jarring jumps)
- Resize during scroll: ScrollTrigger `invalidateOnRefresh: true` recalculates positions

## Testing Strategy

### Unit Tests (Vitest)

- **Data validation**: Verify portfolio data conforms to TypeScript interfaces and business constraints (description lengths, minimum counts, required fields, achievement categories, theme config)
- **Component rendering**: Test that each section component renders expected elements given props (headings, links, images, alt text)
- **IDCard**: Test renders name, title, image placeholder, decorative barcode element
- **AchievementCard**: Test renders icon, title, description; test all 4 category variants
- **ThemeToggle**: Test renders correct icon for current theme, calls toggle on click, has correct aria-label
- **PlaceholderImage**: Test fallback states — gradient, initials, pattern variants
- **Utility functions**: Test `cn()` helper, `lerp()`, `clamp()`, animation config generators
- **Link generation**: Verify href format (mailto: vs https://), target attributes
- **Accessibility**: Verify alt text presence, semantic elements, ARIA attributes, focus management

### Property-Based Tests (fast-check + Vitest)

Property-based testing applies to the data validation and transformation layer:

- **Library**: `fast-check` with Vitest as test runner
- **Minimum iterations**: 100 per property
- **Focus areas**: Data model constraints, link generation logic, data serialization, achievement validation, theme config validation
- **Implementation**: Each correctness property maps to exactly one property-based test

Each property test will reference its design document property with a comment tag:
- Tag format: **Feature: portfolio-website, Property {number}: {property_text}**

Property tests to implement:
1. Portfolio text content constraints (tagline ≤100, bio 50-200 words, alt text 1-150 chars)
2. Navigation links 1:1 mapping with sections (now including Achievements)
3. Key facts structural validity (≥3 items, non-empty label + value)
4. Project data validity (count 3-12, description ≤150, required fields non-empty)
5. Skill data validity (≥2 categories, ≥2 skills per category, non-empty name + iconKey)
6. Social link href generation (mailto: vs https://, required platforms present)
7. Portfolio data JSON round-trip serialization (including achievements + themeConfig)
8. Achievement data validity (≥1 achievement, non-empty fields, valid category enum)
9. Theme configuration validity (valid defaultMode enum, non-empty storageKey, non-negative duration)

### Integration / E2E Tests (Playwright)

- **Navigation**: Verify smooth scroll, active state highlighting, hamburger toggle
- **Dark mode toggle**: Verify toggle switches theme class on html, persists across reload, respects system preference on first visit
- **ID Card hero**: Verify card renders centered, swing animation plays, scroll behavior triggers translate/fade
- **Achievements section**: Verify all achievement cards render, staggered animation fires on scroll
- **Responsive layout**: Test breakpoints at 320px, 768px, 1024px, 1440px
- **3D scene**: Verify canvas renders on capable browsers, fallback on incapable
- **Animations**: Verify scroll-triggered animations fire at correct thresholds
- **Loading screen**: Verify shows once per session, skippable
- **Accessibility**: axe-core automated checks, keyboard navigation flow, focus indicators, no focus traps
- **Performance**: Lighthouse CI for load time (<3s), LCP, CLS metrics

### Visual Regression Tests

- **Snapshots**: Screenshot comparison at key breakpoints (320, 768, 1024, 1440px)
- **Both themes**: Screenshots in dark mode AND light mode at each breakpoint
- **ID Card states**: Card at rest, mid-swing (if capturable), scrolled-away state
- **Achievement cards**: Grid layout at various breakpoints
- **Animation states**: Before/after scroll-triggered animations
- **Placeholder states**: Screenshot with all images in placeholder mode

### Test Configuration

```
tests/
├── unit/
│   ├── data.test.ts                      # Portfolio data validation
│   ├── components/
│   │   ├── IDCard.test.tsx
│   │   ├── AchievementCard.test.tsx
│   │   ├── ThemeToggle.test.tsx
│   │   ├── PlaceholderImage.test.tsx
│   │   ├── MagneticButton.test.tsx
│   │   └── ...
│   └── utils.test.ts                     # Utility functions
├── property/
│   └── portfolio-data.property.test.ts   # PBT for all 9 properties
└── e2e/
    ├── navigation.spec.ts
    ├── dark-mode.spec.ts
    ├── hero-id-card.spec.ts
    ├── achievements.spec.ts
    ├── responsive.spec.ts
    ├── animations.spec.ts
    ├── loading-screen.spec.ts
    └── accessibility.spec.ts
```

### Accessibility Testing Approach

- Automated: axe-core integration in Playwright tests
- Custom cursor does not interfere with native focus management
- ThemeToggle has proper `aria-label` that updates with current state
- All animated elements have `aria-hidden: true` when purely decorative (GradientBlobs, ParticleGrid, 3D scene, Lanyard, barcode decoration)
- ID Card content is accessible (name in H1, image has alt text)
- Achievement cards are semantic (heading + description structure)
- Loading screen manages focus correctly (traps during animation, releases on complete)
- Dark mode maintains WCAG 4.5:1 contrast in both themes (verified via color palette selection)
- `prefers-reduced-motion` fully respected across GSAP, Framer Motion, CSS animations, and Lenis
- WCAG 2.1 AA compliance target (note: full WCAG validation requires manual testing with assistive technologies and expert accessibility review)
