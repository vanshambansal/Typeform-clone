# Typeform references and visual working rules

## Evidence and limitations

Initial research has been completed, but this is not a measured reproduction specification. Reference sources:

- [Typeform website](https://www.typeform.com/): public product presentation; marketing pages are not authenticated-app layout specifications.
- [Typeform application](https://admin.typeform.com/): authenticated application reference. The earlier browser session redirected to login; current private workspace, builder and results screens have not been fully directly verified.
- [Typeform Help Centre](https://help.typeform.com/): official workflow and feature documentation. Documentation descriptions do not establish exact current pixels or motion.
- Assignment PDF: requires close UI/UX similarity and the one-question-at-a-time respondent flow; see [requirements](REQUIREMENTS.md).

Do not describe inferred private layouts, fonts, dimensions, colours or animation timings as inspected facts. Exact app font families, tokens and screen measurements are still pending reference capture. No authenticated reference screenshots or approved visual baselines are stored in this repository yet.

## Research conclusions and approved direction

The essential journey is creator form management -> builder/question configuration -> preview -> publication/share link -> public answering -> submitted responses and summaries. Its required behaviour is captured in REQ-02 through REQ-10; its technical implementation is still undecided.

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
