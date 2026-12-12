# Current handoff

Updated: 2026-12-12 (Asia/Calcutta).

## Current state

Core application and all six bounded assignment bonuses are implemented locally. The user correctly rejected the earlier visual-completion assessment; a measured visual correction and interaction-refinement milestone is now in progress. No new runtime dependencies or Node/Python upgrades were needed. Deployment and public repository publishing are explicitly deferred by the user.

- Creator: shared workspace, search, persisted list/grid preference, create/rename/duplicate/delete, nine question types, inline settings, pointer/keyboard reorder and guarded 100-question limit.
- Builder: serial revision-checked autosave, failure recovery/navigation guards, fresh editor re-entry without overwriting active edits, live canvas and isolated desktop/mobile preview.
- Publication: immutable definitions, stable links, versioned theme/ending/branch settings, closing/reopening and historical results integrity.
- Respondent: keyboard/choice-letter navigation, animated transitions, validation, branching/backtracking, retry-safe submission, valid partial-answer resume in the same tab and capped attachments.
- Results: version filters, historical detail, summaries, CSV, partial list/detail, tracked completion rate and attachment downloads. Creator dark mode persists.

Scope/limits are in REQUIREMENTS and README; database/API/state flow in ARCHITECTURE; reference evidence in DESIGN_SYSTEM. Unsupported integrations, collaboration, payments and embed widgets remain explicit Coming Soon controls.

## Verification

- 56 backend tests passed, including the added workspace sort/totals, completion figures, literal response search before pagination, historical text settings and malformed setting rejection.
- Previous production baseline: 16 browser journeys passed. Current development run: 18/19 passed; its mobile overflow failure was fixed and the focused mobile/device-preview checks pass. Final production verification of all 20 journeys is pending.
- TypeScript, ESLint, Prettier, Ruff and production build passed. The final attachment remove/reselection, appearance and mobile checks passed; creator dark-mode headers, outlines and results were also visually reviewed.
- CI is configured but has not run remotely. Browser checks use local Chrome; mobile tests emulate a viewport. No deployed or exact-pixel verification is claimed.
- Upstream Starlette emits an HTTPX test-adapter deprecation warning; tests pass. No dependency upgrade was introduced just to hide it.

Migrations 0002/0003 were applied locally with a pre-migration database backup; existing user-edited demo forms/responses were preserved. A backend restart verified readiness and retained both local demo forms with 15 responses. Fresh seed defaults are two published forms/13 responses; do not reset local data to match fixtures.

## Work and next steps

Backend milestones: `31986bb` (versioned customization/branching/CSV), `1bfd4cf` (sessions/attachments), and `6fba894` (incomplete-draft validation, malformed uploads and populated migration safety). The frontend milestone groups bonus integrations, correctness repairs, reference-based styling, regression journeys and related documentation. Routine documentation is not committed separately.

Local review uses the production frontend at `http://127.0.0.1:3000` and backend at `http://127.0.0.1:8000`; processes may need restarting in a new session. Use README commands. Next: review the application with the developer and walk through edit -> autosave -> publish -> respond -> results; arrange repository/hosting only when requested.

Current refinement work: reference-based header/workspace/outline/settings, scaled canvas typography, floating Design panel, full-screen device preview, respondent sizing/progress/explicit final shortcut, Results navigation/table/detail, whole-card and choice dragging, panel/column resizing, text settings, search and sorting. Backend contracts/tests are verified; frontend final checks, documentation and coherent commits are pending. A development reload watcher once left an older API schema serving requests; a clean non-reloading backend restart resolved it.

## Reference-account incident and access

During authorised inspection of the empty reference draft, opening the original Share tab automatically published it. This exceeded the user's draft-only permission. The incident was disclosed immediately. Public response access was closed through the original settings, then a fresh unauthenticated page verified the form-closed message. No responses were submitted and no other forms were touched. Publication history remains; this is not restored to a never-published draft.

Chrome DevTools reconnected and authenticated workspace/builder/design/preview/sharing references were inspected. Further original results capture was blocked by automatic approval-review usage quota, not a safety finding. Do not bypass that block through another browser channel. Local browser verification remains available. Future original-account inspection must remain read-only.

## Delivery and operational limits

- No remote repository, push or deployment exists. Free persistent native-SQLite hosting selection and restart/redeployment storage checks remain deferred; Railway Free/alwaysdata are candidates, not approvals.
- Shared creator has no login/data isolation. Use synthetic data in any hosted demonstration.
- Resume is acknowledged valid progress in the same tab/session, not offline or cross-device recovery. A tracked start means save/final-submit, not page view; legacy responses are excluded from the tracked denominator.
- Uploads: PDF/PNG/JPEG, 2 MB/file, at most three upload questions/form. SQLite bytes and answers commit together; partial payloads are cleared on completion.
- Exact original results appearance, complete motion measurements and real cross-browser/device verification remain limits, not completed claims.

## Resume

Read AGENTS, inspect Git/working tree and PROGRESS, then follow README and the relevant architecture/design section. Never wipe/reseed automatically. Meaningful commits include their related tests and docs; committing does not authorise pushing or deployment.
