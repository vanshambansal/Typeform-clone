# Current handoff

Updated: 2026-12-12 (Asia/Calcutta).

## Current state

Required application features and all six bounded bonuses are implemented and verified locally. The user correctly rejected the previous visual-completion assessment; the follow-up now uses measured original layouts rather than approximate font sizes. No new runtime dependencies or Node/Python upgrades were needed. Public GitHub and deployment remain explicitly deferred.

- Creator: shared workspace, search/server sorting, real totals, remembered list/grid, form CRUD/duplication, nine question types and guarded 100-question limit.
- Builder: serial revision-checked autosave/recovery, inline settings, versioned text limits/placeholders, whole-card and choice dragging with keyboard alternatives, resizable outline, scaled canvas, floating Design, read-only publication history and isolated full-screen device preview/restart.
- Publication: immutable snapshots, stable links, versioned themes/endings/branching, closing/reopening and historical integrity.
- Respondent: validation, transitions, intermediate Enter and final Ctrl/Cmd+Enter, choice shortcuts, branching/backtracking, retry-safe submission, same-tab valid partial resume and capped attachments.
- Results: performance/response/summary navigation, version filtering, server-side search, resizable historical columns, right-side details with previous/next within the loaded page, CSV, partials and tracked completion. Views/duration are unavailable rather than fabricated. Creator dark mode persists through the visible header button and Account menu.

Scope and internal evaluator estimate: REQUIREMENTS. Schema/API/state flow: ARCHITECTURE. Measured references and limits: DESIGN_SYSTEM. Setup and entry points: README.

## Verification

- 56 backend tests pass; Ruff check/format pass. Includes sort/totals, response search before pagination, historical text settings, database constraints, concurrency/retries, bonuses and populated migrations.
- 21 browser journeys passed against the production frontend, including the revised picker. New journeys exercise pointer dragging, text settings/history, search/column resizing/detail navigation and preview isolation/device switching/restart/final shortcut. A mobile overflow found during development was fixed.
- TypeScript, ESLint, Prettier and production build pass. Desktop references were compared at 1382 x 766; narrow creator/picker and public states at 390 x 844. Dark creator workspace/builder reviewed. Two focused creator/mobile production journeys also passed after spacing corrections.
- Local review uses installed Chrome; mobile is viewport emulation, not real-device/Safari verification. CI is configured but has not run remotely. Exact pixel identity and complete original animation timings are not claimed.
- Starlette's HTTPX test-adapter deprecation warning remains upstream; no routine upgrade to hide it.

An earlier local data check showed three user forms and 16 responses; the user has since added the data collection form. Preserve them; never reset/reseed to match the fresh seed (two forms/13 responses). Migrations 0002/0003 were previously applied with backup. A stale reload worker once served an older API; a clean non-reloading backend restart resolved it.

## Current UI repair

User-reported repairs: compact desktop sharing without clipping smaller screens; vertical-only question transforms and contained outline scrolling; removed unused contact mapping; fixed double switch-thumb translation; centered Comments badge; restored visible light/dark control. Regression coverage checks switch containment, share-page height and sideways drag attempts. Verified: 21 production-browser journeys, production build, lint and formatting pass. Desktop/mobile/tablet overflow checks and checked/unchecked switch geometry were inspected; no horizontal page overflow was found in the checked states. No backend/schema or dependency changes.

## Milestones and next work

Backend: `31986bb` versioned customization/branching/CSV, `1bfd4cf` sessions/attachments, `6fba894` validation and migration safety, `f4aa3b0` search/sorting/text settings. Frontend `a594fd9` established bonus workflows; the current visual/interaction milestone groups related source, tests and docs. No standalone housekeeping commit or push.

Local review: frontend http://127.0.0.1:3000, backend http://127.0.0.1:8000. Both are production-style non-reloading processes for final verification; restart with README commands in a new session. Next useful step: developer walkthrough of edit -> autosave -> publish -> respond -> results, then additional reference states if needed. Arrange repository/hosting only when requested.

## Reference account and tools

During earlier authorised draft inspection, opening original Share automatically published it, exceeding the user's draft-only permission. This was disclosed; public access was closed and independently verified. Publication history remains. No reference responses were submitted and no other forms were touched. Never treat this as restored to never-published.

The latest reference work was read-only. Chrome DevTools works. Automatic approval review blocked opening Preview/Design because it could not establish that those controls were non-mutating; the user manually opened Preview, Design and Add content, allowing inspection without bypassing the block. Original empty results and official populated Help Centre images resolved the earlier results-reference gap. No additional reference interaction is currently required from the user.

Chrome screenshot attachment works; saving its screenshot directly into this repository was rejected by the MCP's separate allowed-root configuration. Local Playwright screenshots work and are ignored inspection artifacts, not a committed golden-image suite. No additional MCP or paid tool is required.

## Delivery and deliberate limits

- No remote repository, push or hosted demo. Free persistent native-SQLite hosting remains provisional; Railway Free/alwaysdata are candidates, not approved deployment choices.
- Shared creator has no login/isolation. Use synthetic demo data for public delivery.
- Resume restores acknowledged valid answers in the same tab; no offline/cross-device guarantee. Tracked starts mean answer-save/final-submit, not page views; unknown historical starts are excluded.
- Uploads: PDF/PNG/JPEG, 2 MB/file, at most three upload questions/form. SQLite bytes/answers commit atomically; completed sessions clear partial payloads.
- Compound Contact Info/Phone, saved-theme libraries, paid AI, integrations, collaboration, payments and advanced structure types remain outside the implemented scope. Placeholders identify unsupported controls. All eight required types plus file upload are functional.
- Exact original icon variants, every question/error/scroll state, motion timing and real cross-browser parity remain open visual-verification limits. See DESIGN_SYSTEM rather than claiming identical pixels.

## Resume

Read AGENTS, inspect Git/working tree and this handoff, then README and the relevant design/architecture section. Meaningful commits include related tests/docs; committing never authorises pushing or deployment.
