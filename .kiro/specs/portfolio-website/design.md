# Design Document: Portfolio Website

## Overview

This design replaces the obsolete single-page hanging-ID-card concept with a multi-route, work-first editorial portfolio built on the existing Next.js 14 App Router. Every public route is statically generated from verified content and rendered as complete semantic HTML by Server Components; small Client Component islands add navigation state, the modal mobile menu, route transitions, and narrowly justified motion. The architecture treats content truth, media provenance, accessibility, fallback behavior, and reproducible acceptance evidence as release-blocking concerns.

The original art direction is **Field Notes / Built Evidence**: a near-black shared shell frames warm reading fields and muted project-specific fields, with one amber/copper accent family. Work reads like an edited technical journal rather than a card gallery. Typography, hairline rules, deliberate crops, and a 12-column grid carry the identity; motion supports reading order and never gates content. The supplied MengTo playbooks informed pacing, work-first chaptering, restrained transforms, one scroll owner, and cleanup discipline. No reference identity, layout, copy, imagery, or claim is copied.

### Design decisions

- **Routes:** `/`, `/work`, statically generated `/work/[slug]`, `/about`, and `/contact`; unknown or unpublished slugs resolve to the App Router not-found UI.
- **Rendering:** server-first Server Components provide headings, content, links, metadata, JSON-LD, and fallbacks in initial HTML. Client islands do not fetch required content.
- **Home sequence:** exactly six top-level editorial chapters, in order: `OpeningStatement`, `SelectedWork`, `Capabilities`, `Evidence`, `AboutPreview`, `ContactFinale`.
- **Motion:** Framer Motion owns route enter/exit presentation and menu/disclosure feedback. GSAP is optional and restricted to once-only chapter/media reveals or one justified desktop narrative sequence. CSS owns simple state transitions. Each property has one animation owner.
- **Scrolling:** Lenis is the sole optional smooth-scroll engine. It is initialized once only in full-motion, fine-pointer mode; native scrolling is the baseline and fallback. No Locomotive Scroll or second interpolation engine is permitted.
- **WebGL:** **not used**. The verified work has no spatial or shader-led narrative that would justify its runtime, accessibility, provenance, and cleanup cost. Existing Three/R3F scenes are excluded from the redesign. The generic fallback contract remains documented so a future publication-approved WebGL proposal cannot bypass Requirements 8 and 11.
- **Identity media:** `public/images/profile.jpg` is the only permitted visual depiction of Justin. Project media must be provenance-complete or use an authored static typographic field.
- **Truth boundary:** the current `data/portfolio-data.ts` is migration evidence, not a safe public schema. Phone and date of birth remain unpublished unless a scoped `Publication_Approval` explicitly authorizes them; no copy process may infer or embellish claims.
- **Deployment:** use the standard Next.js production build on Vercel-compatible hosting, with all content routes prerendered. Do not use `output: "export"`; retaining native not-found and metadata behavior is preferable while still producing static route output.

### Research and repository findings

Repository inspection found Next.js `14.2.35`, React 18, App Router, Framer Motion, GSAP, Lenis, Three/R3F, Vitest, and fast-check. The current `app/page.tsx` is a client-only single page composed around a loading overlay, custom cursor, ID card, and WebGL decoration; it does not meet the current route, server-rendering, fallback, or verification requirements. `data/portfolio-data.ts` supplies the verified migration baseline but mixes public facts with phone and DOB, uses generic GitHub destinations for some projects, and lacks case-study, approval, and provenance records. The supplied local MengTo guidance recommends work-led editorial chapters, static-first content, restrained scale/parallax, one smooth-scroll engine, reduced-motion bypasses, and comprehensive resource cleanup; those principles are adapted into the original Field Notes direction.

## Architecture

### System context

```mermaid
flowchart TD
  CM[Verified Content + Publication Approvals] --> V[Build-time validators]
  AM[Asset Manifest + media files] --> V
  V --> SC[Next.js Server Components]
  SC --> H[Static semantic HTML per route]
  H --> CI[Client enhancement islands]
  CI --> NAV[Active navigation + modal menu + focus]
  CI --> FM[Framer route transition shell]
  CI --> MOT[Optional GSAP reveals + sole Lenis instance]
  H --> META[Metadata, JSON-LD, sitemap, robots]
  VM[Verification Manifest] --> PIPE[Verification Pipeline]
  H --> PIPE
  META --> PIPE
  PIPE --> REP[Revision-bound JSON + Markdown reports]
  REP --> GATE[Completion Gate]
```

### App Router and static-generation plan

| Route/file | Rendering and responsibility |
|---|---|
| `app/layout.tsx` | Server root layout. Emits fonts, skip link, shared header/footer, canonical site configuration, and `RouteTransitionShell` island around route content. No blocking loader. |
| `app/page.tsx` | Static Server Component containing exactly six ordered `section` chapters; one `h1` in Opening Statement. |
| `app/work/page.tsx` | Static Server Component listing all and only published projects with always-visible title, role, summary, technology, link state, and case-study action. |
| `app/work/[slug]/page.tsx` | `generateStaticParams()` returns stable slugs for all published projects; `dynamicParams = false`; page and `generateMetadata` read the same validated project record. Uses `notFound()` defensively. |
| `app/work/[slug]/not-found.tsx` | Neutral not-found heading and direct `/work` link. |
| `app/about/page.tsx` | Static biography, portrait, education, achievements, certifications, and grouped skills. |
| `app/contact/page.tsx` | Static email, GitHub, and LinkedIn actions; no form or unverified availability promise. |
| `app/sitemap.ts` | Build-derived public route list from published project records only. |
| `app/robots.ts` | Indexing directives and absolute sitemap URL. |
| `app/not-found.tsx` | Global recovery route with navigation to work and home. |

`generateStaticParams`, route metadata, sitemap, JSON-LD, navigation, and page rendering consume one validated, immutable build-time content graph. A project cannot appear in one surface and disappear from another because separate hand-maintained lists are prohibited. Canonical origin is a required deployment environment value validated during build; every canonical is absolute HTTPS. Standard Next.js image optimization and route prerendering are retained.

### Server/client boundary

Server Components own all meaningful markup, content selection, link availability, responsive image descriptors, figure captions, fallback copy, metadata, and structured data. Client islands receive small serializable view models:

- `ActiveRouteIndicator` derives the active top-level route (`/work` also covers `/work/*`) and applies one `aria-current="page"`.
- `MobileMenuDialog` owns only open state, focus containment/return, Escape handling, background inertness, and close-before-navigation behavior.
- `RouteTransitionShell` uses the current pathname as a visual key. The destination React tree mounts and route activation occurs immediately; any outgoing visual layer is `aria-hidden`, inert, and `pointer-events:none`. `AnimatePresence` uses synchronous overlap rather than `mode="wait"`. Enter lasts 300–700 ms; exit is at most 400 ms. Focus moves to the destination `h1` after the pathname commit, never after animation completion.
- `ChapterRevealIsland` enhances already-visible server markup only after capability checks. It adds transforms/opacity from the final state without placing pre-hydration content behind `visibility:hidden` or an overlay.
- `SmoothScrollIsland` initializes exactly one Lenis instance when full motion, a fine pointer, and initialization success are all true. Anchor focus and URL behavior remain native-compatible; reduced motion and any failure destroy/bypass Lenis.
- `MediaState` may replace a reserved loading/failure layer, but the associated caption, alt-equivalent, and action remain server-rendered.

No route is converted wholesale to `"use client"`. If hydration or any island fails, native links, native scrolling, semantic sections, project narratives, and contact actions remain operable.

### Visual system

| Role | Specification |
|---|---|
| Near-black shell | `#121210` / token `--field-ink`; global header/footer, route frame, and selected chapter boundaries. |
| Warm reading field | `#F1EBDD` / `--field-paper`; long-form case-study and biography surfaces. |
| Accent family | Copper/amber only: `#C86B3C` core with contrast-safe dark/light variants; links, focus, rules, and final CTA. |
| Muted project fields | A controlled set such as clay, moss, and slate, assigned in data; never additional interaction accents. |
| Display type | Local/self-hosted grotesk variable role for major titles, tight but non-colliding line-height. |
| Prose type | Neutral sans role, 1.5–1.7 line-height, maximum `80ch`. |
| Metadata type | Compact mono role for role, year/status, technology, and labels; never all-caps paragraphs. |
| Grid | At ≥1280 px, 12 columns and `clamp(40px, 4vw, 64px)` outer margins. Tablet uses ≤2 collection columns; <768 px is one reading column. |
| Spacing | 4, 8, 12, 16, 24, 32, 48, 64, 96, 128 px tokens; chapter padding uses 64–128 desktop and 48–80 mobile. |
| Media | Reserved `aspect-ratio`, deliberate crops, square/landscape project frames, near-zero shadow, hairline borders. Full bleed only for the opening portrait composition or one case-study narrative moment. |
| States | Hover, focus, active, loading, disabled, error, and selected states use border/weight/underline/icon/text changes without layout shift. Focus is ≥2 px and ≥3:1. Targets are ≥44×44 CSS px. |

The opening uses a stable portrait/project composition, not an ID card. Selected Work follows immediately. Each project changes the muted editorial field but preserves the single accent family. Capabilities use oversized controlled typography; evidence uses ruled records rather than badge cards; the contact finale switches decisively to the accent field. The same visual grammar continues across route pages.

### Home chapter contract

`HomePage` renders exactly these direct chapter regions and no additional top-level `section`:

1. `OpeningStatement`: sole `h1` “Justin O. Del Rosario,” verified full-stack positioning, visible Work and Contact actions, and the supplied profile image.
2. `SelectedWork`: Meowderer, Sandyfeet Reserve, then the NDA-safe entry; the first title/action is visible without hover or animation.
3. `Capabilities`: verified skills only, grouped by the content model.
4. `Evidence`: verified education, achievement, and certification excerpts only.
5. `AboutPreview`: concise verified biography and `/about` action.
6. `ContactFinale`: verified email, GitHub, and LinkedIn actions.

Each is a semantic `section` with `aria-labelledby`; decorative wrappers are `div`s. Shared header and footer remain outside this count.

### Motion, lifecycle, and fallback architecture

A capability state machine resolves `static | reduced | full` before enhancement. Static is the server default. Reduced mode bypasses Lenis, ScrollTrigger/scrub/pin, parallax, custom cursor, continuous motion, and transitions longer than 100 ms. Coarse pointers disable cursor-following, magnetic, and hover-only effects. Full mode allows route transitions, once-only chapter reveals (400–800 ms, related-item stagger 40–90 ms), and control feedback (120–260 ms). Media hover scale is capped at 1.02; any parallax is capped at 5% and is omitted below 1024 px.

GSAP/ScrollTrigger is permitted only for a selected-work editorial reveal or case-study narrative where CSS/Framer cannot express the sequence clearly. No pinned horizontal sequence is planned; all widths use vertical document flow, avoiding mobile substitution complexity. Framer owns route wrapper properties; GSAP owns only explicitly marked descendant reveal properties; CSS owns pseudo-class states. Ownership is documented in `lib/motion/registry.ts` and tested for duplicate targets.

Every enhancement registers with a route-scoped `ResourceRegistry`:

```typescript
interface DisposableResource {
  kind: "raf" | "timeline" | "observer" | "timer" | "listener" | "media" | "webgl";
  pause?(): void;
  resume?(): void;
  dispose(): void;
}
interface ResourceRegistry {
  register(resource: DisposableResource): () => void;
  pauseContinuous(reason: "hidden" | "offscreen"): void;
  resumeContinuous(): void;
  disposeAll(): void;
  snapshot(): Record<DisposableResource["kind"], number>;
}
```

`visibilitychange` pauses continuous work within one second. Per-region `IntersectionObserver` pauses offscreen work and resumes idempotently. Unmount cleanup cancels RAFs, reverts/kills GSAP contexts and ScrollTriggers, disconnects all observer types, clears timers, removes listeners with stable references, pauses media, destroys Lenis, and removes registrations within one second. Async completion checks an `AbortSignal`/disposed flag. A hypothetical future WebGL adapter must also cancel its loop, handle context loss, cap DPR at 2, and dispose textures, render targets, geometry, materials, context, renderer, and canvas; it must reserve matching static dimensions and keep required text/controls outside canvas. It is not part of this implementation.

Failure states are final-state-first: motion failure removes enhancement markers; Lenis failure leaves native scroll; media failure retains dimensions, factual alt-equivalent/caption/action, and a typographic project fallback; social-preview generation falls back to a provenance-complete static image; JS failure leaves all server content and links; WebGL failure architecture replaces the optional canvas in-place, though no canvas is planned.

## Components and Interfaces

### Shared and route components

```typescript
type TopRoute = "/" | "/work" | "/about" | "/contact";
interface NavItem { href: TopRoute; label: string }
interface SiteChromeProps { navItems: readonly NavItem[] }
interface MobileMenuDialogProps { items: readonly NavItem[]; activeRoute: TopRoute }
interface RouteTransitionShellProps { children: React.ReactNode }
interface EditorialChapterProps { id: string; labelledBy: string; tone: "ink" | "paper" | "project" | "accent" }
interface ProjectSummaryProps { project: PublicProjectSummary; priority?: boolean }
interface ProjectMediaProps { asset?: ApprovedAsset; fallback: StaticMediaFallback; priority: boolean }
interface JsonLdProps { value: PersonJsonLd | CreativeWorkJsonLd }
```

`Header` and `Footer` are Server Components containing all four visible top-level links. Active-route enhancement applies `aria-current` to exactly one link in each navigation set and a persistent underline-plus-marker, not color alone. Below 768 px, the header’s primary list is represented by a button-controlled `dialog`-semantics island. The trigger has an accessible name, `aria-controls`, and synchronized `aria-expanded`. Opening focuses the first enabled route control; Tab/Shift+Tab wrap; Escape and backdrop close; close returns focus unless a route link was activated, in which case the dialog closes first and destination `h1` receives focus after navigation. Body scroll lock preserves scrollbar space and is fully reverted.

`ProjectSummary` always renders title, role, summary, technologies, case-study action, and explicit external-link availability. New-context links append “(opens in a new tab)” to the accessible name and use `target="_blank" rel="noopener noreferrer"`. Missing URLs render non-link status text. Keyboard focus matches hover emphasis.

`CaseStudyPage` renders overview, role, context, technical approach, outcome/status, technologies, and available links only where verified. NDA projects are projected through an allowlist that can expose only approved role, general capability, technology category, and limitation copy. Unsupported details are omitted; when context needs explanation, use neutral “Details are unavailable” language. A missing title falls back to the `Project case study` h1 without dropping remaining verified fields.

### Accessibility and focus interfaces

```typescript
interface FocusDestination { selector: "h1" | "#main-content"; preventScroll?: boolean }
interface MotionCapabilities { reduced: boolean; coarsePointer: boolean; documentVisible: boolean; initialized: boolean }
interface StaticMediaFallback { aspectRatio: `${number}/${number}`; label: string; caption?: string; actionHref?: string }
```

The skip link is the first focusable control and targets `<main id="main-content" tabIndex={-1}>`. Every route instance has exactly one h1; chapter and region hierarchy does not skip levels. Split visual text retains one unsplit accessible phrase and makes fragments `aria-hidden`. Sticky chrome uses `scroll-padding-top`; modal content uses focus containment and background inertness. Text, non-text contrast, 200%/400% zoom, text spacing, touch, keyboard, mouse, and stylus equivalence are acceptance concerns, not visual polish tasks.

## Data Models

The redesign introduces a sanitized content domain rather than exporting the legacy `PersonalInfo` directly. Migration reads `data/portfolio-data.ts`, copies supported values, records evidence, and deliberately drops `phone` and `dateOfBirth` from all public projections. Public selectors accept an intended surface and require verification plus any necessary approval.

```typescript
type PublicSurface = "page" | "metadata" | "jsonld" | "sitemap" | "social-preview";
type VerificationState = "verified" | "approval-required" | "unverified";
interface EvidenceRef { source: string; verifiedAt: string; note?: string }
interface ContentValue<T> { value: T; verification: VerificationState; evidence: readonly EvidenceRef[]; sensitive: boolean }
interface PortfolioContent {
  person: PersonRecord;
  projects: readonly ProjectRecord[];
  education: readonly EducationRecord[];
  achievements: readonly AchievementRecord[];
  certifications: readonly CertificationRecord[];
  skillGroups: readonly SkillGroup[];
  approvals: readonly PublicationApproval[];
}
interface PersonRecord {
  name: ContentValue<string>; positioning: ContentValue<string>; biography: ContentValue<string>;
  location: ContentValue<string>; portraitAssetId: "justin-profile";
  email: ContentValue<string>; github: ContentValue<`https://${string}`>; linkedin: ContentValue<`https://${string}`>;
}
interface ProjectRecord {
  id: string; slug: string; publicationStatus: "published" | "unpublished"; nda: boolean;
  title?: ContentValue<string>; role: ContentValue<string>; summary: ContentValue<string>;
  overview: ContentValue<string>; context?: ContentValue<string>; approach?: ContentValue<string>;
  outcomeOrStatus?: ContentValue<string>; technologies: readonly ContentValue<string>[];
  technologyCategory?: ContentValue<string>; ndaLimitation?: ContentValue<string>;
  sourceUrl?: ContentValue<`https://${string}`>; liveUrl?: ContentValue<`https://${string}`>;
  mediaAssetIds: readonly string[]; projectField: "clay" | "moss" | "slate";
}
```

Stable slugs are explicit records, unique after Unicode normalization and case folding, and never derived at request time. Published order is explicit: Meowderer, Sandyfeet Reserve, NDA-safe entry. The source URL in legacy data is not assumed to be a project repository merely because it points to Justin’s GitHub profile; migration must label it according to what is actually verified.

### Publication approval

Concrete path: `data/governance/publication-approvals.json`; schema: `schemas/publication-approval.schema.json`.

```typescript
interface PublicationApproval {
  id: string;
  contentKey: string;
  valueDigest: `sha256:${string}`;
  approvedSurfaces: readonly PublicSurface[];
  approver: string;
  approvedAt: string; // ISO 8601
  expiresAt?: string;
  status: "approved" | "revoked";
  note?: string;
}
```

Approval binds the exact value digest to explicit surfaces; page approval does not imply metadata approval. Revoked, expired, mismatched, or absent approval fails closed. The current phone and DOB have no approval and are intentionally absent from public DTOs, generated client data, metadata, JSON-LD, previews, sitemap, and reports.

### Media and provenance

Concrete manifest path: `data/manifests/asset-manifest.json`; schema: `schemas/asset-manifest.schema.json`. Production imports are resolved by `assetId`, never arbitrary paths.

```typescript
type Provenance =
  | { type: "owner-supplied"; publicationApprovalId: string }
  | { type: "external"; sourceUrl: string; creator: string; licenseName: string; licenseUrl: string; retrievedAt: string; attributionText: string; attributionPlacement: string; modified: boolean; modificationDescription?: string }
  | { type: "generated"; tool: string; modelVersion?: string; generatedAt: string; project: string; placement: string; promptRecord: string; humanReview: "passed" | "pending"; nonPersonAndNoUnsupportedOutcome: true }
  | { type: "authored"; creator: string; createdAt: string; project: string; placement: string; sourceFilePath: string };
interface AssetManifestEntry {
  assetId: string; repositoryPath: string; mediaCategory: "image" | "video" | "canvas-poster" | "social-preview";
  intendedSurfaces: readonly string[]; publicationStatus: "approved" | "excluded";
  alt: { classification: "informative" | "decorative"; text: string };
  width: number; height: number; responsiveVariants?: readonly { path: string; width: number }[];
  provenance: Provenance;
}
```

`justin-profile` points only to `public/images/profile.jpg`, is owner-supplied, and references scoped approval without asserting unsupported copyright ownership. Its factual alt text is ≤150 characters. Every depiction selector for Justin hard-codes that asset ID. Missing/incomplete entries are excluded at build time; missing informative alt may render for review but forces the completion criterion to fail. Images ≤640 CSS px select a variant ≤1280 intrinsic px when available. Below-fold media uses native lazy loading plus an optional prefetch observer with a two-viewport root margin; priority is limited to likely LCP media.

### Verification manifest and reports

Concrete manifest path: `verification/verification-manifest.json`; schema: `schemas/verification-manifest.schema.json`. Criterion IDs are `R{requirement}.{criterion}` and must cover the requirements document exactly once.

```typescript
type VerificationType = "unit" | "property" | "component" | "route" | "accessibility" | "visual" | "performance" | "schema" | "content" | "provenance" | "manual";
interface VerificationManifestEntry {
  criterionId: `R${number}.${number}`; type: VerificationType; checkId: string;
  command?: string; baseline?: string; routes: readonly string[]; viewports: readonly string[];
  motionModes: readonly ("full" | "reduced" | "static")[]; expected: string;
  artifactPath: string; latestStatus: "not-run" | "passing" | "failing";
  reviewedRevision?: string;
}
interface AcceptanceReport {
  schemaVersion: string; timestamp: string; sourceRevision: string; environmentId: string;
  commandVersions: Record<string, string>; commandResults: readonly CommandResult[];
  criterionStatuses: Record<string, "passing" | "failing">;
  coverage: { routes: string[]; viewports: string[]; motionModes: string[] };
  accessibility: ResultSummary; visual: ResultSummary; performance: ResultSummary;
  metadata: ResultSummary; contentIntegrity: ResultSummary; assetProvenance: ResultSummary;
}
```

Artifacts are immutable and revision-bound at `verification/reports/<source-revision>/<timestamp>/acceptance-report.json` and `.md`, with subordinate Playwright, axe, visual-diff, Lighthouse, metadata, content, and provenance artifacts in the same directory. `<timestamp>` is filesystem-safe UTC (`YYYYMMDDTHHmmssZ`) while the report stores full ISO 8601. Reports are accepted only when their revision equals the source under review and all schema-covered criteria pass in that same execution.

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system-essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

The redundancy review consolidated overlapping prework results before formulation: route membership, slug stability, and sitemap membership share one route-graph oracle; all verified-only claim rules share one public-projection oracle; provenance subtype requirements share one discriminated-union validator; motion limits and ownership share one registry invariant; completion conditions share one gate truth table. Browser timing, visual layout, accessibility-engine, and external performance behaviors are intentionally not restated as properties and remain example/integration checks. Each property below provides unique validation value.

### Property 1: Published content produces one stable route graph

For all valid content models, the generated public route set contains exactly `/`, `/work`, `/about`, `/contact`, and one case-study route for each and only each published project; project slugs are normalized-unique and unchanged across repeated generation from equivalent content.

**Validates: Requirements 1.1, 1.3, 12.9, 12.10**

### Property 2: Active navigation is singular and route-correct

For all public route paths, exactly one top-level navigation item is current: the identical top-level item for `/`, `/work`, `/about`, or `/contact`, and the Work item for every `/work/[slug]` path.

**Validates: Requirements 1.7, 1.8**

### Property 3: Required work ordering survives publication filtering

For all valid content models containing the three required published projects, the Home Selected Work and Work Index projections contain Meowderer, Sandyfeet Reserve, and the NDA-safe entry in that order, and the Home projection places all three before About Preview.

**Validates: Requirements 2.6, 3.1**

### Property 4: Public content projection is fail-closed and fact-preserving

For all content values and public surfaces, a projected claim exists only when its exact value is verified or has a valid surface-specific approval; structured names, dates, roles, institutions, awards, technologies, links, confidentiality constraints, skills, and evidence preserve their source values without inferred additions.

**Validates: Requirements 2.7, 2.8, 3.4, 4.3, 5.8, 12.1, 12.2, 12.3**

### Property 5: Published project projections are complete without fabrication

For all published non-NDA project records, summary and case-study projections preserve every verified required field, render explicit availability for optional links, omit unsupported optional claims, and never synthesize absent values.

**Validates: Requirements 3.2, 3.3, 3.10**

### Property 6: NDA projection is an allowlist

For all NDA project records, regardless of additional stored fields, the public projection contains only publication-approved role, general capability, technology category, and NDA-limitation values.

**Validates: Requirements 3.5**

### Property 7: External links are truthful and isolated

For all rendered project and social actions, a link exists only for a verified absolute HTTPS URL or verified `mailto:` value; every action opening a new context identifies that behavior and includes opener isolation, while absent destinations render unavailable state rather than a fabricated URL.

**Validates: Requirements 3.9, 3.10, 12.15**

### Property 8: Credential and skill structures preserve membership

For all valid verified education, certification, and skill collections, public projections preserve each required field and assign every skill to exactly its source category among languages, frameworks/libraries, and tools/platforms, without loss or duplication.

**Validates: Requirements 4.2, 4.4, 4.5**

### Property 9: Sensitive values require exact-surface approval

For all sensitive values and combinations of approval states, no page, metadata, JSON-LD, sitemap, social-preview, crawler, client manifest, or generated preview projection contains the value unless a current approval matches the exact value digest and requested surface.

**Validates: Requirements 4.8, 4.9, 12.16**

### Property 10: Justin has one approved visual identity source

For all rendered media graphs, every asset intended to depict Justin resolves to `justin-profile` at `public/images/profile.jpg`; when it conveys identity, its factual alternative text is nonempty and no longer than 150 characters.

**Validates: Requirements 4.6, 4.7, 6.1**

### Property 11: Asset provenance validates by subtype

For all asset manifest entries, the common fields are present and `assetId` is unique, and the selected provenance subtype contains every subtype-specific field: approval reference for owner-supplied, source/license/attribution for external, tool/prompt/review/non-person declaration for generated, or creator/date/source for authored.

**Validates: Requirements 6.2, 6.3, 6.4, 6.5, 6.7**

### Property 12: Media selection is provenance-complete and accessible

For all project/media candidate sets, production selection returns only approved, manifest-complete assets or a documented static fallback; informative assets carry purpose-aware text, decorative assets carry an empty alternative and no accessibility-tree semantics, generated media remains eligible when complete, and incomplete assets are excluded.

**Validates: Requirements 6.6, 6.8, 6.10, 6.12, 6.14**

### Property 13: Responsive media selection respects size and geometry budgets

For all rendered image widths no greater than 640 CSS pixels and available responsive variants, the selected source is no wider than 1280 intrinsic pixels unless no variant exists; every selected image, video, canvas poster, or static fallback has reserved dimensions or aspect ratio.

**Validates: Requirements 6.13, 11.6**

### Property 14: Motion definitions obey bounds and single ownership

For all registered animations, directly related stagger delays are 40–90 ms in reading order, project-media scale is at most 1.02, parallax displacement is at most 5 percent, each target/property/transition tuple has exactly one owner, and continuous animation targets only transform or opacity rather than layout properties.

**Validates: Requirements 7.4, 7.6, 7.7, 7.8, 11.11**

### Property 15: Resource lifecycle is idempotent and leak-free

For all finite sequences of registration, pause, resume, visibility, intersection, and disposal events, each resource is active at most once, repeated resume does not duplicate it, and route disposal invokes every registered cleanup exactly once and returns registry counts to zero.

**Validates: Requirements 7.12, 7.13**

### Property 16: Interactive target geometry meets the minimum

For all rendered interactive controls in the supported route and viewport matrix, each target measures at least 44 by 44 CSS pixels or has a recorded adjacent equivalent target providing the same action.

**Validates: Requirements 9.6**

### Property 17: Route documents preserve semantic naming

For all public route documents, there is exactly one h1, heading levels do not skip within a content region, and any visually split phrase exposes one unchanged accessible phrase in source reading order.

**Validates: Requirements 10.2, 10.3, 10.10**

### Property 18: Metadata is complete, unique, and self-consistent

For all generated public route graphs, each route has nonempty and globally unique title and description values, exactly one absolute HTTPS self-canonical, and social metadata whose title, description, canonical, and approved media agree with that route.

**Validates: Requirements 12.4, 12.5, 12.6, 12.7, 12.8**

### Property 19: Structured data contains only verified route facts

For all valid person and published-project records, generated Person and CreativeWork JSON-LD validates against the intended schema, contains only public verified values, and uses exactly the route’s canonical URL for every internal route reference.

**Validates: Requirements 12.12, 12.13, 12.14**

### Property 20: Verification manifest is an exact requirements partition

For all requirements documents and verification manifests, validation succeeds only when every numbered criterion maps exactly once and every entry includes its verification type, check ID, command or baseline, routes, viewports, motion modes, expected result, artifact path, and status.

**Validates: Requirements 13.1, 13.2, 13.3**

### Property 21: Pipeline matrices cover every required dimension

For all generated public route sets, the acceptance plan includes the required top-level routes and representative case study across desktop/mobile accessibility, full/reduced visual modes, widths 320/768/1280/2560, and defined 200/400 percent zoom scenarios.

**Validates: Requirements 13.12, 13.13, 13.14**

### Property 22: Integrity validators fail on every missing or forbidden item

For all rendered asset/content/metadata graphs, provenance validation fails if any rendered asset lacks complete provenance, required-content validation fails if any required verified record or profile image is absent, and content validation fails if any unapproved sensitive value or unsupported person, metric, testimonial, client, award, or project claim appears.

**Validates: Requirements 13.16, 13.17, 13.18, 13.19**

### Property 23: Acceptance reports are complete and revision-bound

For all successful pipeline executions, the JSON and Markdown reports identify the same ISO timestamp, source revision, environment, command versions/results, criterion statuses, route/viewport/motion coverage, and required result categories, and are accepted only for that exact source revision.

**Validates: Requirements 13.20, 13.21**

### Property 24: Completion is a strict conjunction

For all combinations of command results, evidence mappings, manual artifacts, manifest validity, criterion statuses, report validity, and source revisions, the Completion Gate returns complete if and only if every command succeeds, every criterion has executable or approved-baseline evidence, every manual item has a dated passing review, the manifest is schema-valid, all statuses pass, and the matching revision-bound report passes.

**Validates: Requirements 13.5, 13.6, 13.7, 13.22, 13.23**

## Error Handling

Error handling fails open for access to semantic content but fails closed for publication and completion:

| Failure | Runtime/build behavior | Verification behavior |
|---|---|---|
| Unknown/unpublished slug | Native 404/not-found response with `/work` link; no project data leak. | Route test checks status and recovery link. |
| Invalid content, duplicate slug, bad URL, invalid approval | Build-time validator throws a field/record-specific error before prerendering. | Build and content checks fail; no stale report is accepted. |
| Unsupported or sensitive claim | Public selector omits the value; optional neutral unavailable copy may explain missing context. | Integrity scan reports source key and surface; completion fails. |
| Incomplete asset provenance | Asset is excluded from production resolution; static typographic fallback occupies reserved geometry. | Provenance check fails with asset ID and missing fields. |
| Informative alt missing | Preview may expose a reserved error fallback for editorial correction. | Accessibility/provenance criterion fails; completion is blocked. |
| Image/video request failure | `onError` replaces media layer with static fallback while retaining ratio, caption, alt-equivalent, and action. | Playwright abort-response scenario captures screenshot and assertions. |
| Social image generation failure | Route uses a predeclared provenance-complete static preview. | Metadata check verifies unchanged title/description and approved fallback. |
| Framer/GSAP import or initialization failure | Enhancement marker is removed; content remains in final state; no overlay or focus delay. | Fault-injection browser check must pass static state. |
| Lenis failure | Instance is destroyed if partial, native scroll remains, anchor navigation remains native. | Fault-injection check asserts no second engine and usable scroll. |
| Reduced motion/coarse pointer | Unsupported effects are never initialized; final states and complete native actions render. | Dedicated emulation matrix checks absence and equivalence. |
| Hidden/offscreen region | Registry pauses continuous resources within 1 s; resume is idempotent. | Instrumented lifecycle assertions and route-cycle artifact. |
| Route unmount | Abort async work and dispose all route resources within 1 s. | Five-cycle baseline count must be restored. |
| Hypothetical WebGL failure/context loss | Replace canvas in the same reserved box, preserve reading order and interaction, dispose all GPU/loop resources. No WebGL ships in this design. | Architecture policy fails if WebGL is introduced without fallback/lifecycle tests. |
| Metadata/sitemap/JSON-LD generation error | Production build fails rather than emitting partial discoverability output. | Build and metadata commands fail. |
| Lighthouse missing/invalid result | No score is inferred; route run is failing. | Completion fails per Requirement 11.12. |
| Tool command nonzero, unhandled console error, or rejection | Pipeline stops or records failure; report remains failing. | Gate cannot complete. |
| Report revision mismatch/missing evidence | Existing artifacts are treated as stale, not reusable. | Gate fails until one same-revision execution passes. |

Production error messages and reports must not echo sensitive values; they identify content keys/digests instead.

## Testing Strategy

### Test layers and tools

- **Unit and property tests:** Vitest plus the installed `fast-check`. Unit tests cover concrete not-found, title-less project, unavailable-link, approval expiry, invalid URL, and fallback examples. Property tests cover the 24 properties above with generated content graphs, approvals, assets, route graphs, motion registries, and gate result vectors.
- **Component tests:** Testing Library/Vitest for header/footer, active route mapping, project summaries, media fallback, skip link, menu ARIA, and final-state rendering. Browser-only focus containment is verified in Playwright.
- **Route and progressive-enhancement tests:** Playwright opens, directly addresses, refreshes, and navigates every public route. Separate projects disable JavaScript, force motion and Lenis failures, emulate reduced motion/coarse pointer, abort media, and verify native navigation/final states.
- **Accessibility:** `@axe-core/playwright` runs each top-level route and one representative case study at desktop and mobile, failing serious or critical findings. Manual WCAG artifacts cover meaningful sequence, focus unobscured, contrast cases automation cannot establish, alt quality, reflow, text spacing, and input equivalence.
- **Visual regression:** Playwright screenshots each required route at desktop/mobile in full and reduced modes only after fonts/media/final animation states settle. Approved baselines are versioned under `verification/baselines/<route>/<viewport>/<motion>.png`; diffs are artifacts, never auto-approved.
- **Responsive/zoom:** Browser projects cover widths 320, 768, 1280, 2560; a 1280×800 environment applies 200% and 400% zoom-equivalent configurations. Assertions inspect overflow, columns, prose measure, target geometry, reading/focus order, text spacing, and no 2D scrolling.
- **Resource cycles:** A test-only registry probe exposes aggregate counts, not private content. Playwright enters/exits a route five times and compares route-owned canvas, RAF, observer, timer, and global-listener counts to baseline; hidden/offscreen pause and idempotent resume are also measured.
- **Content/provenance:** Node validators schema-check content, approvals, asset manifest, and rendered asset joins; compare migrated verified records; scan all generated HTML, metadata, JSON-LD, previews, sitemap, and robots for required values, sensitive phone/DOB, and unsupported claim classes.
- **Metadata/discoverability:** Parse every generated route instance to verify unique title/description, HTTPS self-canonical, Open Graph/social fields and approved image, Person/CreativeWork JSON-LD, sitemap exactness, and robots sitemap/index directives.
- **Performance:** Run Lighthouse against the production server with the mobile profile three times per top-level route and one representative case study. Store raw runs and a deterministic median summary; require score ≥90, LCP ≤2.5 s, CLS ≤0.10, and TBT ≤200 ms. Missing/invalid runs fail. If sufficient 28-day field data exists, import and enforce LCP/INP/CLS budgets separately.

### Planned non-watch command surface

Implementation must add pinned tool versions and non-watch scripts equivalent to:

```text
npm run test:unit             # vitest --run; includes component tests
npm run test:property         # vitest --run property suite, >=100 cases/property
npm run test:routes           # playwright test route/progressive-enhancement projects
npm run test:a11y             # playwright+axe route/viewport matrix
npm run test:visual           # playwright visual matrix, no baseline update
npm run test:responsive       # widths, zoom, text-spacing, input checks
npm run test:resources        # visibility/offscreen/five-route-cycle checks
npm run check:lint            # ESLint, zero errors
npm run check:types           # tsc --noEmit
npm run check:content         # migration, required and forbidden claims
npm run check:provenance      # schemas plus rendered-asset join
npm run check:metadata        # metadata, JSON-LD, sitemap, robots
npm run build                 # production build/prerender check
npm run test:performance      # median-of-three production Lighthouse matrix
npm run verify:acceptance     # orchestrates all checks and writes reports
npm run verify:gate           # validates manifest/report/revision and completion
```

No command uses watch mode. The acceptance orchestrator records exact command and browser versions, environment ID, source revision, stdout/stderr artifact paths, and exit status. It emits both report formats only after collecting all results; a partial run is explicitly failing.

### Property-test configuration

Each property uses one `fast-check` test with at least 100 runs; shrinking remains enabled and seeds/paths are written to artifacts for reproduction. Tests do not call external services. Every test contains a design trace comment in this exact form:

`Feature: portfolio-website, Property {number}: {property title}`

One property maps to one property-based test; shared generators are permitted, combined assertions within that test must express only the named invariant. Example tests and edge tests remain separate so PBT is not misused for browser timing, visual rendering, or third-party tool behavior.

### Acceptance report and completion flow

1. Resolve a clean source revision and environment identifier; reject an absent revision.
2. Schema-validate content, approvals, Asset Manifest, and Verification Manifest before build.
3. Run static analysis, unit/component/property tests, production build, then browser checks against that build.
4. Execute accessibility, visual, responsive/zoom, reduced-motion, JS/motion/media failure, route-resource-cycle, metadata/JSON-LD/sitemap/robots, content-integrity, provenance, and median-of-three Lighthouse suites.
5. Materialize raw artifacts beneath the revision/timestamp report directory.
6. Update criterion statuses from check IDs only; manual criteria require dated reviewer identity and pass artifact.
7. Write schema-valid `acceptance-report.json` and a human-readable, content-equivalent `acceptance-report.md`.
8. Gate completion on exact revision match, full criterion coverage, all passing statuses, valid manifest, valid reports, and all commands successful. Task completion or an old report can never substitute.

## Deployment and Static Generation

The production target is a Vercel-compatible Node/Next.js host serving prerendered App Router output over HTTPS. Build-time content is repository-controlled; there is no runtime CMS or database. `generateStaticParams()` materializes every published case study and `dynamicParams = false` prevents undeclared project pages. Top-level routes, metadata, JSON-LD, sitemap, robots, and static social fallbacks are generated in the same build from the same validated graph. Deployment configuration supplies a validated canonical origin and immutable source revision. Preview deployments may use their own canonical policy but cannot produce an acceptance report for production unless the recorded environment and origin match the review target.

Caching uses fingerprinted immutable media/assets and normal HTML revalidation semantics for a deploy artifact; a content change requires a new build and a new revision-bound acceptance run. No sensitive source object is serialized into Client Component props. Source maps, logs, reports exposed publicly, and generated client bundles are included in the sensitive-content scan.

## Requirements Traceability

| Requirement group | Design coverage | Primary verification |
|---|---|---|
| 1. Information architecture/routes | App Router plan, home contract, shared chrome, active route and modal focus interfaces | Route graph properties; Playwright direct/refresh/navigation/menu/focus |
| 2. Work-first home | Exactly six chapter contract and verified projections | Semantic/order/content checks; JS-off first-project visibility |
| 3. Work/case studies | Project summary/case interfaces, NDA allowlist, availability and media fallback | Projection properties; route/media/keyboard tests |
| 4. About/credentials | Sanitized person/credential models, portrait identity, sensitive filtering | Content properties and page/metadata leak scans |
| 5. Editorial direction | Field Notes visual tokens, typography, grid, spacing, states | Token checks, responsive geometry, approved visual baselines |
| 6. Media/provenance | Concrete Asset Manifest/schema, subtype model, profile-only depiction | Schema/property tests, rendered-asset join, attribution/alt checks |
| 7. Motion/interactions | Framer route shell, restrained GSAP, sole Lenis, ownership/lifecycle registry | Timing instrumentation, motion registry properties, resource tests |
| 8. Progressive enhancement | Server-first boundary and static/reduced/coarse/failure states; future WebGL fallback contract | JS-off and fault injection, reduced/coarse projects, media abort |
| 9. Responsive/zoom/input | Grid breakpoints, vertical flow, target sizes, zoom/text-spacing requirements | Playwright width/zoom/overflow/input matrix |
| 10. Accessibility | Semantic headings, skip/focus, menu, unsplit names, contrast policies | axe desktop/mobile plus manual WCAG artifacts |
| 11. Performance/resources | Reserved/lazy media, omitted WebGL, compositor motion, lifecycle registry | Lighthouse median-of-three and five-cycle resource baseline |
| 12. Integrity/discoverability | Verified projection, metadata/JSON-LD/canonical/sitemap/robots architecture | Content scans and generated-output metadata validators |
| 13. Acceptance/gates | Concrete Verification Manifest/schema, report paths/models, strict gate flow | Schema, matrix, fault fixtures, same-revision JSON/Markdown reports |

This design addresses all 13 requirement groups without introducing application code or task sequencing. If implementation discovery reveals unsupported project details, ambiguous approvals, or missing evidence, return to requirements/content clarification rather than filling gaps with invented copy.
