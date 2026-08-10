# Requirements Document

## Introduction

This specification defines a complete redesign of Justin O. Del Rosario's developer portfolio while preserving the existing 13-requirement, multi-route, work-first scope. The redesigned Portfolio_Website presents verified projects before supporting biography and credentials, uses a cohesive editorial Visual_System, applies restrained measurable motion, and remains complete through progressive enhancement and Static_Fallback states. Public claims shall come only from Verified_Portfolio_Content or explicit Publication_Approval. Sensitive_Content shall remain unpublished unless Publication_Approval specifically authorizes the value and publication surface. Completion requires a machine-readable Verification_Manifest and a Timestamped_Acceptance_Report for the same source revision.

## Glossary

- **Portfolio_Website**: The complete public portfolio experience, including all public routes, shared navigation, content, metadata, media, enhanced behavior, and fallback states.
- **Core_Route**: One of the directly addressable route types `/`, `/work`, `/about`, `/contact`, or `/work/[slug]`.
- **Directly_Addressable**: Available by entering, bookmarking, refreshing, or opening the route URL without first visiting another Portfolio_Website route.
- **Home_Page**: The `/` route.
- **Work_Index**: The `/work` route.
- **Case_Study_Page**: A `/work/[slug]` route for one published project represented in Verified_Portfolio_Content.
- **About_Page**: The `/about` route.
- **Contact_Page**: The `/contact` route.
- **Editorial_Chapter**: A top-level Home_Page content region with a programmatically associated heading and one defined narrative purpose.
- **Home_Chapter_Sequence**: Exactly six Editorial_Chapter regions ordered as Opening_Statement, Selected_Work, Capabilities, Evidence, About_Preview, and Contact_Finale.
- **Navigation_System**: The shared header, footer navigation, skip link, current-route indicators, focus behavior, and mobile menu.
- **Mobile_Menu**: The primary navigation dialog shown at viewport widths below 768 CSS pixels.
- **Content_Model**: The structured source of portfolio copy, projects, skills, achievements, education, certifications, contact channels, links, publication flags, and case-study slugs.
- **Verified_Portfolio_Content**: Facts supported by the pre-redesign portfolio data or subsequently confirmed by Justin, including Justin O. Del Rosario's name, biography, Olongapo City location, Gordon College BSIT education, recorded education highlights, recorded achievements, recorded certifications, recorded skills, Meowderer, Sandyfeet Reserve, the NDA-safe project entry, GitHub, LinkedIn, and email.
- **Publication_Approval**: A machine-readable record that identifies the approved content value, approved public surfaces, approver, and approval date.
- **Sensitive_Content**: A phone number, date of birth, private address, private account identifier, or other personal data not required to evaluate professional work.
- **Published_Project**: A project whose Content_Model entry is verified and marked for public display.
- **Visual_System**: The shared rules for typography, color, grid, spacing, media treatment, borders, and component states.
- **Motion_System**: Route transitions, chapter reveals, interaction feedback, and continuous decorative motion implemented for the Portfolio_Website.
- **Full_Motion_Mode**: The enhanced motion mode used when reduced motion is not requested and required capabilities initialize successfully.
- **Reduced_Motion_Mode**: The mode used when `prefers-reduced-motion: reduce` is active.
- **Media_System**: The image, video, canvas, responsive-source, alternative-text, loading, and fallback behavior of the Portfolio_Website.
- **WebGL_Experience**: An optional canvas-based visual that supports a narrative purpose without containing required content or controls.
- **Static_Fallback**: A non-animated, semantically complete replacement state that preserves the reserved layout area and access to associated content or actions.
- **Supplied_Profile_Image**: Justin's supplied photograph at `public/images/profile.jpg`.
- **External_Media**: Media obtained from a third-party source under a license permitting the intended portfolio use.
- **Generated_Media**: Non-person media created with a generative tool for a documented portfolio purpose.
- **Authored_Media**: Non-person media created specifically for the Portfolio_Website without a generative tool.
- **Asset_Manifest**: A machine-readable repository record containing the required provenance fields for every rendered media asset.
- **Supported_Viewport**: A browser layout viewport from 320 through 2560 CSS pixels wide.
- **Approved_Baseline**: A human-reviewed desktop and mobile snapshot set used for automated visual-regression comparison.
- **Automated_Check**: A repeatable non-watch command that exits with a nonzero status when its defined assertion fails.
- **Critical_Accessibility_Violation**: An automated accessibility finding classified as critical or serious.
- **Core_Web_Vitals_Budget**: Largest Contentful Paint no greater than 2.5 seconds, Interaction to Next Paint no greater than 200 milliseconds, and Cumulative Layout Shift no greater than 0.10 at the 75th percentile.
- **Verification_Pipeline**: The repeatable process that runs tests, static analysis, builds, route checks, accessibility scans, visual comparisons, provenance validation, and performance checks.
- **Verification_Manifest**: The machine-readable mapping from every acceptance-criterion identifier to its verification method, command or baseline, scope, expected result, artifact, and status.
- **Timestamped_Acceptance_Report**: The machine-readable and human-readable report produced by one Verification_Pipeline execution for one source revision.
- **Completion_Gate**: The rule that prevents the redesign from being marked complete until all required verification evidence passes.

## Requirements

### Requirement 1: Information Architecture and Route Structure

**User Story:** As a visitor, I want a clear multi-route portfolio structure, so that I can move from Justin's strongest work to supporting credentials and contact information.

#### Acceptance Criteria

1. THE Portfolio_Website SHALL expose the Home_Page at `/`, the Work_Index at `/work`, the About_Page at `/about`, the Contact_Page at `/contact`, and each Case_Study_Page at `/work/[slug]`.
2. WHEN a visitor enters, bookmarks, refreshes, or opens a valid Core_Route URL, THE Portfolio_Website SHALL render the requested route as Directly_Addressable content.
3. WHEN a Published_Project is added to the Content_Model, THE Portfolio_Website SHALL provide one stable unique slug for the Published_Project's Case_Study_Page.
4. IF a requested `/work/[slug]` value does not identify a Published_Project, THEN THE Portfolio_Website SHALL return a not-found response containing a link to the Work_Index.
5. THE Home_Page SHALL contain exactly the six Editorial_Chapter regions in the Home_Chapter_Sequence.
6. THE Navigation_System SHALL provide visible links to `/`, `/work`, `/about`, and `/contact` in both the shared header and footer.
7. WHEN a visitor opens a top-level Core_Route, THE Navigation_System SHALL apply `aria-current="page"` only to the corresponding top-level navigation link.
8. WHEN a visitor opens a Case_Study_Page, THE Navigation_System SHALL apply `aria-current="page"` to the `/work` navigation link.
9. WHEN a navigation link has `aria-current="page"`, THE Navigation_System SHALL provide a persistent visual indicator that does not rely on color alone.
10. WHILE the viewport width is below 768 CSS pixels, THE Navigation_System SHALL expose the primary route links through a button-controlled Mobile_Menu.
11. WHEN the Mobile_Menu trigger renders, THE Navigation_System SHALL provide an accessible name, `aria-controls` referencing the menu, and `aria-expanded` matching the menu state.
12. WHEN the Mobile_Menu opens, THE Navigation_System SHALL move focus to the first enabled navigation control and contain sequential keyboard focus within the Mobile_Menu.
13. WHEN a visitor presses Escape while the Mobile_Menu is open, THE Navigation_System SHALL close the Mobile_Menu and return focus to the trigger.
14. WHEN a visitor activates a Mobile_Menu route link, THE Navigation_System SHALL close the Mobile_Menu before destination focus is placed.
15. WHEN client-side navigation to a different Core_Route completes, THE Navigation_System SHALL move focus to the destination route's level-one heading.

### Requirement 2: Work-First Home Page Narrative

**User Story:** As a recruiter or collaborator, I want the opening and following chapters to communicate Justin's specialty and strongest work, so that I can assess relevance before reading background details.

#### Acceptance Criteria

1. THE Opening_Statement chapter SHALL display Justin O. Del Rosario as the Home_Page's single level-one heading.
2. THE Opening_Statement chapter SHALL display the verified full-stack developer positioning from the Content_Model.
3. THE Opening_Statement chapter SHALL provide one primary action to view Selected_Work and one secondary action to open the Contact_Page.
4. THE Opening_Statement chapter SHALL reserve the dominant portrait position for the Supplied_Profile_Image or a project-led composition containing the Supplied_Profile_Image.
5. THE Selected_Work chapter SHALL expose the first project title and project action without requiring hover, pointer movement, or animation completion.
6. THE Selected_Work chapter SHALL present Meowderer, Sandyfeet Reserve, and the NDA-safe project entry before the About_Preview chapter.
7. THE Capabilities chapter SHALL summarize only verified skills from the Content_Model.
8. THE Evidence chapter SHALL present only verified education, achievement, or certification evidence from the Content_Model.
9. THE About_Preview chapter SHALL provide a concise verified introduction and an action to the About_Page.
10. THE Contact_Finale chapter SHALL provide Justin's verified email, GitHub, and LinkedIn actions.

### Requirement 3: Project Index and Case Studies

**User Story:** As a technical reviewer, I want project summaries and case studies with honest context, so that I can evaluate Justin's role, decisions, and technical range.

#### Acceptance Criteria

1. THE Work_Index SHALL display Meowderer, Sandyfeet Reserve, and the NDA-safe project entry from Verified_Portfolio_Content.
2. THE Work_Index SHALL display each project's verified title, role, concise summary, technologies, link availability, and Case_Study_Page action.
3. THE Case_Study_Page SHALL present the verified project overview, Justin's role, project context, technical approach, outcome or status, technologies, and available external links.
4. WHERE a process detail, outcome, metric, client, testimonial, collaborator, award, or result lacks verification, THE Case_Study_Page SHALL omit the unsupported claim and identify the relevant detail as unavailable when context requires disclosure.
5. WHERE a Published_Project is subject to a nondisclosure agreement, THE Case_Study_Page SHALL expose only publication-approved role, general capability, technology category, and NDA limitation content.
6. WHEN project media fails to load, THE Case_Study_Page SHALL retain the available project narrative, links, and a Static_Fallback in the reserved media area.
7. WHEN project media loads successfully, THE Case_Study_Page SHALL replace any loading fallback with the project media.
8. WHEN a project action receives keyboard focus, THE Work_Index SHALL expose the same label, information, and visual emphasis available on pointer hover.
9. WHEN an external project link opens a new browsing context, THE Portfolio_Website SHALL identify the behavior in the accessible name and isolate the opener context.
10. IF a project source or live URL is absent from Verified_Portfolio_Content, THEN THE Portfolio_Website SHALL label the corresponding link as unavailable instead of generating a destination.
11. IF a Published_Project title becomes unavailable, THEN THE Case_Study_Page SHALL render the remaining verified content under a neutral `Project case study` level-one heading.

### Requirement 4: About, Credentials, and Capabilities

**User Story:** As a visitor, I want Justin's background and capabilities presented as evidence, so that I can understand the person and experience behind the work.

#### Acceptance Criteria

1. THE About_Page SHALL present the verified biography, Olongapo City location, Gordon College BSIT education, and professional focus from the Content_Model.
2. THE About_Page SHALL present each verified education record with its institution, program, period, and documented highlights.
3. THE About_Page SHALL present verified achievements without adding unsupported awards, rankings, participant totals, affiliations, people, clients, or outcomes.
4. THE About_Page SHALL present each verified certification with its title, provider, and documented duration.
5. THE About_Page SHALL group verified skills as languages, frameworks and libraries, and tools and platforms.
6. THE About_Page SHALL use the Supplied_Profile_Image as Justin's portrait.
7. WHEN the Supplied_Profile_Image conveys Justin's identity, THE Media_System SHALL provide a factual alternative description no longer than 150 characters.
8. WHERE Sensitive_Content lacks Publication_Approval for a public page, THE Portfolio_Website SHALL omit the Sensitive_Content from every rendered public page.
9. WHERE Sensitive_Content lacks Publication_Approval for metadata, THE Portfolio_Website SHALL omit the Sensitive_Content from metadata, structured data, sitemaps, manifests exposed to clients, and generated previews.

### Requirement 5: Cohesive Editorial Visual Direction

**User Story:** As a visitor, I want a distinctive and coherent visual experience, so that Justin's portfolio communicates design judgment as well as technical skill.

#### Acceptance Criteria

1. THE Visual_System SHALL define a near-black primary field, a warm-light reading field, one primary accent family, and one muted project color field.
2. THE Visual_System SHALL define a display type role for major headings, a neutral text role for prose, and a compact metadata role for labels and technical details.
3. WHILE a Supported_Viewport is at least 1280 CSS pixels wide, THE Visual_System SHALL align layouts to a 12-column grid with outer margins from 40 through 64 CSS pixels.
4. THE Visual_System SHALL define a documented spacing scale for section padding, content gaps, and component insets.
5. THE Visual_System SHALL reserve full-bleed media for the Opening_Statement or a Case_Study_Page narrative moment.
6. THE Visual_System SHALL display project titles, roles, and actions independently of hover state.
7. THE Visual_System SHALL provide visually distinct hover, focus, active, loading, disabled, error, and selected states without shifting surrounding layout.
8. THE Portfolio_Website SHALL use only verified or publication-approved client names, testimonials, partnerships, awards, and people.
9. WHEN the Approved_Baseline exists, THE Verification_Pipeline SHALL compare every Core_Route and one representative Case_Study_Page at defined desktop and mobile viewport sizes.

### Requirement 6: Media Selection, Licensing, and Attribution

**User Story:** As Justin, I want authentic and legally documented media, so that the portfolio remains credible and publishable.

#### Acceptance Criteria

1. THE Portfolio_Website SHALL use the Supplied_Profile_Image for every visual representation of Justin's face.
2. THE Asset_Manifest SHALL contain one unique asset identifier, repository path, media category, intended route or component, provenance type, publication status, and alternative-text classification for every rendered media asset.
3. WHERE the Supplied_Profile_Image is used, THE Asset_Manifest SHALL record the provenance type as owner-supplied and reference the applicable Publication_Approval without adding unsupported ownership claims.
4. WHERE External_Media is used, THE Asset_Manifest SHALL record the original source URL, creator name, license name, license URL, ISO 8601 retrieval date, required attribution text, attribution placement, modification status, and modification description.
5. WHERE Generated_Media is used, THE Asset_Manifest SHALL record the tool name, model or version when available, ISO 8601 generation date, intended project and placement, prompt or prompt-record reference, human-review status, and a declaration that the asset represents neither a real person nor an unsupported project outcome.
6. WHERE provenance-complete Generated_Media has a documented narrative purpose, THE Media_System SHALL permit the Generated_Media regardless of whether supplied project media also exists.
7. WHERE Authored_Media is used, THE Asset_Manifest SHALL record the creator, creation date, intended project and placement, and source-file path.
8. WHERE a project has no supplied media, THE Media_System SHALL use provenance-complete External_Media, Generated_Media, Authored_Media, or a Static_Fallback with a documented narrative purpose.
9. WHERE an External_Media license requires visible credit, THE Portfolio_Website SHALL display the exact required attribution adjacent to the media or in a linked credits view.
10. WHEN an informative media asset renders, THE Media_System SHALL provide alternative text that describes the content and portfolio purpose.
11. IF an informative media asset lacks alternative text, THEN THE Media_System SHALL permit rendering while the Completion_Gate records the applicable accessibility criterion as failing.
12. WHEN a decorative media asset renders, THE Media_System SHALL expose an empty text alternative and exclude the media from the accessibility tree.
13. WHEN a rendered responsive image is no wider than 640 CSS pixels, THE Media_System SHALL select a source no wider than 1280 intrinsic pixels unless the source format has no responsive variant.
14. IF a media asset lacks a complete Asset_Manifest entry, THEN THE Portfolio_Website SHALL exclude the media asset from the production output.

### Requirement 7: Motion Transitions and Interaction Feedback

**User Story:** As a visitor, I want motion to guide attention and preserve continuity, so that navigation and exploration feel polished without becoming distracting.

#### Acceptance Criteria

1. WHERE Full_Motion_Mode is active, THE Motion_System SHALL complete each Core_Route enter transition within 300 through 700 milliseconds.
2. WHERE Full_Motion_Mode is active, THE Motion_System SHALL complete an exiting route's visual transition within 400 milliseconds without postponing route activation.
3. WHERE Full_Motion_Mode is active, THE Motion_System SHALL reveal each Editorial_Chapter once within 400 through 800 milliseconds using opacity and transform properties.
4. WHERE Full_Motion_Mode is active, THE Motion_System SHALL stagger directly related text lines or project items by 40 through 90 milliseconds in reading order.
5. WHERE Full_Motion_Mode is active, THE Motion_System SHALL complete hover, focus, press, menu, and disclosure feedback within 120 through 260 milliseconds.
6. WHERE Full_Motion_Mode is active, THE Motion_System SHALL limit project-media hover scale to 1.02.
7. WHERE Full_Motion_Mode is active, THE Motion_System SHALL limit parallax displacement to 5 percent of the affected media dimension.
8. THE Motion_System SHALL assign one animation owner to each animated CSS property during each transition.
9. WHILE a visitor uses a coarse pointer, THE Motion_System SHALL provide complete actions and state feedback without magnetic, cursor-following, or hover-only behavior.
10. WHEN the document becomes hidden, THE Motion_System SHALL pause continuous animation work within 1000 milliseconds.
11. WHEN an animated region remains outside the viewport, THE Motion_System SHALL pause the region's continuous animation work within 1000 milliseconds.
12. WHEN a Core_Route unmounts, THE Motion_System SHALL release route-scoped animation frames, timelines, observers, timers, and event listeners within 1000 milliseconds.
13. WHEN a previously paused animated region becomes eligible to animate, THE Motion_System SHALL resume without creating duplicate animation frames, observers, timers, or event listeners.

### Requirement 8: Progressive Enhancement and Static Fallbacks

**User Story:** As a visitor on a constrained or unsupported browser, I want all content and navigation to remain usable, so that optional effects cannot block access.

#### Acceptance Criteria

1. THE Portfolio_Website SHALL include primary headings, project summaries, biography content, contact links, and Navigation_System links in the initial semantic document before client-side enhancement.
2. IF JavaScript initialization fails, THEN THE Portfolio_Website SHALL keep every Core_Route's content and links visible and operable through native browser behavior.
3. IF the Motion_System fails to initialize, THEN THE Portfolio_Website SHALL render affected content in its final visible state without an animation-dependent overlay.
4. WHERE the WebGL_Experience is included, THE Portfolio_Website SHALL provide a Static_Fallback with matching reserved dimensions.
5. WHERE the WebGL_Experience is included, THE Portfolio_Website SHALL keep required text and controls outside the canvas.
6. IF WebGL capability detection or context creation fails, THEN THE Portfolio_Website SHALL replace the WebGL_Experience with the Static_Fallback without changing reading order.
7. WHEN a WebGL context is lost, THE Portfolio_Website SHALL replace the WebGL_Experience with the Static_Fallback and preserve page interaction.
8. IF informative media fails to load, THEN THE Media_System SHALL preserve the reserved dimensions, alternative text, associated caption, and associated action in a Static_Fallback.
9. WHILE Reduced_Motion_Mode is active, THE Portfolio_Website SHALL bypass smooth-scroll interpolation, scrubbed motion, pinned animation, parallax, custom-cursor effects, and continuous decorative animation.
10. WHILE Reduced_Motion_Mode is active, THE Motion_System SHALL render route and chapter content in final positions with no transition longer than 100 milliseconds.
11. IF enhanced scrolling fails to initialize, THEN THE Navigation_System SHALL use native scrolling and native route navigation.
12. IF a generated social-preview image fails, THEN THE Portfolio_Website SHALL use a provenance-complete static preview image without changing the page title or description.

### Requirement 9: Responsive Layout, Zoom, and Input Independence

**User Story:** As a visitor using any common viewport, zoom level, or input method, I want content and controls to remain readable and usable.

#### Acceptance Criteria

1. WHILE the Portfolio_Website uses a Supported_Viewport at 100 percent zoom, THE Portfolio_Website SHALL render without page-level horizontal scrolling.
2. WHILE a Supported_Viewport is below 768 CSS pixels wide, THE Portfolio_Website SHALL present Editorial_Chapter content in one primary reading column.
3. WHILE a Supported_Viewport is from 768 through 1279 CSS pixels wide, THE Portfolio_Website SHALL present project and credential collections in no more than two columns.
4. WHILE a Supported_Viewport is at least 1280 CSS pixels wide, THE Portfolio_Website SHALL limit prose lines to 80 characters at the selected body-text size.
5. WHILE a Supported_Viewport is below 1024 CSS pixels wide, THE Portfolio_Website SHALL replace horizontal pinned storytelling with vertical document flow.
6. THE Portfolio_Website SHALL provide interactive targets measuring at least 44 by 44 CSS pixels unless an equivalent adjacent target area provides the same action.
7. WHEN the Portfolio_Website is viewed at 200 percent browser zoom in a 1280 by 800 CSS-pixel window, THE Portfolio_Website SHALL preserve content, controls, focus order, and reading order without two-dimensional scrolling.
8. WHEN the Portfolio_Website is viewed at 400 percent browser zoom in a 1280 by 800 CSS-pixel window, THE Portfolio_Website SHALL reflow content to the resulting 320 CSS-pixel-wide layout without loss of content or functionality.
9. WHEN the Portfolio_Website is viewed at 400 percent browser zoom in a 1280 by 800 CSS-pixel window, THE Portfolio_Website SHALL avoid horizontal scrolling for text and controls.
10. WHILE a visitor uses touch, keyboard, mouse, or stylus input, THE Portfolio_Website SHALL provide the same navigation destinations, project details, and contact actions.
11. WHILE content is magnified or text spacing is overridden to WCAG 2.2 test values, THE Portfolio_Website SHALL preserve content and control operability without clipping or overlap.

### Requirement 10: Accessibility

**User Story:** As a visitor using assistive technology or keyboard navigation, I want equivalent access to every route.

#### Acceptance Criteria

1. THE Portfolio_Website SHALL conform to every WCAG 2.2 Level AA success criterion applicable to the implemented content and interactions.
2. THE Portfolio_Website SHALL provide exactly one level-one heading on each Core_Route instance.
3. THE Portfolio_Website SHALL provide a heading hierarchy that does not skip a level within a content region.
4. THE Navigation_System SHALL provide a skip link as the first focusable control on each Core_Route.
5. WHEN a visitor activates the skip link, THE Navigation_System SHALL move focus to the current route's primary content container.
6. WHEN a visitor navigates with a keyboard, THE Portfolio_Website SHALL display a focus indicator at least 2 CSS pixels thick with at least 3:1 contrast against adjacent colors.
7. WHEN a visitor navigates with a keyboard, THE Portfolio_Website SHALL keep the focused component unobscured by sticky or modal content.
8. THE Portfolio_Website SHALL maintain contrast of at least 4.5:1 for normal text and 3:1 for large text.
9. THE Portfolio_Website SHALL maintain contrast of at least 3:1 for meaningful graphical controls, component states, and focus indicators.
10. WHEN text is visually split or animated, THE Portfolio_Website SHALL expose the accessible name as one phrase in reading order.
11. THE Portfolio_Website SHALL preserve a logical focus order matching the document reading order.
12. WHEN automated accessibility scans run against each top-level Core_Route and one representative Case_Study_Page at desktop and mobile viewport sizes, THE Verification_Pipeline SHALL report zero Critical_Accessibility_Violation findings.
13. WHEN a WCAG 2.2 Level AA criterion requires manual evaluation, THE Verification_Manifest SHALL reference a documented manual assertion and its review artifact.

### Requirement 11: Performance and Resource Budgets

**User Story:** As a visitor, I want the portfolio to remain responsive on mobile hardware and slower networks, so that visual ambition does not degrade access to Justin's work.

#### Acceptance Criteria

1. WHEN each top-level Core_Route and one representative Case_Study_Page are measured from a production build with the mobile Lighthouse profile, THE Portfolio_Website SHALL achieve a performance score of at least 90 as the median of three runs per route.
2. WHEN each measured route is tested with the mobile Lighthouse profile, THE Portfolio_Website SHALL achieve Largest Contentful Paint no greater than 2.5 seconds as the median of three runs.
3. WHEN each measured route is tested with the mobile Lighthouse profile, THE Portfolio_Website SHALL achieve Cumulative Layout Shift no greater than 0.10 as the median of three runs.
4. WHEN each measured route is tested with the mobile Lighthouse profile, THE Portfolio_Website SHALL achieve Total Blocking Time no greater than 200 milliseconds as the median of three runs.
5. WHEN a published 28-day production field report contains sufficient data for a Core_Route group, THE Verification_Pipeline SHALL enforce the Core_Web_Vitals_Budget for that group.
6. THE Media_System SHALL reserve rendered dimensions or an aspect ratio for every image, video, and canvas before the asset loads.
7. THE Media_System SHALL defer below-the-fold media loading until the media is within two viewport heights of the visible viewport.
8. WHERE the WebGL_Experience is included, THE WebGL_Experience SHALL cap device pixel ratio at 2.
9. WHERE the WebGL_Experience is included, THE WebGL_Experience SHALL stop its render loop while offscreen or while the document is hidden.
10. WHEN a Core_Route is entered and exited five times in an automated browser check, THE Portfolio_Website SHALL return to the baseline count of route-owned canvas elements, animation frames, observers, timers, and global event listeners after the final exit.
11. THE Motion_System SHALL animate transform and opacity instead of continuously animating width, height, top, left, margin, or padding.
12. IF a required performance measurement cannot produce a valid result, THEN THE Completion_Gate SHALL treat the performance check as failed rather than passed.

### Requirement 12: Content Integrity, Metadata, and Discoverability

**User Story:** As Justin, I want improved presentation without altered factual meaning, so that public claims remain trustworthy and each public route remains discoverable.

#### Acceptance Criteria

1. THE Content_Model SHALL retain Verified_Portfolio_Content available before the redesign unless an explicitly verified replacement supersedes a value.
2. WHEN editorial copy is revised, THE Content_Model SHALL preserve the factual meaning of names, dates, roles, institutions, awards, technologies, links, and confidentiality constraints.
3. IF a content value lacks evidence in the existing Content_Model or explicit Publication_Approval, THEN THE Portfolio_Website SHALL exclude the value from public claims.
4. THE Portfolio_Website SHALL provide a nonempty page title and meta description for every public Core_Route instance.
5. THE Portfolio_Website SHALL keep each public Core_Route instance's page title unique among all public route instances.
6. THE Portfolio_Website SHALL keep each public Core_Route instance's meta description unique among all public route instances.
7. THE Portfolio_Website SHALL provide one absolute HTTPS self-referencing canonical URL for every public Core_Route instance.
8. THE Portfolio_Website SHALL provide social-preview title, description, canonical URL, and provenance-complete preview media for every public Core_Route instance.
9. THE Portfolio_Website SHALL provide a sitemap containing `/`, `/work`, `/about`, `/contact`, and every Published_Project Case_Study_Page.
10. THE Portfolio_Website SHALL exclude route templates, not-found routes, unpublished projects, and unapproved Sensitive_Content from the sitemap.
11. THE Portfolio_Website SHALL provide crawler directives that permit indexing of public Core_Route instances and identify the sitemap location.
12. THE Portfolio_Website SHALL represent Justin with valid Person structured data derived only from Verified_Portfolio_Content.
13. THE Portfolio_Website SHALL represent each Published_Project with valid CreativeWork structured data derived only from Verified_Portfolio_Content.
14. WHEN structured data references a Portfolio_Website route, THE Portfolio_Website SHALL use the same absolute canonical URL assigned to that route.
15. WHEN an external social or project URL renders, THE Content_Model SHALL provide an absolute HTTPS URL except for a verified `mailto:` link.
16. WHERE Sensitive_Content lacks Publication_Approval for a discoverability surface, THE Portfolio_Website SHALL omit the Sensitive_Content from metadata, structured data, sitemap output, crawler output, and social previews.

### Requirement 13: Automated Acceptance and Completion Gates

**User Story:** As a maintainer, I want every acceptance criterion evaluated through traceable evidence, so that completion reflects a reproducible result rather than unchecked task status.

#### Acceptance Criteria

1. THE Verification_Manifest SHALL map every numbered acceptance criterion in this document to a unique criterion identifier.
2. THE Verification_Manifest SHALL record each criterion's verification type, check identifier, non-watch command or Approved_Baseline reference, target routes, viewport sizes, motion modes, expected result, artifact path, and latest status.
3. THE Verification_Manifest SHALL use a machine-readable format that fails schema validation when a required field or acceptance-criterion mapping is absent.
4. THE Verification_Pipeline SHALL provide non-watch commands for unit tests, component tests, route tests, lint checks, TypeScript checks, production build checks, accessibility scans, visual-regression checks, performance checks, metadata checks, content-integrity checks, and media-provenance checks.
5. WHEN an Automated_Check exits with a nonzero status, THE Completion_Gate SHALL mark the portfolio redesign as incomplete.
6. WHEN an acceptance criterion lacks an executable assertion or an Approved_Baseline comparison, THE Completion_Gate SHALL mark the portfolio redesign as incomplete.
7. WHEN an acceptance criterion requires manual WCAG or editorial review, THE Completion_Gate SHALL require a dated review artifact with reviewer identity and pass status.
8. WHEN the unit, component, or route test suite runs, THE Verification_Pipeline SHALL fail on an unhandled console error, unhandled promise rejection, or failed assertion.
9. WHEN the lint check runs, THE Verification_Pipeline SHALL fail on every lint error.
10. WHEN the TypeScript check runs, THE Verification_Pipeline SHALL fail on every type error without emitting build output.
11. WHEN the production build check runs, THE Verification_Pipeline SHALL fail on every compilation, prerendering, route-generation, metadata-generation, sitemap-generation, or asset-resolution error.
12. WHEN browser accessibility checks run, THE Verification_Pipeline SHALL test each top-level Core_Route and one representative Case_Study_Page at desktop and mobile viewport sizes.
13. WHEN visual-regression checks run, THE Verification_Pipeline SHALL compare each top-level Core_Route and one representative Case_Study_Page in Full_Motion_Mode and Reduced_Motion_Mode against the Approved_Baseline after animations settle.
14. WHEN responsive checks run, THE Verification_Pipeline SHALL include viewport widths of 320, 768, 1280, and 2560 CSS pixels plus the defined 200 percent and 400 percent zoom scenarios.
15. WHEN performance checks run, THE Verification_Pipeline SHALL enforce Requirement 11 against a production build.
16. WHEN media-provenance checks run, THE Verification_Pipeline SHALL fail if a rendered media asset lacks a complete Asset_Manifest entry for its provenance type.
17. WHEN metadata checks run, THE Verification_Pipeline SHALL validate unique titles, unique descriptions, canonical URLs, social metadata, sitemap membership, crawler directives, and structured data for every public route instance.
18. WHEN content-integrity checks run, THE Verification_Pipeline SHALL fail if required verified projects, credentials, contact channels, or the Supplied_Profile_Image are absent.
19. WHEN content-integrity checks run, THE Verification_Pipeline SHALL fail if unapproved Sensitive_Content or an unsupported person, metric, testimonial, client, award, or project claim appears on a public surface.
20. WHEN all Completion_Gate checks pass in one Verification_Pipeline execution, THE Verification_Pipeline SHALL produce a Timestamped_Acceptance_Report containing an ISO 8601 timestamp, source revision identifier, environment identifier, command versions, command results, criterion statuses, route coverage, viewport coverage, motion-mode coverage, accessibility results, visual results, performance results, metadata results, content-integrity results, and asset-provenance results.
21. WHEN the Timestamped_Acceptance_Report does not identify the source revision under review, THE Completion_Gate SHALL mark the portfolio redesign as incomplete.
22. WHEN any Verification_Manifest criterion status is not passing for the source revision under review, THE Completion_Gate SHALL mark the portfolio redesign as incomplete.
23. THE Completion_Gate SHALL require both the schema-valid Verification_Manifest and the passing Timestamped_Acceptance_Report before the portfolio redesign can be marked complete.
