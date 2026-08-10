# Implementation Plan: Portfolio Website

## Overview

Replace the obsolete single-page implementation with the TypeScript/Next.js 14 App Router architecture defined in the current design. Implement a server-first, statically generated, multi-route editorial portfolio whose public output is derived only from verified or explicitly approved content. Every implementation step must preserve native navigation and semantic content before enhancement, and every acceptance criterion must be evidenced by the revision-bound verification pipeline rather than by task checkbox state.

## Tasks

- [ ] 1. Establish the governed content, approval, and asset foundation
  - [x] 1.1 Configure the pinned non-watch validation and browser-test toolchain
    - Update package configuration and lockfile with exact compatible versions for schema validation, Playwright, axe, Lighthouse automation, and report generation; retain Vitest and fast-check and add only non-watch scripts.
    - Create shared test configuration that fails on unhandled console errors, unhandled rejections, and failed assertions without starting a watcher.
    - _Requirements: 13.4, 13.8, 13.9, 13.10_

  - [x] 1.2 Define schemas and TypeScript governance models
    - Create the sanitized content, evidence, public-surface, project, publication-approval, asset-manifest, verification-manifest, and acceptance-report types plus JSON Schemas at the design-specified paths.
    - Encode value-digest, surface-specific approval, expiry/revocation, provenance-subtype, criterion-ID, and report-field constraints so malformed records fail closed.
    - _Requirements: 1.3, 6.2, 6.3, 6.4, 6.5, 6.7, 13.1, 13.2, 13.3, 13.20_

  - [x] 1.3 Migrate verified portfolio content into the sanitized content graph
    - Write a deterministic migration from `data/portfolio-data.ts` that preserves verified names, biography meaning, location, education, achievements, certifications, skills, projects, contact channels, roles, technologies, confidentiality constraints, and stable explicit slugs.
    - Record evidence for migrated values, order Meowderer, Sandyfeet Reserve, and the NDA-safe entry, distinguish unavailable project URLs from Justin's profile URL, and omit phone and date of birth from every public projection.
    - _Requirements: 1.3, 2.2, 2.6, 2.7, 2.8, 3.1, 3.2, 3.4, 3.5, 3.10, 4.1, 4.2, 4.3, 4.4, 4.5, 4.8, 4.9, 5.8, 12.1, 12.2, 12.3, 12.15, 12.16_

  - [x] 1.4 Implement approval-aware public selectors and immutable route projections
    - Implement exact-value digest checks and surface-specific publication decisions for pages, metadata, JSON-LD, sitemap, and social previews; revoked, expired, absent, or mismatched approvals must exclude the value.
    - Implement published-project, NDA allowlist, credential, skill, contact, and route-graph selectors with normalized unique stable slugs and no inferred claims.
    - _Requirements: 1.1, 1.3, 3.2, 3.3, 3.4, 3.5, 3.10, 4.8, 4.9, 12.1, 12.2, 12.3, 12.9, 12.10, 12.15, 12.16_

  - [x] 1.5 Create the asset manifest and profile-only identity resolution
    - Create `data/manifests/asset-manifest.json` and approval records for production assets; map every depiction of Justin exclusively to `public/images/profile.jpg` through `justin-profile` with owner-supplied provenance and a scoped approval reference.
    - Add factual identity alt text of at most 150 characters, responsive dimensions/variants, publication state, intended surfaces, and documented static typographic project fallbacks; do not add unsupported ownership claims.
    - _Requirements: 2.4, 4.6, 4.7, 6.1, 6.2, 6.3, 6.8, 6.10, 6.12, 6.13, 6.14, 11.6_

  - [x] 1.6 Implement build-time content and provenance validators
    - Validate schemas, normalized slug uniqueness, absolute URL policy, approval digests, required verified records, NDA exposure, asset subtype fields, rendered-asset joins, informative/decorative alt behavior, responsive source limits, and profile-only identity.
    - Scan generated client-visible data and output surfaces for phone, date of birth, unsupported people, metrics, testimonials, clients, awards, and project claims without echoing sensitive values in diagnostics.
    - _Requirements: 3.4, 3.5, 4.7, 4.8, 4.9, 5.8, 6.2, 6.4, 6.5, 6.7, 6.9, 6.10, 6.11, 6.12, 6.13, 6.14, 12.3, 12.15, 12.16, 13.16, 13.18, 13.19_

- [ ] 2. Encode every design correctness property as a required property test
  - [x] 2.1 Write the property test for published content producing one stable route graph
    - Generate valid content graphs and assert exact top-level plus published-project route membership, normalized slug uniqueness, and repeated-generation stability with at least 100 fast-check runs.
    - Include the required trace comment: `Feature: portfolio-website, Property 1: Published content produces one stable route graph`.
    - **Property 1: Published content produces one stable route graph**
    - **Validates: Requirements 1.1, 1.3, 12.9, 12.10**

  - [x] 2.2 Write the property test for singular route-correct active navigation
    - Generate public paths and assert exactly one matching top-level item, including `/work` ownership of every case-study path.
    - Include the required Property 2 trace comment and run at least 100 generated cases with shrinking enabled.
    - **Property 2: Active navigation is singular and route-correct**
    - **Validates: Requirements 1.7, 1.8**

  - [x] 2.3 Write the property test for required work ordering after publication filtering
    - Generate valid models containing the required projects and assert their preserved order on Home and Work plus placement before About Preview.
    - Include the required Property 3 trace comment and reproducible fast-check configuration.
    - **Property 3: Required work ordering survives publication filtering**
    - **Validates: Requirements 2.6, 3.1**

  - [x] 2.4 Write the property test for fail-closed, fact-preserving public projection
    - Generate content, evidence, approvals, surfaces, and unsupported variants; assert only verified or exact-surface-approved source values survive without inferred additions.
    - Include the required Property 4 trace comment and persist seed/path information on failure.
    - **Property 4: Public content projection is fail-closed and fact-preserving**
    - **Validates: Requirements 2.7, 2.8, 3.4, 4.3, 5.8, 12.1, 12.2, 12.3**

  - [x] 2.5 Write the property test for complete non-fabricated project projections
    - Generate published non-NDA projects and assert required verified fields, explicit optional-link availability, unsupported-field omission, and absence of synthesized values.
    - Include the required Property 5 trace comment and at least 100 runs.
    - **Property 5: Published project projections are complete without fabrication**
    - **Validates: Requirements 3.2, 3.3, 3.10**

  - [x] 2.6 Write the property test for NDA allowlist projection
    - Generate NDA records with arbitrary extra fields and assert that only publication-approved role, general capability, technology category, and limitation values can become public.
    - Include the required Property 6 trace comment and shrinking-enabled generators.
    - **Property 6: NDA projection is an allowlist**
    - **Validates: Requirements 3.5**

  - [x] 2.7 Write the property test for truthful isolated external links
    - Generate project/social actions and assert links require verified HTTPS or verified `mailto:`, new-context behavior is announced and isolated, and missing destinations become unavailable states.
    - Include the required Property 7 trace comment.
    - **Property 7: External links are truthful and isolated**
    - **Validates: Requirements 3.9, 3.10, 12.15**

  - [x] 2.8 Write the property test for credential and skill membership preservation
    - Generate education, certification, and skill collections and assert required fields plus exactly-once source category membership without loss or duplication.
    - Include the required Property 8 trace comment.
    - **Property 8: Credential and skill structures preserve membership**
    - **Validates: Requirements 4.2, 4.4, 4.5**

  - [x] 2.9 Write the property test for exact-surface sensitive-value approval
    - Generate sensitive values and every approval-state/surface combination; assert no unapproved value reaches pages, metadata, JSON-LD, sitemap, social previews, crawler output, client manifests, or generated previews.
    - Include the required Property 9 trace comment.
    - **Property 9: Sensitive values require exact-surface approval**
    - **Validates: Requirements 4.8, 4.9, 12.16**

  - [x] 2.10 Write the property test for Justin's single approved visual identity
    - Generate rendered media graphs and assert all identity depictions resolve to `justin-profile`, the exact approved path, and valid factual identity alt text.
    - Include the required Property 10 trace comment.
    - **Property 10: Justin has one approved visual identity source**
    - **Validates: Requirements 4.6, 4.7, 6.1**

  - [x] 2.11 Write the property test for provenance validation by subtype
    - Generate all provenance variants and malformed counterparts; assert unique common identifiers and every subtype-specific required field.
    - Include the required Property 11 trace comment.
    - **Property 11: Asset provenance validates by subtype**
    - **Validates: Requirements 6.2, 6.3, 6.4, 6.5, 6.7**

  - [x] 2.12 Write the property test for provenance-complete accessible media selection
    - Generate candidate media sets and assert production resolves only approved complete assets or documented static fallbacks, with correct informative/decorative semantics and incomplete-asset exclusion.
    - Include the required Property 12 trace comment.
    - **Property 12: Media selection is provenance-complete and accessible**
    - **Validates: Requirements 6.6, 6.8, 6.10, 6.12, 6.14**

  - [x] 2.13 Write the property test for responsive media size and geometry budgets
    - Generate rendered widths, source variants, and media geometry; assert the 1280-intrinsic-pixel selection cap where applicable and reserved dimensions/aspect ratio for every selected medium or fallback.
    - Include the required Property 13 trace comment.
    - **Property 13: Responsive media selection respects size and geometry budgets**
    - **Validates: Requirements 6.13, 11.6**

  - [x] 2.14 Write the property test for bounded single-owner motion definitions
    - Generate animation registry entries and assert stagger, scale, parallax, ownership, and compositor-property constraints for every transition tuple.
    - Include the required Property 14 trace comment.
    - **Property 14: Motion definitions obey bounds and single ownership**
    - **Validates: Requirements 7.4, 7.6, 7.7, 7.8, 11.11**

  - [x] 2.15 Write the property test for idempotent leak-free resource lifecycle
    - Generate finite register/pause/resume/visibility/intersection/dispose sequences; assert at-most-once activation, no duplicate resume, exactly-once cleanup, and zero counts after disposal.
    - Include the required Property 15 trace comment.
    - **Property 15: Resource lifecycle is idempotent and leak-free**
    - **Validates: Requirements 7.12, 7.13**

  - [x] 2.16 Write the property test for minimum interactive target geometry
    - Generate route/viewport control measurements and assert each target is at least 44 by 44 CSS pixels or has a recorded equivalent adjacent target for the same action.
    - Include the required Property 16 trace comment.
    - **Property 16: Interactive target geometry meets the minimum**
    - **Validates: Requirements 9.6**

  - [x] 2.17 Write the property test for semantic route-document naming
    - Generate public route documents and assert one h1, non-skipping regional heading levels, and one unchanged accessible phrase for visually split text.
    - Include the required Property 17 trace comment.
    - **Property 17: Route documents preserve semantic naming**
    - **Validates: Requirements 10.2, 10.3, 10.10**

  - [x] 2.18 Write the property test for complete unique self-consistent metadata
    - Generate public route graphs and assert nonempty globally unique titles/descriptions, one HTTPS self-canonical, and matching approved social metadata.
    - Include the required Property 18 trace comment.
    - **Property 18: Metadata is complete, unique, and self-consistent**
    - **Validates: Requirements 12.4, 12.5, 12.6, 12.7, 12.8**

  - [x] 2.19 Write the property test for verified canonical structured data
    - Generate valid person and project records and assert schema-valid Person/CreativeWork JSON-LD contains only public verified facts and exact route canonicals.
    - Include the required Property 19 trace comment.
    - **Property 19: Structured data contains only verified route facts**
    - **Validates: Requirements 12.12, 12.13, 12.14**

  - [ ] 2.20 Write the property test for exact verification-manifest partitioning
    - Generate requirements/manifest pairs and assert validation succeeds only for exactly-once criterion coverage with all required evidence fields.
    - Include the required Property 20 trace comment.
    - **Property 20: Verification manifest is an exact requirements partition**
    - **Validates: Requirements 13.1, 13.2, 13.3**

  - [ ] 2.21 Write the property test for complete pipeline matrices
    - Generate public route sets and acceptance plans and assert required route, accessibility viewport, visual motion, responsive width, and zoom dimensions are all represented.
    - Include the required Property 21 trace comment.
    - **Property 21: Pipeline matrices cover every required dimension**
    - **Validates: Requirements 13.12, 13.13, 13.14**

  - [ ] 2.22 Write the property test for missing/forbidden integrity failures
    - Generate rendered content, asset, and metadata graphs with controlled omissions/injections; assert provenance, required-content, metadata, and forbidden-claim validators fail every invalid graph.
    - Include the required Property 22 trace comment.
    - **Property 22: Integrity validators fail on every missing or forbidden item**
    - **Validates: Requirements 13.16, 13.17, 13.18, 13.19**

  - [ ] 2.23 Write the property test for complete revision-bound acceptance reports
    - Generate successful and stale/malformed execution records; assert JSON and Markdown equivalence for timestamp, revision, environment, commands, statuses, coverage, and result categories, accepting only the exact revision.
    - Include the required Property 23 trace comment.
    - **Property 23: Acceptance reports are complete and revision-bound**
    - **Validates: Requirements 13.20, 13.21**

  - [ ] 2.24 Write the property test for strict conjunctive completion
    - Generate the full gate truth table across commands, evidence, manual reviews, manifests, statuses, reports, and revisions; assert completion if and only if every required condition passes.
    - Include the required Property 24 trace comment.
    - **Property 24: Completion is a strict conjunction**
    - **Validates: Requirements 13.5, 13.6, 13.7, 13.22, 13.23**

- [ ] 3. Checkpoint - Ensure governance and property tests pass
  - Ensure all tests pass, ask the user if questions arise.

- [ ] 4. Build the visual system and accessible server-first shared shell
  - [x] 4.1 Implement Field Notes visual tokens and responsive primitives
    - Replace obsolete indigo/card/theme styling with near-black, warm-paper, copper/amber, and controlled project-field tokens; define display, prose, metadata, spacing, grid, media, and stable interaction-state primitives.
    - Enforce 12 columns and 40–64px margins at 1280px+, one column below 768px, no more than two collection columns through 1279px, 80ch prose, vertical flow below 1024px, ≥44px targets, and non-shifting hover/focus/active/loading/disabled/error/selected states.
    - _Requirements: 5.1, 5.2, 5.3, 5.4, 5.5, 5.6, 5.7, 9.1, 9.2, 9.3, 9.4, 9.5, 9.6, 9.7, 9.8, 9.9, 9.11, 10.6, 10.7, 10.8, 10.9_

  - [x] 4.2 Implement the semantic root layout, shared header/footer, and skip target
    - Build `app/layout.tsx` as a Server Component with self-hosted fonts, skip link as first focusable control, `<main id="main-content" tabIndex={-1}>`, visible header/footer links for all four top routes, and no loader, custom cursor, ID-card, or WebGL dependency.
    - Keep all route content and native links present in initial HTML; ensure sticky chrome cannot obscure focused controls.
    - _Requirements: 1.6, 8.1, 8.2, 10.4, 10.5, 10.7, 11.11_

  - [x] 4.3 Implement active-route navigation and accessible mobile menu focus management
    - Add route-correct singular `aria-current="page"` state with a persistent non-color indicator; map case studies to Work.
    - Below 768px implement the named, controlled, state-synchronized menu with first-control focus, Tab containment, Escape close/trigger return, inert background, close-before-route-focus, and complete cleanup.
    - _Requirements: 1.7, 1.8, 1.9, 1.10, 1.11, 1.12, 1.13, 1.14, 9.10, 10.11_

  - [x] 4.4 Implement shared project, media, link, and structured-text components
    - Render titles, roles, summaries, technologies, actions, availability, captions, alt semantics, attribution, reserved geometry, and static failure layers server-first; match keyboard-focus and pointer-hover information/emphasis.
    - Isolate and announce new-context links, never generate absent destinations, keep split visual text as one accessible phrase, and select responsive sources/lazy loading within media budgets.
    - _Requirements: 3.6, 3.7, 3.8, 3.9, 3.10, 5.6, 5.7, 6.9, 6.10, 6.11, 6.12, 6.13, 8.8, 10.10, 11.6, 11.7_

  - [x] 4.5 Add unit and component tests for governance and shared shell behavior
    - Cover approval expiry/revocation/digest mismatch, invalid URLs/slugs, title-less projects, unavailable links, NDA projection, media fallback, profile identity, header/footer links, skip link, active route mapping, menu ARIA state, and final-state rendering.
    - Fail tests on console errors and unhandled rejections; use concrete edge examples complementary to the property suites.
    - _Requirements: 1.6, 1.7, 1.8, 1.11, 3.5, 3.6, 3.7, 3.10, 3.11, 4.7, 4.8, 4.9, 6.11, 6.14, 8.3, 10.4, 10.5, 13.8_

- [ ] 5. Implement the statically generated portfolio routes
  - [x] 5.1 Build Home with exactly six ordered editorial chapters
    - Render only Opening Statement, Selected Work, Capabilities, Evidence, About Preview, and Contact Finale as top-level labelled sections; place the sole h1, verified positioning, portrait, Work/Contact actions, required projects, verified skills/evidence, biography preview, and contact actions in their specified chapters.
    - Keep the first project title/action and all chapter content visible without hover, pointer movement, JavaScript, or animation completion.
    - _Requirements: 1.5, 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 2.7, 2.8, 2.9, 2.10, 8.1, 10.2, 10.3_

  - [x] 5.2 Build the `/work` index from published project projections
    - Render all and only the three required published projects with verified title, role, summary, technologies, truthful link availability, and case-study actions; expose focus equivalence and no hover-only content.
    - _Requirements: 1.1, 1.2, 3.1, 3.2, 3.8, 3.9, 3.10, 5.6, 8.1, 10.2, 10.3_

  - [x] 5.3 Build static `/work/[slug]` pages and native not-found handling
    - Implement `generateStaticParams`, `dynamicParams = false`, shared validated project lookup, route metadata input, and defensive `notFound()` for only published stable slugs.
    - Render verified overview, role, context, approach, outcome/status, technologies, truthful links, NDA-safe content, neutral unavailable disclosures, media fallback, and `Project case study` h1 fallback; add a not-found response linking to `/work`.
    - _Requirements: 1.1, 1.2, 1.3, 1.4, 3.3, 3.4, 3.5, 3.6, 3.7, 3.9, 3.10, 3.11, 10.2, 10.3_

  - [x] 5.4 Build the `/about` route from verified credentials
    - Render verified biography, Olongapo City location, Gordon College BSIT focus, complete education records/highlights, supported achievements, certification title/provider/duration, grouped skills, and the sole approved profile image.
    - Exclude unapproved phone/DOB and all unsupported award, ranking, affiliation, person, client, and outcome additions.
    - _Requirements: 1.1, 1.2, 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 4.7, 4.8, 8.1, 10.2, 10.3_

  - [x] 5.5 Build the `/contact` route with verified native actions
    - Render only verified email, GitHub, and LinkedIn actions with native `mailto:`/HTTPS behavior, new-context announcements and isolation where applicable, and no unverified availability promise or client-only form dependency.
    - _Requirements: 1.1, 1.2, 2.10, 3.9, 8.1, 8.2, 9.10, 10.2, 10.3, 12.15_

- [ ] 6. Add restrained motion, scrolling, failure modes, and lifecycle control
  - [x] 6.1 Implement capability resolution and static/reduced/coarse-pointer modes
    - Resolve `static | reduced | full` without hiding server content; reduced mode must bypass Lenis, scrub/pin, parallax, custom cursor, and continuous effects and keep route/chapter transitions at or below 100ms.
    - Coarse-pointer and initialization-failure paths must preserve complete native actions, final visible states, reading order, and navigation without overlays.
    - _Requirements: 7.9, 8.2, 8.3, 8.9, 8.10, 8.11, 9.5, 9.10_

  - [x] 6.2 Implement Framer route transitions and route-heading focus
    - Add synchronous non-blocking route enter/exit presentation keyed by pathname, with 300–700ms enter and ≤400ms inert/hidden outgoing visuals; route activation must never wait for exit.
    - Move focus to the destination h1 immediately after route commit and maintain one animation owner per property.
    - _Requirements: 1.15, 7.1, 7.2, 7.8, 8.3, 10.7, 10.11_

  - [x] 6.3 Implement restrained GSAP chapter enhancement
    - Enhance already-visible chapter/media descendants only where justified, revealing once in 400–800ms with 40–90ms reading-order stagger, transform/opacity ownership, scale ≤1.02, and parallax ≤5%; do not add horizontal pinning.
    - On import/initialization failure remove enhancement markers and leave content in final state.
    - _Requirements: 7.3, 7.4, 7.6, 7.7, 7.8, 8.3, 9.5, 11.11_

  - [x] 6.4 Implement the sole optional Lenis integration with native fallback
    - Initialize exactly one Lenis instance only in full-motion fine-pointer mode, preserve anchor/focus/URL behavior, and destroy/bypass it for reduced motion, coarse pointers, partial failure, and route cleanup.
    - Remove or disable every obsolete competing smooth-scroll provider and interpolation engine.
    - _Requirements: 7.9, 8.9, 8.11, 9.10_

  - [x] 6.5 Implement the route-scoped resource registry and offscreen/hidden lifecycle
    - Register RAFs, timelines, observers, timers, listeners, media, and Lenis adapters with pause/resume/dispose operations and inspectable aggregate snapshots.
    - Pause continuous work within one second when hidden/offscreen, resume idempotently, abort async completions, and release every route-owned resource within one second of unmount.
    - _Requirements: 7.10, 7.11, 7.12, 7.13, 11.9, 11.10_

  - [x] 6.6 Implement resilient media and social-preview failure adapters
    - Replace failed informative media in-place with a reserved-dimension static state preserving alt-equivalent, caption, narrative, links, and actions; replace successful loading states with approved media.
    - Fall back from social-preview generation to a provenance-complete static image without changing title/description; enforce the policy that introducing WebGL requires the documented static, context-loss, DPR, and cleanup contract even though no WebGL ships.
    - _Requirements: 3.6, 3.7, 8.4, 8.5, 8.6, 8.7, 8.8, 8.12, 11.8, 11.9_

- [ ] 7. Implement metadata and discoverability from the shared route graph
  - [x] 7.1 Generate unique route metadata, canonicals, and social fields
    - Require and validate an HTTPS canonical origin; generate nonempty unique title/description, one self-canonical, and matching social title/description/URL/approved preview media for every top-level and published case-study route.
    - Ensure social fallback behavior and sensitive-surface approvals use the same public projection.
    - _Requirements: 4.9, 8.12, 12.4, 12.5, 12.6, 12.7, 12.8, 12.16_

  - [x] 7.2 Generate verified Person and CreativeWork JSON-LD
    - Emit Person data for Justin and CreativeWork data for each published project using only public verified values and the exact route canonical for every internal reference.
    - _Requirements: 4.9, 12.12, 12.13, 12.14, 12.16_

  - [x] 7.3 Generate exact sitemap and robots directives
    - Derive sitemap entries from the shared immutable route graph, including the four top routes and only published case studies; exclude templates, not-found paths, unpublished projects, and sensitive content.
    - Permit indexing of public routes and identify the absolute sitemap URL in crawler directives.
    - _Requirements: 12.9, 12.10, 12.11, 12.16_

- [ ] 8. Checkpoint - Ensure routes, enhancements, and generated metadata pass
  - Ensure all tests pass, ask the user if questions arise.

- [ ] 9. Build required browser, accessibility, visual, responsive, and resource suites
  - [x] 9.1 Implement Playwright route and direct-addressability coverage
    - Test entry, bookmark-equivalent open, refresh, native and client navigation for every top-level route and all published case studies; assert static generation, exact six-chapter order, one h1, not-found status/link, title-less fallback, current-route state, and destination focus.
    - _Requirements: 1.1, 1.2, 1.4, 1.5, 1.7, 1.8, 1.15, 2.1, 2.5, 3.11, 10.2, 10.3_

  - [x] 9.2 Implement Playwright navigation and keyboard interaction coverage
    - Test skip-link focus, desktop links, 767/768px menu boundary, trigger ARIA, first-control focus, forward/reverse focus containment, Escape return, close-before-navigation, focus visibility/unobscured state, focus/hover equivalence, and touch/keyboard/mouse/stylus action parity.
    - _Requirements: 1.6, 1.9, 1.10, 1.11, 1.12, 1.13, 1.14, 3.8, 7.5, 7.9, 9.6, 9.10, 10.4, 10.5, 10.6, 10.7, 10.11_

  - [x] 9.3 Implement progressive-enhancement and fault-injection coverage
    - Add JavaScript-disabled, Framer/GSAP failure, Lenis failure, reduced-motion, coarse-pointer, media-abort, social-preview-failure, and static-final-state browser projects; assert semantic content, native navigation/scroll, reserved geometry, actions, and reading order remain usable.
    - Add an architecture assertion that fails if canvas/WebGL or a second scroll engine is introduced without the required fallback/lifecycle suite.
    - _Requirements: 3.6, 3.7, 7.9, 8.1, 8.2, 8.3, 8.4, 8.5, 8.6, 8.7, 8.8, 8.9, 8.10, 8.11, 8.12_

  - [x] 9.4 Implement automated accessibility route/viewport scans
    - Run axe against `/`, `/work`, `/about`, `/contact`, and one representative case study at defined desktop and mobile sizes; fail serious or critical findings and store route-scoped artifacts.
    - Add semantic assertions for headings, names, alt classifications, labels, current state, and new-context behavior while leaving manual-only WCAG judgments to review artifacts.
    - _Requirements: 3.9, 4.7, 6.10, 6.12, 10.1, 10.2, 10.3, 10.8, 10.9, 10.10, 10.12, 10.13, 13.12_

  - [x] 9.5 Implement versioned visual-regression coverage
    - Capture every top-level route and one representative case study at defined desktop/mobile viewports in full and reduced motion after fonts, media, and animation states settle; compare only against versioned approved baselines without automatic updates.
    - Persist diffs and review metadata, and exercise project/state visuals without layout shift.
    - _Requirements: 5.7, 5.9, 7.1, 7.2, 7.3, 7.5, 8.10, 13.13_

  - [x] 9.6 Implement responsive, zoom, text-spacing, and input-independence coverage
    - Test widths 320, 768, 1280, and 2560; 1280×800 at 200% and 400% zoom-equivalent layouts; WCAG text spacing; overflow, columns, prose measure, vertical flow, target geometry, reading/focus order, clipping, and action parity.
    - _Requirements: 5.3, 9.1, 9.2, 9.3, 9.4, 9.5, 9.6, 9.7, 9.8, 9.9, 9.10, 9.11, 13.14_

  - [x] 9.7 Implement motion timing, ownership, and control-state browser checks
    - Instrument enter/exit, chapter reveal, stagger, feedback, media scale, parallax, final-state failure, and one-owner behavior; verify control feedback completes in 120–260ms and all specified bounds hold.
    - _Requirements: 5.7, 7.1, 7.2, 7.3, 7.4, 7.5, 7.6, 7.7, 7.8, 8.3, 8.10, 11.11_

  - [ ] 9.8 Implement visibility, offscreen pause, cleanup, and five-cycle resource tests
    - Use the test-only aggregate probe to verify hidden/offscreen pause within one second, duplicate-free resume, unmount cleanup within one second, and return to baseline canvas/RAF/observer/timer/global-listener counts after five route enter/exit cycles.
    - _Requirements: 7.10, 7.11, 7.12, 7.13, 11.9, 11.10_

  - [ ] 9.9 Implement generated-output content, metadata, and provenance integration checks
    - Parse every generated HTML/metadata/JSON-LD/social/sitemap/robots/client surface; enforce required verified content, forbidden sensitive/unsupported claims, exact route membership, unique metadata, canonicals, structured data, profile image, and rendered-asset provenance joins.
    - _Requirements: 4.8, 4.9, 5.8, 6.1, 6.9, 6.11, 6.14, 12.1, 12.2, 12.3, 12.4, 12.5, 12.6, 12.7, 12.8, 12.9, 12.10, 12.11, 12.12, 12.13, 12.14, 12.15, 12.16, 13.16, 13.17, 13.18, 13.19_

  - [ ] 9.10 Implement production Lighthouse and optional field-data budget enforcement
    - Against the production build, run the mobile profile three times for each top-level route and one representative case study; store raw runs and deterministic medians and fail score <90, LCP >2.5s, CLS >0.10, TBT >200ms, or missing/invalid measurements.
    - When sufficient 28-day field data exists, import it and enforce LCP ≤2.5s, INP ≤200ms, and CLS ≤0.10 for each available route group; absence of sufficient field data must not fabricate a pass.
    - _Requirements: 11.1, 11.2, 11.3, 11.4, 11.5, 11.12, 13.15_

- [ ] 10. Build revision-bound acceptance evidence and the strict completion gate
  - [ ] 10.1 Implement schema-valid Verification Manifest generation and validation
    - Create `verification/verification-manifest.json` with every numbered criterion from R1.1 through R13.23 represented exactly once; record type, unique check ID, non-watch command or baseline, routes, viewports, motion modes, expected result, artifact path, and status.
    - Generate/validate the manifest against the requirements document so missing, duplicate, stale, or field-incomplete mappings fail.
    - _Requirements: 10.13, 13.1, 13.2, 13.3, 13.6_

  - [ ] 10.2 Create versioned visual baselines and dated manual review artifacts
    - Establish desktop/mobile full/reduced baseline paths for every top-level route and one representative case study plus immutable review records; never auto-approve a generated image.
    - Create schema-checked manual WCAG/editorial review artifacts with date, reviewer identity, revision, scope, assertion, and pass status for contrast, meaningful sequence, focus unobscured, alt quality, reflow, text spacing, input equivalence, and any other non-automatable criterion.
    - _Requirements: 5.9, 10.1, 10.6, 10.7, 10.8, 10.9, 10.13, 13.6, 13.7, 13.13_

  - [ ] 10.3 Implement the non-watch command surface and production-build harness
    - Add required scripts for unit/component, property, route, accessibility, visual, responsive, resource, lint, TypeScript no-emit, content, provenance, metadata, production build, performance, acceptance, and gate checks.
    - Make compilation, prerendering, route generation, metadata, sitemap, and asset-resolution failures propagate as nonzero results; start/stop any production test server programmatically with guaranteed cleanup rather than a watch command.
    - _Requirements: 13.4, 13.5, 13.8, 13.9, 13.10, 13.11, 13.15_

  - [ ] 10.4 Implement immutable revision/timestamp artifact collection
    - Resolve a nonempty source revision and environment identifier, create filesystem-safe UTC report directories, record command/browser versions, stdout/stderr, exit status, raw browser/axe/visual/Lighthouse/metadata/content/provenance artifacts, and reject stale or cross-revision reuse.
    - _Requirements: 13.20, 13.21_

  - [ ] 10.5 Implement equivalent JSON and Markdown acceptance-report generation
    - Aggregate command results and check IDs into criterion statuses and complete route/viewport/motion/accessibility/visual/performance/metadata/content/provenance summaries.
    - Emit schema-valid `acceptance-report.json` and content-equivalent `acceptance-report.md` with the same ISO timestamp, source revision, environment, versions, coverage, and results; partial executions must be explicitly failing.
    - _Requirements: 11.12, 13.20, 13.21_

  - [ ] 10.6 Implement acceptance orchestration in deterministic dependency order
    - Orchestrate schema/content/approval/asset/manifest validation, lint/types, unit/component/property tests, production build, route/progressive/accessibility/visual/responsive/resource/metadata checks, and median-of-three performance checks against one build and one source revision.
    - Continue collecting required failure evidence safely while ensuring every nonzero check produces a failing criterion/report and no old artifact substitutes for the current execution.
    - _Requirements: 11.12, 13.4, 13.5, 13.8, 13.9, 13.10, 13.11, 13.12, 13.13, 13.14, 13.15, 13.16, 13.17, 13.18, 13.19, 13.20_

  - [ ] 10.7 Implement and test the strict completion gate
    - Require a schema-valid exact-partition manifest, successful required commands, executable/baseline evidence for every criterion, dated passing manual artifacts, all current-revision statuses passing, equivalent valid reports, and exact revision match.
    - Add negative fixtures for every gate input, including nonzero commands, absent assertions, missing reviewers, invalid Lighthouse runs, stale reports, mismatched revisions, missing criteria, and non-passing status; task checkbox state must never be a gate input.
    - _Requirements: 6.11, 11.12, 13.5, 13.6, 13.7, 13.21, 13.22, 13.23_

  - [ ] 10.8 Run the complete acceptance pipeline for one source revision and verify its report
    - Execute the single non-watch acceptance command against a clean production build for one resolved source revision, including all required static, unit, component, property, browser, accessibility, visual, responsive/zoom, resource, content, provenance, metadata, build, and median-of-three performance checks.
    - Validate the generated JSON and Markdown reports, exact manifest coverage, artifact paths, command results, criterion statuses, required manual reviews, source-revision equality, and strict completion-gate result; do not mark the redesign complete from this task or any other checkbox alone.
    - _Requirements: 11.1, 11.2, 11.3, 11.4, 11.5, 11.10, 11.12, 13.1, 13.2, 13.3, 13.4, 13.5, 13.6, 13.7, 13.8, 13.9, 13.10, 13.11, 13.12, 13.13, 13.14, 13.15, 13.16, 13.17, 13.18, 13.19, 13.20, 13.21, 13.22, 13.23_

- [ ] 11. Final checkpoint - Verify evidence, not checkbox completion
  - Ensure all tests pass, ask the user if questions arise.

## Notes

- Every leaf task is required. No task is marked optional because all listed implementation, test, evidence, and acceptance work contributes to specified acceptance criteria or the Completion Gate.
- Property tests use Vitest and fast-check with at least 100 runs, shrinking enabled, and reproducible seed/path artifacts; each design property has exactly one dedicated task and test.
- Browser and performance commands are single-run, non-watch automation. Long-lived servers are managed only inside test harnesses with guaranteed teardown.
- The Verification Manifest—not this checklist—partitions every acceptance criterion exactly once. Completion requires a passing, schema-valid report for the exact source revision under review.
- If implementation exposes missing evidence, ambiguous publication approval, or unsupported project detail, return to requirements/content clarification rather than inventing content.

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1", "1.2"] },
    { "id": 1, "tasks": ["1.3", "1.5"] },
    { "id": 2, "tasks": ["1.4", "1.6", "4.1"] },
    { "id": 3, "tasks": ["2.1", "2.4", "2.5", "2.8", "2.9"] },
    { "id": 4, "tasks": ["2.6", "2.10", "2.11", "4.2", "4.4"] },
    { "id": 5, "tasks": ["4.3", "5.1", "5.2", "5.4", "5.5"] },
    { "id": 6, "tasks": ["5.3", "4.5", "6.1", "6.5"] },
    { "id": 7, "tasks": ["6.2", "6.3", "6.4", "6.6", "7.1"] },
    { "id": 8, "tasks": ["7.2", "7.3", "2.2", "2.3", "2.7"] },
    { "id": 9, "tasks": ["2.12", "2.13", "2.14", "2.15", "2.16"] },
    { "id": 10, "tasks": ["2.17", "2.18", "2.19", "9.1", "9.2"] },
    { "id": 11, "tasks": ["9.3", "9.4", "9.5", "9.6", "9.7"] },
    { "id": 12, "tasks": ["9.8", "9.9", "9.10", "2.21", "2.22"] },
    { "id": 13, "tasks": ["10.1", "10.2", "10.3"] },
    { "id": 14, "tasks": ["2.20", "10.4"] },
    { "id": 15, "tasks": ["10.5"] },
    { "id": 16, "tasks": ["2.23", "10.6"] },
    { "id": 17, "tasks": ["10.7"] },
    { "id": 18, "tasks": ["2.24"] },
    { "id": 19, "tasks": ["10.8"] }
  ]
}
```
