---
name: verify
description: Verify changes to the spreadsheet importer and produce an HTML report with Playwright screenshots and videos. Use when asked for a verification report or visual evidence that a change works.
---

# Verify

Produce a readable HTML report that explains what changed, why it matters, and what the importer did when exercised.

## Identify what to verify

- Inspect the requested diff, requirements, and relevant tests. If the scope is open, use the changes under review in the current worktree. Record the comparison and identify the user-visible outcomes that matter.
- For each outcome, identify a journey, the expected result, and an observable check. Cover the main flow and any changed error or edge behavior that matters to the request.
- Create a unique ignored run directory under `.scratch/verify/`, with `index.html` and an `assets/` subdirectory for evidence.

## Exercise the importer and record evidence

1. Use the repository's Node and pnpm versions from `package.json`. Start the checkout's Storybook with `pnpm run start` and use the relevant story under `src/`. Check the server URL and checkout before recording. If no story exercises the required importer props, create a temporary local fixture in the run directory that renders the checkout's `ReactSpreadsheetImport` with those props. Use synthetic CSV or XLSX inputs and keep test-only source in the run directory. The importer can run locally without authentication or a database.
2. Drive the real user path with Playwright and use stable locators such as roles and accessible names. Wait for the state that establishes the outcome. Check promised side effects independently, for example by inspecting the submitted callback data or a downloaded file. For a blocked action, verify the state stays put or the callback stays uncalled. Report any fixture substitutions alongside what was observed.
3. Use the installed `@playwright/test` package for a temporary capture script. Read `playwright.config.ts` for local browser and server conventions. Use `page.screenshot()` for meaningful states and a browser context with `recordVideo` for changed interactions and their results. Between every pair of consecutive visible actions, explicitly pause for at least **100 ms**. Hold states long enough to read, including the final result. Keep recording pauses separate from readiness waits and assertions. Close each context to finalize its video before collecting it.
4. Save media in `assets/` under descriptive names. For behavior with no browser surface, run focused checks and include the actual results. If a browser, fixture, or service is unavailable, mark the affected check as blocked with the specific cause and keep any evidence already captured.

## Write and check the report

- Lead with a short summary of the user-visible changes, the comparison, and the test environment. For each journey, show what you did, the expected and observed behavior, and whether it passed, failed, or could not be verified. Include the names and results of supporting automated checks you actually ran.
- Place evidence next to the outcome it supports. Use captioned screenshots with descriptive alt text and embedded videos with playback controls and direct local links. Use relative asset paths and a responsive layout with readable typography, clear headings, and text status labels.
- Close browser sessions and stop processes started only for the run, including after failed attempts. Leave shared services running and keep the report and media available.
- After cleanup, open the finished report and confirm the layout is readable, screenshots render, and videos play and show the intended action sequence and final state. Check that the summary matches the observed results and identifies any verification gaps. Return a clickable link to `index.html` and summarize the result and gaps.
