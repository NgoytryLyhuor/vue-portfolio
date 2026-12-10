# UX/UI review and redesign plan

Your portfolio has a memorable dark “Observatory” look, a clear identity, Khmer and English support, and a useful collection of Cambodian tools. The main design problem is priority: the homepage gives the tool directory most of the attention, while your professional story, strongest work, and a direct way to contact you are less prominent. The reference site is effective because it explains its purpose quickly, then guides visitors through proof, details, and a next step. Apply that sequence to your portfolio without copying its AI gateway content or pricing layout. [1] [2]

This review covers the live homepage, Projects page, About page, shared navigation, and related Vue components in the repository. The recommendations retain your established brand and focus on making the site work better for both portfolio visitors and people in Cambodia who use your tools. [1] [3]

## What is working now

The dark navy palette, restrained star field, fine borders, and compact technical labels create a recognizable visual system. The wide name treatment on the homepage makes your identity easy to spot. The About page adds a real portrait, work history, technical skills, education, and language information. Keep these as brand assets, while improving the balance between decorative labels and readable content. [1] [5] [7]

The site already has useful building blocks: Khmer and English language controls, theme selection, searchable project and article lists, category grouping, route-specific page titles, and a persistent footer directory. The 15 tools are a differentiating body of work, not a distraction to remove. They need to sit alongside a clearly defined professional portfolio instead of replacing it. [3] [5] [6]

The reference homepage’s useful pattern is its sequence: a short promise, one primary action, a visual explanation, proof of supported integrations, practical steps, and a final action. For your site, translate that into: who you are and what you build, selected work with real previews, useful civic tools, then articles and contact. The reference’s restrained hierarchy and purposeful spacing are worth adapting; its plans and service-specific claims are not. [2]

## Highest-priority improvements

### 1. Make your professional work the first thing visitors can explore

The homepage currently leads with a large name and a short introduction, then moves directly into the digital tools. Its large hero panel leaves much of the right side visually empty, while the tool section begins before a visitor has seen a featured client project. Put a compact featured-work preview into that open hero space, or place a strong selected-work section directly under the hero. [1] [5]

Lead with a clear, specific statement such as **“Full-stack developer building useful web products for Cambodia.”** Follow it with one short supporting sentence naming your strongest relevant skills and the kind of problems you solve. Keep your name as the main heading, but make the role and value proposition understandable without reading the entire introduction.

Use **View selected work** as the primary button. Use **Contact me** as the second action. Keep **About / résumé** as a quieter third link. The current homepage buttons send visitors to projects, profile and experience, and tools; adding an explicit contact action gives prospective employers and clients a direct next step. Use an email link if you want to publish an address, or link to LinkedIn if that is your preferred contact channel. [1] [5]

Use the open hero space for a real artifact: a CONSA Tech screenshot, a collage of two or three tools, or a single strong product preview. Avoid adding generic stock imagery. Add a concise caption that identifies your role and the result. If you have not confirmed measurable outcomes, describe the shipped features and technologies instead of inventing numbers.

Keep the small “available for work” and location indicators only if they are current. Add a visible date or “updated” label to the work-history section if the information changes often. Present the numeric highlights below the main message, and make their wording clear. For example, explain what “15 civic tools” counts and whether “3+ years” describes total professional experience or a different period. [1] [5] [7]

### 2. Stop the app-install prompt from covering important content

The live install banner sits over the bottom-right of the page. In the captured homepage and Projects page it overlaps tool content and the project-card action area. This is a real obstruction, not just visual clutter. The install component is fixed to the viewport and uses a high stacking order. [1] [4] [8]

Do not show an install banner immediately on top of a new visitor’s first screen. Prefer a small inline install invitation after the visitor has explored the page, or place the install action in the footer or a tools menu. If you keep a floating prompt, show it only after a clear delay or meaningful interaction, keep it out of the primary action zone, and remember dismissal for a reasonable period. On narrow screens, use a compact bottom sheet that never covers a button, form field, or card action. Test the closed and open states at desktop and mobile widths.

The navigation also offers “Install App,” while the floating card repeats the installation prompt. Keep only one persistent install entry point. Keep update and cache-management controls out of the main user-facing navigation unless they are genuinely needed by visitors; these are maintenance actions and compete with portfolio navigation. [1] [6] [8]

### 3. Separate client projects from the utility directory

The Projects page reports one project and offers search plus category filters, but the repository’s client-project data currently contains one production entry: CONSA Tech Cambodia. Meanwhile, the homepage presents 15 tools in a separate directory. A visitor can reasonably expect “Projects” to show the full range of your work, so the current separation makes the site feel more limited than it is. [1] [3] [4] [5]

Choose one of these structures and make the labels explicit:

- **Recommended:** Keep **Selected work** for client and personal case studies, and label the tool area **Cambodia tools** or **Tools for everyday life**. Link both clearly from the main navigation.
- If you want all work in one place, create a unified project catalogue with clear filters for **Client work**, **Personal projects**, and **Cambodia tools**. Mark live products and archived experiments with accurate status labels.

For the current single-client listing, remove or de-emphasize search and category controls until there are enough items to filter. One item does not need a search bar or an “All / Client Production” filter. Use that space to introduce the project and its case study instead. Retain filters when the collection is large enough that users benefit from them. [1] [4]

Add a local case-study page for CONSA Tech. The card currently provides an external live-site link and a Studio/admin link. Put **View case study** first, the public site second, and remove or demote the admin link from the primary visitor journey. A strong case study explains the client’s need, your role, the key design or engineering decisions, the final product, and any verified outcome. Include the actual screenshot already used on the card, plus a mobile screenshot if available. [1] [3] [4]

Several tool tiles use emoji or gradient illustrations instead of product screenshots. Replace these placeholders gradually with cropped screenshots of the real interfaces. Use one image ratio, consistent crop and scale, descriptive alt text, and a fallback if an image fails. Prioritize the most distinctive tools, such as the Khmer calendar, vehicle-tax guide, or currency converter. Make sure screenshots show a real, useful state rather than a blank shell. [1] [5]

## Recommended homepage flow

Use this order to connect the reference’s explanatory clarity with your own portfolio content:

1. **Header:** Your name or logo, Selected work, Tools, About, and Contact. Keep language and theme controls available but visually secondary.
2. **Hero:** Your name, role, one-sentence value proposition, location or availability where relevant, and two clear actions: View selected work and Contact me.
3. **Featured work:** One client case study and one or two strong personal projects, each with an actual preview, your role, a short description, a small technology list, and a meaningful action.
4. **Cambodia tools:** A concise introduction, category links, and a small featured set. Add **View all tools** for the full directory.
5. **About and experience:** A concise profile and selected professional experience, with a résumé link if you have a current file ready to share.
6. **Articles:** Keep the blog, but place it after the work and tools that make your portfolio distinct. Limit the homepage preview to a few recent or selected articles.
7. **Contact close:** Repeat one direct way to reach you, plus LinkedIn and GitHub. Keep the full utility directory in the footer or a dedicated tools page rather than letting it dominate every page.

The homepage currently renders a 12-article feed with tag search, tag controls, and pagination. That is useful when someone wants to read your writing, but it creates a long secondary section after the tools directory. Show a small, editorially selected preview on the homepage and let the blog page handle the full feed, search, and pagination. [1] [5]

## Page-by-page recommendations

### Homepage

Keep the distinctive dark background and subtle star detail, but reduce visual competition around the content. The small all-caps and monospaced labels work well as metadata. Reserve them for categories, dates, and section labels. Use larger, more comfortable type for the introduction, card descriptions, and buttons. On the captured page, much of the supporting copy and metadata is very small relative to the main heading. [1] [5]

Give the hero a single focal point. A project screenshot or an arrangement of actual app thumbnails can fill the open visual area while showing evidence of your work. Keep decorative orbital lines and stars faint, and do not place them behind text where they reduce contrast. Avoid adding animation just to fill space.

Reduce the number of tools shown in the first homepage pass. Group them under plain-language categories such as **Public services and transport**, **Finance**, and **Environment**. Add a short descriptor and a visible **View all 15 tools** link. Preserve the useful feature labels, but give each group enough vertical breathing room. Use consistent cards with a screenshot or clear icon, title, one-line benefit, and a full-width or clearly visible action.

Make the count, label, and visual design match. If the home page says **15 tools**, verify that the number matches the rendered directory in both languages. If two cards represent the same product area, explain the difference in their names and descriptions. Keep article and tool searches visibly separate, with labels that say what each search covers. [1] [5]

### Projects / selected work

The page header provides a title, supporting description, result count, search box, and category controls before the project card. The structure is clear, but the current project count of one makes those controls feel like empty catalogue furniture. Shorten the top panel and bring the case study upward. [1] [4]

The CONSA preview is a strong real image, and the wide image-plus-details layout is a useful case-study pattern. Increase the image’s visual priority, ensure its crop presents the most important part of the site, and make the next step obvious. Put **View case study** or **Visit live site** first. Treat technologies as supporting metadata rather than a long row of equal-weight pills. [1] [4]

Do not expose a link that goes nowhere or points to a placeholder. The source data contains `github: '#'`; make sure the UI hides it or replace it with a real, relevant repository. When the code cannot be shared, omit the GitHub action and say that the source is private only if that information helps the visitor. [3] [4]

Add a helpful empty state if you retain search and filters. Explain that there are no matching projects and provide a clear reset action. Keep the result count tied to the filtered list. Test filter state after a search is cleared and after users switch categories.

### About and résumé

The About page already includes the key ingredients of a résumé: a profile, work timeline, technical skills, education, languages, and contact links. The current presentation is dense, and the work entries contain several long bullets. Recruiters should be able to scan role, organization, dates, and your contribution quickly. Reduce each experience to a few concrete, plain-language accomplishments. Use a result only when you can substantiate it. [1] [7]

Use the top profile block for a short introduction and direct actions. Keep LinkedIn and GitHub, then add **Email me** or a current downloadable résumé if you are comfortable publishing them. The current “Quick Contact” block links to LinkedIn only. If the About page has a separate “Contact” jump link, verify that it leads to an actual contact section, form, or channel. [1] [7]

Make experience order and date ranges easy to scan. Use consistent date formatting and a readable contrast for the timeline metadata. Avoid describing yourself as “available for work” if that status is not current. Verify the displayed experience count against the roles and dates shown on this page.

Skill cards currently present technologies as a visual grid. Group them by practical use, such as backend, frontend, data, and deployment. Avoid progress bars that imply measured skill percentages unless you can explain what the scale means. For language levels, use the label itself, such as Native or Working proficiency, rather than a mostly filled bar that suggests false precision. [7]

### Navigation and shared shell

The fixed header includes primary page links, a tools menu, app installation, language controls, and theme control. On a wide screen, keep primary portfolio navigation visible and move less-used controls into a small, predictable secondary area. On mobile, keep the menu button easy to tap and make the open menu easy to close with Escape and by choosing a route. Keep a visible focus state and preserve the skip-to-content link. [1] [6]

Rename links so visitors know what they will find: **Selected work** is clearer than a generic Projects label if it contains only client and personal case studies. Use **Tools** for the civic utility catalogue. Add **Contact** if direct contact is a conversion goal. Highlight the current location without relying only on color or an underline.

Keep the Khmer / English control, but make both choices large enough to tap and give the buttons accessible names that clearly state the destination language. Check long Khmer labels at narrow widths. Let users keep their selected language across pages, as the current preference storage intends, and verify that each page has complete translations rather than a mixture of languages. [1] [6]

The footer is comprehensive, with identity, main routes, and grouped tool links. Keep it as a directory. Reduce repeated links if the same 15 tools are already shown in full above it, and place the contact action where it is easy to find. [1] [3]

### Civic tools and other routes

Treat the 15 tools as a family of products, with shared layout rules but different interactions for each task. The repository has separate tool views for calendars, calculators, directories, maps or location services, weather, and other data screens. A visitor should know what each tool does, what information it needs, and what it will show before entering data. [3]

For calculators, put required inputs first, label units and defaults, explain assumptions near the result, and distinguish the primary calculation action from reset or share actions. Show validation beside the relevant field, preserve values when it helps iteration, and make the result easy to read on a phone.

For directories and lookup tools, give users a prominent search or location selector, useful filters, a clear result count, and a meaningful no-results state. Put critical details such as addresses, phone numbers, fees, and dates in a stable, scannable format. For data tools such as weather, air quality, currency, fuel, and crypto, show the data source and last-updated time near the result, along with a clear loading state and a useful error state.

Use the same label, button, card, field, badge, and spacing rules throughout. Keep any tool-specific color for meaning—such as positive/negative movement or air-quality levels—and do not rely on color alone. Check long translated values, tables, charts, and number formatting on small screens.

## Visual system to keep and refine

Keep the navy background, cyan-blue action color, soft borders, and subtle star-field accents as your brand signature. Build a small set of shared design tokens for background, surface, primary text, secondary text, border, accent, success, and warning colors. Apply the same values in both light and dark themes. Check small text against its background in both themes; muted labels should remain readable, not just decorative.

Use a consistent content width and spacing scale. Give the hero and section headings generous room, then keep related content tightly grouped. Use a small set of corner radii instead of giving every nested card its own border and rounded container. Reserve bright accent gradients for the primary action, active selection, and a few meaningful states.

Keep the star-field and technical labels as atmosphere. Do not let the word “Observatory,” status chips, counters, or tiny uppercase annotations become more prominent than your work. Maintain stable image dimensions to prevent cards from jumping while screenshots load. Use real product screenshots and consistent crops across the homepage and project pages.

## Accessibility and interaction details

Keep the visible keyboard focus treatment and skip link. Confirm that the skip link lands on a main content element with the expected ID. Give icon-only controls names that describe their action. Ensure every input has an associated label, not only a placeholder. Use semantic headings in order, announce search-result changes where practical, and distinguish active page or category without color alone. [3] [5] [6]

Respect reduced-motion preferences. The app uses animated page transitions and decorative motion in some components. Keep motion short and optional, and remove nonessential movement when `prefers-reduced-motion` is set. Make sure buttons and links are not so small that they are difficult to tap on a phone. Avoid applying a global transform to every active link or button when it can make the interface feel jumpy. [3] [9]

Check that fixed UI never hides focused elements, form controls, card actions, or the bottom of a page. This is especially important for the app-install banner and the back-to-top control. Give banners an obvious close control and a sensible dismissal behavior. [1] [8]

## Suggested rollout order

### First: high-impact fixes

1. Move the app-install prompt out of the primary content area and remove duplicate install actions from prominent locations.
2. Add a direct contact action to the homepage hero and make selected work the leading content after the hero.
3. Clarify the separation between client case studies and Cambodia tools.
4. Make the Projects page fit its one-item content until the case-study collection grows.
5. Use a small set of real screenshots to replace the most visible placeholder tool art.

### Next: content and consistency

1. Write a concise case study for CONSA Tech and include your role, process, shipped work, and verified outcomes.
2. Tighten the About-page experience bullets and add a current résumé link if available.
3. Shorten the homepage tool preview and move the complete catalogue to its own page or clearly labeled section.
4. Reduce the homepage article feed to a few selected entries and keep full search and pagination on the blog.
5. Standardize type sizes, spacing, buttons, and card actions across routes.

### Final quality checks

Review the homepage, selected work, About page, and one example from each tool type at desktop, tablet, and narrow mobile widths. Test both language modes and both color themes. Verify that cards and filters work with keyboard input, all visible actions go to useful destinations, no fixed banner overlaps content, and each loading or empty state gives the visitor a next step.

## References

[1]: https://ngoytry-lyhuor.vercel.app/ "Ngoytry Lyhuor portfolio live homepage"
[2]: https://api.laalaa.me/ "Laalaa Gateway reference website"
[3]: https://github.com/NgoytryLyhuor/vue-portfolio "Vue portfolio repository"
[4]: https://github.com/NgoytryLyhuor/vue-portfolio/blob/master/src/views/ProjectView.vue "Project listing view"
[5]: https://github.com/NgoytryLyhuor/vue-portfolio/blob/master/src/views/Home.vue "Portfolio homepage view"
[6]: https://github.com/NgoytryLyhuor/vue-portfolio/blob/master/src/components/NavBar.vue "Shared navigation component"
[7]: https://github.com/NgoytryLyhuor/vue-portfolio/blob/master/src/views/About.vue "About and experience view"
[8]: https://github.com/NgoytryLyhuor/vue-portfolio/blob/master/src/components/InstallAppBanner.vue "App install banner component"
[9]: https://github.com/NgoytryLyhuor/vue-portfolio/blob/master/src/App.vue "Shared application layout and transitions"
