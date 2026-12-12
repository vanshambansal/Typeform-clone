# Feature coverage

## Required application scope

| Requirement | Implementation |
| --- | --- |
| Form builder | Title, ordered questions, inline text/help editing, required settings, add/delete/duplicate and pointer/keyboard drag sorting |
| Eight types | Short text, long text, multiple choice, dropdown, email, number, yes/no, rating |
| Live preview | Scaled canvas plus disposable desktop/tablet/mobile runtime preview and restart |
| Creator workspace | Draft/published status, response counts, create/rename/duplicate/delete, search/sort and list/grid |
| Public collection | Explicit publish/close/reopen, stable public URL, no respondent login |
| Respondent UX | One question at a time, transitions, progress, keyboard/letter navigation, validation, backtracking, thank-you after persistence |
| Results | Historical response table/detail, search, version filters and per-question summaries |
| Seed and documentation | Opt-in two-form/13-response seed, setup, stack, schema/API, assumptions and screenshot gallery |
| Delivery | Public source on GitHub, Vercel frontend and Azure VM API with persistent native SQLite; verification is recorded in [Testing](TESTING.md) |

## Six bonuses

| Bonus | Supported scope |
| --- | --- |
| Branching | Equality rules on yes/no, choice or dropdown; forward question/ending targets; authoritative server path validation |
| Themes | Three font choices, solid background and question/answer/button colors, published per version |
| CSV | Version-specific full export; historical labels, quoting, UTF-8 BOM and formula-safe text |
| Partial tracking | Valid-answer same-tab resume, separate partial list/detail, deduplicated tracked completion rate |
| Uploads | One PDF/PNG/JPEG per upload question, 2 MB/file, maximum three upload questions/form; atomic SQLite storage/download |
| Dark mode | Light by default; persistent creator appearance from header icon/account menu; public forms use their published theme |

## Additional usability

Character limits/placeholders, custom ending text, resizable outline/results columns, choice dragging, publication history, previous/next response detail, serial autosave recovery and conflict protection.

## Boundaries

The creator is a shared workspace without login/isolation. Preview never records responses. No offline drafts or cross-device resume. Unknown historical starts are excluded from tracked completion; views/duration are unavailable. Integrations, collaboration, payments, embeds, AI and advanced original question types are labelled placeholders. Exact pixel/motion parity and comprehensive cross-browser certification remain unverified.
