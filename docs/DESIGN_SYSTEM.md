# Typeform references and visual working rules

## Evidence and limits

Reference research date: 2026-12-12. Sources: [official website](https://www.typeform.com/), [authenticated creator](https://admin.typeform.com/), [Help Centre](https://help.typeform.com/). Marketing artwork does not establish authenticated-app layout. Assignment scope is in [REQUIREMENTS](REQUIREMENTS.md).

| Surface | Evidence | Implementation and remaining limits |
| --- | --- | --- |
| Workspace | Direct authenticated inspection, computed styles and screenshots | Pale modular shell, system typography, list/grid switch, menus and forms; account/billing/collaboration excluded |
| Builder and picker | Direct authenticated inspection; latest builder measurements at 1382 x 766, plus user screenshots | Forms breadcrumb, navigation, toolbar, outline/endings, scaled canvas and pinned/scrolling settings revised; nine supported types are a subset of the original picker |
| Design and preview | Direct authenticated inspection of open panels at 1382 x 766 | Floating non-modal My themes/Gallery panel and full-screen device preview; three presets and one form's configuration rather than a separate saved-theme library |
| Sharing | Direct authenticated inspection at 1440 x 900 | Centered heading, 628px link/preview card and embed cards; publication controls remain explicit; embed illustrations simplified |
| Respondent | Direct original preview plus official keyboard documentation; local desktop/mobile screenshots | Focused one-question flow, letter keys, answer feedback and footer; exact animation timing and every original type/state were not measured |
| Results | Direct original empty performance/responses screens; populated table and detail from official Help Centre images | Secondary navigation, metrics, search, table and right-side detail revised; populated original application data was not inspected directly |
| Dark mode | Local visual review and persistent-preference browser check | Creator enhancement using shared tokens; not claimed as a measured original-app dark palette |

A reference-account inspection accidentally published the authorised draft when Share was opened. Public access was then closed and independently verified; publication history remains. See [PROGRESS](PROGRESS.md). Further reference inspection must be read-only; no publication is authorised.

## Measured layout and typography

- Creator system font: -apple-system/BlinkMacSystemFont/Segoe UI/Roboto/Oxygen/Ubuntu/Cantarell/Fira Sans/Droid Sans/Helvetica Neue; base 14px. Typical controls use 14px/20px; workspace heading 24px/31.92px, normal weight.
- Header 56px; outer gutters 16px; outline and settings approximately 256px each, flexible central region.
- Workspace heading 24px, normal weight; creator shell rgb(247,247,248), primary dark control rgb(60,50,62), secondary text rgb(101,93,103).
- Primary control rgb(60,50,62), secondary text rgb(101,93,103), shell rgb(247,247,248), View plans rgb(23,119,103). Common controls are 32px high with 8px radius; shell panels use 12px radius.
- The original canvas renders a **1024 x 576 stage and scales it**, rather than shrinking individual font declarations. Nominal Inter prompt 26px/34px, description 18px/24px, content width 720px. Default new-form background #fafafa; shadow `0 0 1px 2px rgba(89,86,93,.04)`.
- At 1382 x 766, the reference stage is about 782 x 439.875 (scale .763671875). Its title box starts x416.078/y370.429, width549.844, height25.965. Local equivalent measured x416.078/y370.488 with the same width/height. This confirms this geometry, not every screen's pixel identity. Earlier unscaled font comparisons were misleading.
- Description is 8px below the title; answer region is 32px below the description. Text answers use nominal 26px/34px plus 8px vertical padding and a 1px inset underline. Narrow creator viewports use a readable layout instead of a miniature desktop stage.
- Full-screen preview has a 64px device toolbar and 16px side/bottom gutters. Reference 720px prompt starts x331/y286.5; local x331/y287 at the same viewport. Answer starts y352.5 (local353), height50. Desktop/tablet/mobile and restart controls do not persist preview answers.
- Design panel: x431/y100, width544, approximately235px high, 12px radius and 3px outline shadow rgba(84,80,88,.09). Header48px, tabs48px and library rows64px. Local panel follows these measurements; theme editor/gallery contents are bounded implementations.
- Pages/Endings have a draggable separator and internal scrolling. Local thin gray scrollbars and scroll-edge shadows approximate the observed treatment; exact shadow behaviour across all original scroll states was not measured.
- Picker groups include Contact info, Choice, Rating & ranking, Text & Video, Other and form structure. Our supported subset appears within these groups; unsupported features are explicit Coming Soon controls.
- Latest picker reference: 960 x 696 at x211/y35; 56px tabs, 208px sidebar, 32px body padding, category grid with 16px column/24px row gaps, 40px heading areas, 36px category rows and 38px sidebar rows. Local outer bounds match at 1382 x 766. Recommended items, search and six categories follow that arrangement; unsupported rows have Coming Soon labels/tooltips and a diamond marker. App logos and some question icons are simplified.
- Content/Workflow/Connect navigation, Add content, separate Pages/Endings regions and design settings were observed. Our logic controls implement a smaller forward-only model.

These are observed values, not an asserted official token system. Use customized shadcn/Radix for common controls and purpose-built workspace, builder and respondent components. Default library styling is not the target.

## Results and interaction references

Official [Working with your responses](https://help.typeform.com/hc/en-us/articles/360029253732-Working-with-your-responses) supplies populated UI references: [table](https://help.typeform.com/hc/article_attachments/52768859274516) and [response detail](https://help.typeform.com/hc/article_attachments/38145132864276). The table has a search/filter toolbar, grid borders, historical question columns and choice chips; detail opens on the right with previous/next controls. Our detail navigation stays within the loaded results page. Search runs before server pagination; CSV explicitly exports the selected version in full.

The directly inspected original opens Results on Form performance, with Smart Insights, Form performance, Response summary and Responses navigation. Local views and time-to-complete show an em dash because they are not tracked; submissions and tracked starts/completion use real counts. No fabricated engagement figures.

Final submission uses Ctrl/Cmd+Enter; Enter advances intermediate questions and inserts a newline in long text. Whole-card question dragging, keyboard drag handles, choice dragging, panel resizing and result-column resizing are checked independently from visual comparisons. Publication history is a read-only list of existing immutable snapshots, not draft undo/restore.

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

User-requested usability correction: the shared appearance control is visible in the header as well as the account menu. The unused contact-mapping section is removed. Desktop sharing uses compact vertical spacing to fit at 1382 x 766; narrow/short screens retain normal scrolling rather than clipping content. Switch thumbs use a single transform; question dragging is constrained visually to the vertical outline.
