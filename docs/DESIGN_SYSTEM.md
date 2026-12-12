# Typeform references and visual working rules

## Evidence and limitations

Initial research and authenticated inspection have been completed. Reference sources:

- [Typeform website](https://www.typeform.com/): public product presentation; marketing pages are not authenticated-app layout specifications.
- [Typeform application](https://admin.typeform.com/): user signed into a dedicated reference context and explicitly authorised using its empty New form draft. Workspace, question picker and short-text builder have now been directly inspected; results/publishing remain to inspect. No reference form will be published without separate authorisation.
- [Typeform Help Centre](https://help.typeform.com/): official workflow and feature documentation. Documentation descriptions do not establish exact current pixels or motion.
- Assignment PDF: requires close UI/UX similarity and the one-question-at-a-time respondent flow; see [requirements](REQUIREMENTS.md).

Do not describe uninspected layouts/interaction timings as facts. Direct measurements below guide implementation; final comparative acceptance remains pending.

## Direct measurements (2026-12-12, 1440 x 709 CSS viewport)

- Creator system font: -apple-system/BlinkMacSystemFont/Segoe UI/Roboto/Helvetica Neue, base 14px.
- Builder header: 56px high. Outer gutters: 16px. Left outline: 256px; contextual settings: approximately 256px; flexible central canvas.
- Workspace uses a pale gray modular shell and a default list view with grid toggle. Heading: 24px, normal weight.
- Creator panels/navigation: rgb(247,247,248), rounded surfaces; primary dark control: rgb(60,50,62); secondary text rgb(101,93,103).
- Builder form content uses Inter: question prompt 26px, rgb(42,34,43); description 18px, rgb(84,77,84). Use openly licensed Inter, not proprietary font files.
- Picker is a large rounded dialog with Search and grouped Contact info, Choice, Rating & ranking, Text & Video, Other, and form-structure choices. Implement our supported subset in these groups; unsupported items are clearly unavailable.
- Actual Content/Workflow/Connect navigation, Add content toolbar, Pages outline and separate Endings region were observed. AI creation, billing and paid controls are outside our functional scope.

## Research conclusions and approved direction

The essential journey is creator form management -> builder/question configuration -> preview -> publication/share link -> public answering -> submitted responses and summaries. Its required behaviour is captured in REQ-02 through REQ-10; the approved implementation is in ARCHITECTURE.

Use customised shadcn/ui and appropriate Radix primitives for common controls such as dialogs, menus, switches, tooltips and popovers. Compose the workspace, question picker, builder, canvas and respondent interface specifically for Typeform. Default component-library styling is not our fidelity target.

Tailwind, CSS variables and targeted custom CSS are the agreed styling direction. Typography, spacing, colour, borders, shadows, radii, focus, hover and disabled states must come from explicit references where possible; do not invent an official Typeform token system.

## Reference capture needed

| Surface | States and interactions to capture |
| --- | --- |
| Workspace | Empty/populated forms, status/counts, create/rename/duplicate/delete menus and dialogs |
| Builder | Selected question, question list, picker, type-specific settings, help/required controls, reorder and save feedback |
| Preview/publication | Desktop/mobile preview where available, exit controls, publish feedback, link sharing and unpublish state |
| Respondent | All eight question types; empty, entered, invalid and completed states; forward/back movement, progress and thank-you |
| Results | Empty/populated submissions, individual response and per-question summary |

For each reference, retain source/date, viewport, content, selected state and evidence label: **direct inspection**, **user-provided capture**, **official documentation** or **inference**. Screenshots/recordings provided by the user are useful where authenticated access is unavailable. Storage location for future reference assets can be selected when capture begins.

## Verification approach

1. Establish a reference and required states before implementing an important screen.
2. Match viewport, content and interaction state for side-by-side or overlay comparison.
3. Correct overall layout and typography before smaller spacing, icon and surface details.
4. Check focus, keyboard behaviour, validation, transitions and answer preservation separately from screenshot similarity. Include small-screen usability and reduced-motion behaviour where relevant.
5. Record what was checked and any deliberate simplification. Preserve approved screenshots as later comparison baselines.

Browser automation, computed styles, accessibility snapshots and screenshots can support inspection. Static screenshots cannot verify persistence or keyboard behaviour. Functional browser checks and visual review are complementary; exact similarity is not yet demonstrated.

## Implemented visual checks

Local workspace, selected-question builder, results and public short-text screens were inspected at 1440 x 900. Public short text was also inspected at 390 x 844; automated checks cover mobile overflow and backwards answer preservation. Creator spacing, panel widths and typography follow the measured references above. Results/sharing layouts and transition timings are interpretations pending authenticated comparison, not official measurements. Secondary text was adjusted to the measured creator palette for readability.

The dedicated Chrome DevTools reference connection later returned `Transport closed`; further original-app inspection is currently unavailable. Playwright remains functional for the local app. No side-by-side screenshot baseline or exact pixel match is claimed. Inter is bundled under its SIL Open Font License in `frontend/public/fonts/OFL.txt`.

## Follow-up identity audit (2026-12-12)

Direct public-site inspection found inline SVG brand artwork: an icon with viewBox `0 0 43 24` and a wordmark with viewBox `0 0 250 55` (rendered approximately 109 x 25 in that header). Source: [official homepage](https://www.typeform.com/). This is a public marketing reference; confirm the creator/respondent variant before using it as the app baseline. Current CSS mark, text wordmark and favicon are approximations and require correction.

Official [keyboard documentation](https://help.typeform.com/hc/en-us/articles/4410017947412-Keyboard-shortcuts-and-text-formatting-in-Typeform) confirms letter shortcuts for visible choice labels. The clone currently shows labels without implementing those shortcuts. Official [theme documentation](https://help.typeform.com/hc/en-us/articles/4404774861588-Use-themes-to-give-your-form-a-great-design) confirms separate question/answer/button/background colors and font controls; the clone's Design control remains a placeholder.

Next comparison pass: capture the original and clone at the same CSS viewport, zoom, content and state; compare layout/type first, then logo geometry, icon stroke, borders, radii, shadows, hover/focus/disabled states and transition timing. Keep screenshot comparisons for each surface and verify interactions separately. Exact fidelity remains an acceptance target, not a demonstrated result.
