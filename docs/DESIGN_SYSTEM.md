# Typeform references and visual working rules

## Evidence and limits

Reference research date: 2026-12-12. Sources: [official website](https://www.typeform.com/), [authenticated creator](https://admin.typeform.com/), [Help Centre](https://help.typeform.com/). Marketing artwork does not establish authenticated-app layout. Assignment scope is in [REQUIREMENTS](REQUIREMENTS.md).

| Surface | Evidence | Implementation and remaining limits |
| --- | --- | --- |
| Workspace | Direct authenticated inspection, computed styles and screenshots | Pale modular shell, system typography, list/grid switch, menus and forms; account/billing/collaboration excluded |
| Builder and picker | Direct authenticated inspection at 1440 x 709 and 1440 x 900 | Header, three columns, outline/endings, grouped picker, short-text canvas and required/help settings matched; all supported controls checked locally |
| Design and preview | Direct authenticated inspection of theme controls and respondent preview | Versioned colors/fonts, centered canvas and footer identity; our bounded settings dialog is a simplification |
| Sharing | Direct authenticated inspection at 1440 x 900 | Centered heading, 628px link/preview card and embed cards; publication controls remain explicit; embed illustrations simplified |
| Respondent | Direct original preview plus official keyboard documentation; local desktop/mobile screenshots | Focused one-question flow, letter keys, answer feedback and footer; exact animation timing and every original type/state were not measured |
| Results | Original navigation reached; detailed capture blocked by approval-review usage quota | Functional local table/detail/summaries/partials are verified; original populated-results layout remains inferred |
| Dark mode | Local visual review and persistent-preference browser check | Creator enhancement using shared tokens; not claimed as a measured original-app dark palette |

A reference-account inspection accidentally published the authorised draft when Share was opened. Public access was then closed and independently verified; publication history remains. See [PROGRESS](PROGRESS.md). Further reference inspection must be read-only; no publication is authorised.

## Measured layout and typography

- Creator system font: -apple-system/BlinkMacSystemFont/Segoe UI/Roboto/Helvetica Neue; base 14px.
- Header 56px; outer gutters 16px; outline and settings approximately 256px each, flexible central region.
- Workspace heading 24px, normal weight; creator shell rgb(247,247,248), primary dark control rgb(60,50,62), secondary text rgb(101,93,103).
- Form canvas: Inter prompt 26px, rgb(42,34,43); description 18px, rgb(84,77,84).
- At 1440 x 900, the selected-question canvas is approximately x298/y257, 844 x 474 (16:9). Local centering, panel split and padding were adjusted against that reference.
- Picker groups include Contact info, Choice, Rating & ranking, Text & Video, Other and form structure. Our supported subset appears within these groups; unsupported features are explicit Coming Soon controls.
- Content/Workflow/Connect navigation, Add content, separate Pages/Endings regions and design settings were observed. Our logic controls implement a smaller forward-only model.

These are observed values, not an asserted official token system. Use customized shadcn/Radix for common controls and purpose-built workspace, builder and respondent components. Default library styling is not the target.

## Identity and assets

Official homepage SVG paths were inspected: mark viewBox `0 0 43 24`, wordmark `0 0 250 55` (header approximately 109 x 25). Those vector references replace the approximate mark/wordmark; favicon derives from the mark. CSS masks allow current-color rendering. Files: `frontend/public/brand/` and `frontend/src/app/icon.svg`. Typeform owns the artwork; no open-source asset license is asserted. Educational attribution is in README.

Form typography uses locally bundled Inter under its SIL Open Font License, not proprietary font files. Creator typography uses the system stack. Icons use Lucide; not every original icon is identical.

Official [keyboard help](https://help.typeform.com/hc/en-us/articles/4410017947412-Keyboard-shortcuts-and-text-formatting-in-Typeform) confirms visible choice-letter shortcuts. Official [theme help](https://help.typeform.com/hc/en-us/articles/4404774861588-Use-themes-to-give-your-form-a-great-design) describes separate question/answer/button/background colors and font controls. The clone implements these bounded features; documentation alone does not establish exact pixels.

## Reliable development verification

1. Record source/date, viewport, content, selected state and evidence class: direct inspection, user capture, documentation or inference.
2. Compare original and clone at matching viewport/zoom/content/state. Correct geometry and typography first, then colors, borders, radius, shadow and icon detail.
3. Use screenshots and computed styles together. Browser-tool captures are local inspection artifacts, not a committed golden-image test suite.
4. Verify keyboard/focus, validation, answer preservation, branching, loading/errors and reduced motion separately; screenshots cannot prove these behaviours.
5. Check narrow viewport overflow and useful control access. Current automated mobile coverage uses Chrome emulation, not real Safari/iOS devices.
6. Update this evidence table when new references resolve an inference. Do not claim exact pixel identity or motion parity without matching evidence.

Local workspace, builder, preview, sharing, results and respondent screens were reviewed at desktop size; public short text and selected creator states were checked at 390 x 844. Functional production-browser journeys complement visual review. Exact screenshot identity, comprehensive accessibility certification and cross-browser parity remain unverified.
