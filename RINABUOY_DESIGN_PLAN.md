# Editorial portfolio redesign plan

**Status:** Implemented; lint, tests, build, and visual route checks passed.
**Reference:** [Rina Buoy](https://rinabuoy.com/)
**Project:** Ngoytry Lyhuor’s Vue 3 portfolio

## Design direction

Make the portfolio feel like a quiet, typography-led publication. The reference uses a small brand-and-navigation row, a narrow centered reading column, a simple Blog heading, and a chronological archive grouped by year. Post titles carry the visual weight. Dates and separators stay understated.

Use the reference’s information hierarchy and visual restraint, not its identity or content. Keep the portfolio’s own name, Khmer and English copy, engineering articles, projects, tools, contact details, routes, and starfield animation.

## Page hierarchy

### Shared navigation

Keep the existing brand and route behavior. Present the primary destinations as **Blog**, **Projects**, and **About**. The home route remains `/`; only its visible label changes from Home to Blog. Group the existing utility and feature destinations under **Tools** so all routes remain accessible without crowding the main navigation.

Retain the existing language toggle, theme menu, install action, conditional update action, active-route indication without an underline, and keyboard-accessible controls. Add understated GitHub and LinkedIn icon links on desktop. Keep install/update actions in the mobile drawer and app footer rather than the main desktop row. Omit Check Updates and Clear Cache from the footer. The navigation should sit in normal document flow as a sticky bar, with a thin divider and no heavy shadow. On narrow screens, show the primary pages first and put the counted Tools directory inside a collapsed, scrollable section.

### Blog home

Treat the home route as the writing archive. Start with a compact Blog heading and one short description. Add small text links to Projects, About, and Tools instead of a large hero card or promotional banner.

Place the article archive directly below the heading. Group the current Dev.to feed by publication year. Each group has a muted year label beside a plain list of linked post titles. Align a compact day-and-month date to the right of each title. Remove article cards, author portraits, reaction counts, descriptions, and decorative badges from the archive rows.

Keep the existing data source and behaviors:

- Load the same Dev.to article feed and retain newest-first ordering.
- Keep article links opening in a new tab with safe `rel` attributes.
- Keep search, topic filters, pagination, loading feedback, error text, retry, and no-results recovery.
- Put topic filters in a disclosure so they remain available without dominating the archive.
- Reset pagination when the search query changes or a tag is toggled.

After the writing list, include a small Explore directory. Link to Projects, About, and a few representative Cambodian tools. The Tools menu remains the full index for every existing utility.

### Projects and About

Keep the existing `/projects` and `/about` routes and their content. Restyle their outer sections as editorial content rather than oversized dashboard cards. Use clear headings, quiet borders, transparent surfaces, and restrained spacing. Preserve project search and category filters, profile and experience content, contact links, and existing bilingual copy.

### Utility pages and other routes

Do not remove or rename any utility route. Keep the existing calculators, directories, weather and air-quality views, calendar, garage tools, space-event pages, authentication pages, redirects, and route metadata. The shared navigation and footer must continue to expose useful paths. Tool-specific controls and data layouts remain tailored to their task.

## Visual system

Use a neutral paper-like background in light mode and a near-black background in dark mode. Use near-black or near-white for primary text, medium gray for post titles and descriptions, lighter gray for dates and labels, and fine neutral rules between archive rows. Reserve blue for focus and functional states rather than large decorative surfaces.

Use a readable sans-serif, regular body text, compact but not cramped navigation, and restrained heading weights. Avoid all-caps display text, gradients, heavy shadows, neon accents, large rounded cards, and dense ornamental UI on the portfolio pages. Use a consistent 5px radius for interface corners while preserving intentional round indicators and the starfield canvas.

Keep the main archive column around 48rem wide on desktop, with flexible side gutters. Project and About pages may use a wider content measure where their content needs it. On phones, use the available width with consistent side padding; stack the archive toolbar and search field; keep titles and dates legible without horizontal scrolling.

## Starfield background constraint

`src/components/StarfieldBackground.vue` is a protected design element for this revision. Do not edit, replace, disable, or alter its animation settings, cursor response, colors, density, canvas layering, or reduced-motion handling. Keep the application shell transparent to the component and avoid opaque content overlays that hide it. The editorial surfaces should remain readable while the starfield stays visible around and behind the content.

## Interaction and accessibility

Keep semantic headings and landmarks. Give search and navigation controls accessible names. Keep visible keyboard focus. Use proper button elements for filters and pagination, retain disabled states at pagination boundaries, and provide a status message for loading plus an alert for feed errors. Maintain sufficient contrast in both themes. Respect the existing reduced-motion behavior and avoid adding motion to archive rows beyond a short color transition.

## Content and originality

Use the reference only for layout and visual cues. Do not copy Rina Buoy’s logo, name, articles, social identity, links, exact text, or source assets. Keep Ngoytry Lyhuor’s own work and contact information. Preserve Khmer and English labels in the site’s existing language system.

## Implementation files

- `src/assets/editorial-portfolio.css` defines the neutral theme, archive layout, responsive rules, sticky navigation, and portfolio-page surface overrides.
- `src/views/Home.vue` presents the grouped article archive while retaining feed state and interactions.
- `src/components/NavBar.vue` relabels the home destination to Blog and the existing feature menu to Tools.
- `src/App.vue` imports the editorial stylesheet and removes fixed-header compensation because the navigation now occupies normal flow.
- `src/components/StarfieldBackground.vue` remains unchanged.

## Acceptance checks

1. The homepage reads as a compact, year-grouped blog archive on desktop and mobile.
2. Search, topic filters, pagination, loading, retry, error, and no-results states still work.
3. Blog, Projects, About, Tools, language, theme, mobile navigation, install, and update controls remain reachable.
4. Existing project and profile content remains available in both English and Khmer.
5. The starfield and cursor reaction look and behave as before; reduced-motion support remains intact.
6. The homepage remains readable over the starfield and in both light and dark themes.
7. `npm run lint`, `npm test`, and `npm run build` pass, followed by a browser smoke check of the home, About, and Projects pages.
8. Commit the source changes and this plan. Push to `origin/master` as requested in the standing task instruction.
