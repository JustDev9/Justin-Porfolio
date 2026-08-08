# Implementation Plan: Portfolio Website

## Overview

Build a premium, interactive single-page developer portfolio for Justin O. Del Rosario using Next.js 14 (App Router), TypeScript, Tailwind CSS, React Three Fiber, GSAP, Framer Motion, and Lenis. The site features a hanging ID card hero, dark/light mode toggle, 3D floating shapes, scroll-triggered animations, and a professional indigo color palette.

## Tasks

- [x] 1. Project initialization and core infrastructure
  - [x] 1.1 Initialize Next.js 14 project with TypeScript, Tailwind CSS, and install all dependencies
    - Run `npx create-next-app@14` with App Router, TypeScript, Tailwind CSS, ESLint
    - Install dependencies: `framer-motion`, `gsap`, `@studio-freight/lenis`, `next-themes`, `three`, `@react-three/fiber`, `@react-three/drei`, `react-tilt`, `lucide-react`, `react-icons`
    - Install dev dependencies: `vitest`, `@testing-library/react`, `@testing-library/jest-dom`, `fast-check`, `jsdom`
    - _Requirements: 7.1, 8.1, 9.1_

  - [x] 1.2 Configure Tailwind CSS with custom theme, colors, fonts, and dark mode
    - Set `darkMode: 'class'` in `tailwind.config.ts`
    - Add full color palette (background, surface, surface-alt, accent, text-primary, text-secondary, border tokens)
    - Add font families: Space Grotesk (headings), Inter (body), JetBrains Mono (mono)
    - Add custom keyframes for swing animation
    - Configure `next/font` for Google Fonts in layout
    - _Requirements: 7.1, 7.2, 7.4_

  - [x] 1.3 Create global CSS with Tailwind directives, CSS custom properties, and base styles
    - Add Tailwind directives (`@tailwind base`, `components`, `utilities`)
    - Set body transition for theme switching: `transition-colors duration-300`
    - Add cursor-related global styles
    - Ensure `scroll-behavior: smooth` as CSS fallback
    - Set base font sizes (minimum 16px body text)
    - _Requirements: 7.1, 7.4, 8.3_

  - [x] 1.4 Create the portfolio data module with typed constants
    - Create `data/portfolio-data.ts` with all TypeScript interfaces (`PersonalInfo`, `Education`, `Achievement`, `Project`, `SkillCategory`, `Skill`, `Certification`, `KeyFact`, `SocialLinkData`, `ThemeConfig`, `PortfolioData`)
    - Populate with Justin's actual data (personal info, education, achievements, projects, skills, certifications, key facts, social links, theme config)
    - _Requirements: 1.1, 1.2, 3.1, 3.3, 4.1, 4.2, 4.4, 5.1, 5.2, 6.1, 6.2_

  - [x] 1.5 Create utility library (`lib/utils.ts` and `lib/animations.ts`)
    - Implement `cn()` helper (classnames merge with tailwind-merge)
    - Implement `lerp()`, `clamp()` math utilities
    - Create shared GSAP/Motion animation configs (durations, easings, stagger values)
    - _Requirements: 7.3_

- [x] 2. Providers and layout setup
  - [x] 2.1 Create ThemeProvider wrapper using next-themes
    - Create `providers/ThemeProvider.tsx` wrapping `next-themes` `ThemeProvider`
    - Configure with `attribute="class"`, `defaultTheme="system"`, `storageKey="portfolio-theme"`
    - Ensure SSR-safe hydration (no flash)
    - _Requirements: 7.1_

  - [x] 2.2 Create SmoothScrollProvider with Lenis
    - Create `providers/SmoothScrollProvider.tsx` that initializes Lenis
    - Create `hooks/useLenis.ts` for scroll instance access
    - Set up RAF loop for Lenis updates
    - Fall back to native smooth scroll if Lenis fails
    - _Requirements: 2.3_

  - [x] 2.3 Create CursorProvider for global cursor state
    - Create `providers/CursorProvider.tsx` with context for cursor position and hover state
    - Create `hooks/useMousePosition.ts` for normalized mouse position
    - _Requirements: 7.5_

  - [x] 2.4 Create root layout (`app/layout.tsx`) with providers, fonts, and metadata
    - Import and configure Next.js fonts (Space Grotesk, Inter, JetBrains Mono)
    - Set up metadata (title, description, Open Graph)
    - Nest providers: ThemeProvider → SmoothScrollProvider → CursorProvider → children
    - Add `suppressHydrationWarning` to html element for next-themes
    - _Requirements: 9.3_

  - [x] 2.5 Create custom hooks (`useMediaQuery.ts`, `useFirstVisit.ts`, `useTheme.ts`)
    - `useMediaQuery`: responsive breakpoint detection hook
    - `useFirstVisit`: sessionStorage check for loading screen display
    - `useTheme`: wraps next-themes `useTheme()` for simpler interface
    - _Requirements: 8.1, 8.4_

- [ ] 3. Checkpoint - Verify project builds and providers render
  - Ensure all tests pass, ask the user if questions arise.

- [x] 4. UI building blocks and shared components
  - [x] 4.1 Create PlaceholderImage component
    - Support variants: 'circle' (for ID card/about), 'square' (for project cards), 'pattern' (for backgrounds)
    - Render animated gradient placeholder with initials ("JDR")
    - Handle `onError`/`onLoad` state transitions for progressive image loading
    - Include proper alt text (1-150 characters)
    - _Requirements: 1.6, 3.4, 9.2_

  - [x] 4.2 Create SectionWrapper component for scroll-triggered reveals
    - Wrap sections with GSAP ScrollTrigger (trigger at 25% viewport entry)
    - Animate children with fade-in + slide-up (300-800ms duration)
    - Respect `prefers-reduced-motion` (disable animations)
    - Add `aria-hidden` where appropriate for decorative elements
    - _Requirements: 7.3, 9.5_

  - [x] 4.3 Create TextReveal component for animated headings
    - Support modes: 'letter', 'word', 'line'
    - GSAP-powered staggered reveal on scroll trigger
    - Configurable stagger delay (default 80ms for words)
    - Respect `prefers-reduced-motion`
    - _Requirements: 7.3_

  - [x] 4.4 Create ThemeToggle component
    - Toggle button with Sun/Moon Lucide icons
    - Framer Motion rotation + scale animation on toggle
    - Correct `aria-label` for current state ("Toggle dark mode" / "Toggle light mode")
    - Minimum 44x44px tap target
    - _Requirements: 7.1, 8.4, 9.5_

  - [x] 4.5 Create ScrollIndicator component
    - Animated downward chevron/arrow at bottom of hero
    - Continuous bounce animation (CSS or Framer Motion)
    - Fades out on scroll
    - _Requirements: 1.5_

  - [x] 4.6 Create MagneticButton component
    - Button that translates toward cursor when pointer is within proximity radius
    - Spring physics via Framer Motion
    - Disabled on touch devices / mobile (< 768px)
    - _Requirements: 6.1, 7.5_

  - [x] 4.7 Create SocialLink component
    - Renders platform icon + link
    - `target="_blank"` + `rel="noopener noreferrer"` for external links
    - Mailto handling for email links
    - Minimum 24x24px icon size, 44x44px tap target
    - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.5, 8.4_

- [x] 5. Effects and decorative components
  - [x] 5.1 Create CustomCursor component
    - Two elements: small dot (8px) + ring (40px) following mouse with different lerp speeds
    - Ring expands on hover over interactive elements, dot scales down
    - Morph to text-select bar on text hover
    - Hidden on mobile (< 768px) and touch devices
    - `mix-blend-mode: difference` for visibility
    - _Requirements: 7.5_

  - [x] 5.2 Create LoadingScreen component
    - Plays only on first visit (sessionStorage check)
    - Initials typewriter animation → split reveal → fade out (2.5s total)
    - Respects `prefers-reduced-motion` (instant show of content)
    - Manages focus: traps during animation, releases on complete
    - _Requirements: 7.3, 9.5_

  - [x] 5.3 Create ParticleGrid background component
    - Canvas-based responsive particle/grid pattern
    - Theme-aware: light particles in dark mode, dark particles in light mode
    - Mouse interaction and parallax shift on scroll
    - Reduced density on mobile; `pointer-events: none`, `aria-hidden: true`
    - _Requirements: 7.5_

  - [x] 5.4 Create GradientBlobs decorative component
    - Animated gradient blobs with slow orbit (20-40s CSS keyframe cycles)
    - Dark mode: indigo + slate-blue at 10-15% opacity; Light mode: at 5-10% opacity
    - `pointer-events: none`, `aria-hidden: true`
    - _Requirements: 7.5_

- [x] 6. 3D scene components (React Three Fiber)
  - [x] 6.1 Create HeroScene with floating geometric shapes
    - R3F `<Canvas>` with transparent background, positioned behind ID card
    - Create `FloatingShapes.tsx`: 4-6 wireframe geometries (icosahedron, torus, octahedron) with sinusoidal float motion
    - Create `MouseTracker.tsx`: lerped mouse position for 3D reactivity
    - Shapes use accent color (indigo) with varying opacities (0.1-0.3)
    - Theme-aware wireframe color (lighter in dark, darker in light)
    - Wrap in error boundary; fallback to gradient background if WebGL unavailable
    - Dynamic import for code splitting
    - _Requirements: 7.5, 9.1_

- [x] 7. Hero section with hanging ID card
  - [x] 7.1 Create IDCardContent component
    - Layout: circular photo area (120px, PlaceholderImage) → name (bold, text-2xl) → title/tagline → divider → decorative barcode SVG
    - Theme-aware colors via dark: variants
    - Decorative barcode is `aria-hidden: true`
    - _Requirements: 1.1, 1.2, 1.3, 1.6, 9.2_

  - [x] 7.2 Create Lanyard component
    - SVG path with catenary curve connecting top of viewport to card
    - Accent color gradient ribbon (6-8px wide)
    - Subtle follow delay on card swing
    - `aria-hidden: true` (purely decorative)
    - Fades with card on scroll
    - _Requirements: 7.5_

  - [x] 7.3 Create IDCard component with swing animation
    - Conference badge styling: rounded-2xl, box shadow, surface background, notch at top
    - Dimensions: ~320px × 420px desktop, scales on mobile
    - Damped pendulum swing animation on load (rotateZ ±3° → 0° over 2s)
    - GSAP ScrollTrigger: pin briefly → translate up + scale(0.6) + opacity fade past 50vh
    - Drop-shadow shifts with swing
    - _Requirements: 1.1, 1.3, 1.4, 7.3_

  - [x] 7.4 Create HeroSection composing IDCard, Lanyard, HeroScene, and ScrollIndicator
    - Full viewport height on desktop (≥1024px)
    - Layer ordering: ParticleGrid → GradientBlobs → HeroScene → IDCard (foreground)
    - H1 heading with Justin's full name (largest text element in section)
    - Personal image rendered at minimum 150x150px
    - ScrollIndicator at bottom with bounce animation
    - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 1.6_

- [ ] 8. Checkpoint - Verify hero section renders correctly
  - Ensure all tests pass, ask the user if questions arise.

- [x] 9. Navigation bar
  - [x] 9.1 Create Navbar component with active section tracking and ThemeToggle
    - Fixed at top, above all content (z-index)
    - Links to: Hero, Achievements, About, Projects, Skills, Contact
    - Active section highlighting based on scroll position (IntersectionObserver or ScrollTrigger)
    - ThemeToggle positioned right side (before hamburger on mobile)
    - Backdrop blur: `bg-white/80 dark:bg-slate-900/80 backdrop-blur-md`
    - Hamburger menu on < 768px: toggles vertical link list
    - Smooth scroll on link click (300-800ms)
    - Close mobile menu on link click or second hamburger click
    - Visible focus indicators (2px outline, 3:1 contrast ratio)
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 2.7, 2.8, 8.4, 9.5, 9.6_

- [ ] 10. Content sections
  - [-] 10.1 Create AchievementCard component
    - Card with surface background, rounded corners, border
    - Layout: icon (accent color, 32-40px) + title (bold) + description (muted)
    - Hover: elevation increase, border becomes accent
    - Keyboard focus: same visual as hover (no motion)
    - Staggered entrance animation via Framer Motion (y:20→0 + opacity)
    - _Requirements: 3.3, 4.6, 4.7, 9.5_

  - [ ] 10.2 Create AchievementsSection (first section after hero)
    - Section heading: "Achievements & Awards" with TextReveal word-mode animation
    - Responsive grid: 2 columns mobile, 3-4 columns desktop
    - Staggered entrance (100ms per card)
    - Wrapped in SectionWrapper for scroll-triggered reveal
    - _Requirements: 3.3, 7.3, 8.1_

  - [-] 10.3 Create AboutSection with parallax and key facts
    - Biography paragraph (50-200 words) from portfolio data
    - Secondary image/avatar (≥100x100px) with PlaceholderImage fallback
    - At least 3 key facts displayed as distinct labeled items with visible separation
    - Wrapped in SectionWrapper
    - _Requirements: 3.1, 3.2, 3.3, 3.4_

  - [-] 10.4 Create ProjectCard component with 3D tilt effect
    - Display: title, description (≤150 chars), technologies as labels
    - Source code link (always present), optional demo link
    - Links open in new tab with `rel="noopener noreferrer"`
    - 3D tilt on hover via react-tilt, glow + scale(1.02)
    - Same visual effect on keyboard focus
    - Tilt disabled on mobile/touch
    - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 4.7_

  - [ ] 10.5 Create ProjectsSection with responsive grid
    - Display 3-12 project cards in responsive grid
    - Staggered entrance animation (100ms per card)
    - Wrapped in SectionWrapper
    - _Requirements: 4.1, 4.6, 8.1, 8.2_

  - [-] 10.6 Create SkillBadge component
    - Icon/logo + text label for each skill
    - Fallback if icon fails: display text label only
    - Staggered pop-in animation (scale + rotate, 300ms, 80ms stagger)
    - _Requirements: 5.2, 5.4_

  - [ ] 10.7 Create SkillsSection with categorized grid
    - Display skills grouped into named categories (≥2 categories)
    - At least 2 skills per category
    - Staggered entrance when 25% enters viewport (≤200ms delay, ≤500ms per item)
    - Wrapped in SectionWrapper
    - _Requirements: 5.1, 5.2, 5.3, 8.1, 8.2_

  - [ ] 10.8 Create ContactSection with magnetic buttons and social links
    - Social links: GitHub, LinkedIn (minimum), email (mailto link)
    - Platform brand icons at ≥24x24px
    - Email link triggers default mail client
    - MagneticButton for CTA elements
    - Links open in new tabs
    - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.5_

  - [-] 10.9 Create Footer component
    - Simple footer with copyright and optional links
    - Semantic `<footer>` element
    - _Requirements: 9.3_

- [ ] 11. Main page composition and final wiring
  - [ ] 11.1 Create the main page (`app/page.tsx`) composing all sections
    - Import and render all sections in correct order: LoadingScreen → CustomCursor → ParticleGrid → GradientBlobs → Navbar → HeroSection → AchievementsSection → AboutSection → ProjectsSection → SkillsSection → ContactSection → Footer
    - Pass portfolio data to each section
    - Use semantic HTML: `<main>`, `<section>` elements with IDs for navigation
    - Ensure logical focus order (top to bottom)
    - _Requirements: 1.1, 2.2, 7.3, 9.3, 9.6, 9.7_

  - [ ] 11.2 Implement responsive layout breakpoints
    - < 768px: single-column, hamburger nav, reduced effects
    - 768-1024px: two-column grids for Projects and Skills
    - ≥ 1024px: full layout with all effects
    - Ensure no horizontal scrolling from 320px width and above
    - All images/media fit within parent containers
    - _Requirements: 8.1, 8.2, 8.3, 8.4, 8.5_

  - [ ] 11.3 Implement accessibility compliance
    - Verify all images have alt text (1-150 chars)
    - Ensure 4.5:1 contrast for body text, 3:1 for headings and interactive labels
    - Visible focus indicators (2px outline, 3:1 contrast) on all interactive elements
    - Logical focus order matching visual layout
    - No focus traps (except loading screen during animation)
    - `prefers-reduced-motion` disables all animations globally
    - _Requirements: 9.2, 9.4, 9.5, 9.6, 9.7_

- [ ] 12. Checkpoint - Full site renders and is navigable
  - Ensure all tests pass, ask the user if questions arise.

- [ ] 13. Data validation and property-based tests
  - [ ]* 13.1 Write property test for portfolio text content constraints
    - **Property 1: Portfolio text content constraints**
    - Test: tagline ≤100 chars, bio 50-200 words, alt text 1-150 chars
    - **Validates: Requirements 1.2, 3.1, 9.2**

  - [ ]* 13.2 Write property test for navigation links mapping
    - **Property 2: Navigation links map to sections**
    - Test: nav link generator produces exactly one link per section ID, every link maps to a defined section
    - **Validates: Requirements 2.2**

  - [ ]* 13.3 Write property test for key facts structural validity
    - **Property 3: Key facts structural validity**
    - Test: ≥3 items, each with non-empty label and value
    - **Validates: Requirements 3.3**

  - [ ]* 13.4 Write property test for project data validity
    - **Property 4: Project data validity**
    - Test: 3-12 projects, title non-empty, description ≤150 chars, non-empty technologies, non-empty sourceUrl
    - **Validates: Requirements 4.1, 4.2, 4.4**

  - [ ]* 13.5 Write property test for skill data validity
    - **Property 5: Skill data validity**
    - Test: ≥2 categories with non-empty names, each with ≥2 skills having non-empty name + iconKey
    - **Validates: Requirements 5.1, 5.2**

  - [ ]* 13.6 Write property test for social link href generation
    - **Property 6: Social link href generation**
    - Test: isEmail → href starts with "mailto:", else starts with "https://"; GitHub and LinkedIn present
    - **Validates: Requirements 6.1, 6.2, 6.5**

  - [ ]* 13.7 Write property test for portfolio data serialization round-trip
    - **Property 7: Portfolio data serialization round-trip**
    - Test: JSON.stringify → JSON.parse produces deeply equal object
    - **Validates: Requirements 4.1, 5.1, 3.3**

  - [ ]* 13.8 Write property test for achievement data validity
    - **Property 8: Achievement data validity**
    - Test: ≥1 achievement, non-empty icon/title/description, category is valid enum value
    - **Validates: Requirements 3.3**

  - [ ]* 13.9 Write property test for theme configuration validity
    - **Property 9: Theme configuration validity**
    - Test: defaultMode ∈ {'dark','light','system'}, non-empty storageKey, non-negative transitionDuration
    - **Validates: Requirements 7.1**

- [ ] 14. Unit tests for components and utilities
  - [ ]* 14.1 Write unit tests for portfolio data validation
    - Verify actual portfolio data conforms to TypeScript interfaces
    - Verify business constraints (description lengths, minimum counts, required fields)
    - _Requirements: 1.2, 3.1, 4.2, 5.1, 6.1_

  - [ ]* 14.2 Write unit tests for utility functions
    - Test `cn()` helper, `lerp()`, `clamp()` functions
    - Test animation config generators
    - _Requirements: 7.3_

  - [ ]* 14.3 Write unit tests for key components (IDCard, AchievementCard, ThemeToggle, ProjectCard)
    - IDCard: renders name, title, image placeholder, decorative barcode
    - AchievementCard: renders icon, title, description; test all 4 category variants
    - ThemeToggle: correct icon per theme, calls toggle on click, correct aria-label
    - ProjectCard: renders title, description, tech labels, links
    - _Requirements: 1.1, 3.3, 4.2, 7.1, 9.2, 9.5_

  - [ ]* 14.4 Write unit tests for link generation and accessibility attributes
    - Verify href format (mailto: vs https://)
    - Verify `target="_blank"`, `rel="noopener noreferrer"` on external links
    - Verify alt text presence on images, semantic elements, ARIA attributes
    - _Requirements: 6.1, 6.2, 6.5, 9.2, 9.3, 9.5_

- [ ] 15. Final checkpoint - Complete verification
  - Ensure all tests pass, ask the user if questions arise.

## Notes

- Tasks marked with `*` are optional and can be skipped for faster MVP
- Each task references specific requirements for traceability
- Checkpoints ensure incremental validation
- Property tests validate universal correctness properties from the design document
- Unit tests validate specific examples and edge cases
- The site uses static generation — no server runtime needed
- All 3D/animation effects are client-only with dynamic imports for performance
- `prefers-reduced-motion` must be respected across all animation technologies

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1"] },
    { "id": 1, "tasks": ["1.2", "1.3", "1.4", "1.5"] },
    { "id": 2, "tasks": ["2.1", "2.2", "2.3", "2.5"] },
    { "id": 3, "tasks": ["2.4"] },
    { "id": 4, "tasks": ["4.1", "4.2", "4.3", "4.4", "4.5", "4.6", "4.7"] },
    { "id": 5, "tasks": ["5.1", "5.2", "5.3", "5.4", "6.1"] },
    { "id": 6, "tasks": ["7.1", "7.2"] },
    { "id": 7, "tasks": ["7.3"] },
    { "id": 8, "tasks": ["7.4", "9.1"] },
    { "id": 9, "tasks": ["10.1", "10.3", "10.4", "10.6", "10.9"] },
    { "id": 10, "tasks": ["10.2", "10.5", "10.7", "10.8"] },
    { "id": 11, "tasks": ["11.1"] },
    { "id": 12, "tasks": ["11.2", "11.3"] },
    { "id": 13, "tasks": ["13.1", "13.2", "13.3", "13.4", "13.5", "13.6", "13.7", "13.8", "13.9"] },
    { "id": 14, "tasks": ["14.1", "14.2", "14.3", "14.4"] }
  ]
}
```
