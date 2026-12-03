# Tea Gallery Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans. The assigned implementer executes only the bounded implementation stage; independent-dev-review governs final acceptance.

**Goal:** Deliver a polished animated drink gallery from the user's 50 genuine Tencent ratings.
**Architecture:** Buildless static site in `dist/`; local Motion UMD and ES modules. Single snapshot JSON; no backend or live sync. Native dialog, accessible controls, original vector/CSS tea art.
**Tech Stack:** HTML, CSS, JavaScript, Motion 14.14.0; Node built-in tests, existing Python Playwright/Chrome for browser verification.
**Spec:** `design-system/tea-gallery/MASTER.md` (binding design and acceptance criteria).

## Global Constraints
- Preserve 14 brands and 50 scores; original evidence in `sources/tencent-ratings-2026-12-03.json`.
- No fabricated prices/photos/reviews, no Tencent writes, no live-sync claim, no new app frameworks.
- Main owns `.openai`, design docs, publication and preview; implementer owns `dist`, tests, local run scripts, README and third-party notices. Do not revert others' edits.
- Do not create additional worktrees. Empty new project, no pre-existing code; reuse this checkout. No commits until main prepares Sites source publishing.
- User explicitly opted out of questions: make bounded design decisions and continue.

## Review Focus
- Asynchronous source-sheet loading was already resolved by re-reading all sheets; use saved final evidence, not the earlier partial counts.
- Empty brand and unmatched search must not produce undefined random picks or trap focus.
- Duplicate drink names across brands must have unique worksheet/row IDs.
- Stale animations during rapid input must not restore removed cards or reorder results incorrectly.
- Reduced-motion changes and mobile widths must not leave invisible content, overflowing controls or infinite movement.

## Task 1: Complete static gallery and verifiable interactions (single cohesive feature)
**Files:** create `dist/index.html`, `dist/styles.css`, `dist/app.js`, `dist/data.json`, `dist/vendor/motion.js`, vendor license, minimal pure-data module if helpful, `tests/`, `README.md`; source evidence stays read-only.
**Interfaces:** JSON contains source URL, snapshot date, all brand metadata and entries with id/brandId/brand/name/score/sourceRow. Filter/sort/random helpers consume entries and visible UI state and return only matching source entries. UI reads data.json and updates a native dialog.
- [ ] Write runnable unit tests first: 50 records, 14 brands, 5 perfect ratings, mean 3.788, zero 古茗 records; exact correspondence with source; queries trimmed and matched against name/brand; stable numeric ordering; duplicate-name IDs unique; random respects empty/filtered inputs.
- [ ] Run tests and record initial expected failures.
- [ ] Vendor Motion 14.14.0 official dist and MIT license; implement normalized data and pure filter/sort logic.
- [ ] Implement design system in actual page: hero art, inline stats, searchable branded gallery, animated filters/reordering, details and random pick. All controls functional.
- [ ] Add a browser test using existing Playwright, covering acceptance criteria 2–4 and data-error/retry; save desktop/mobile/detail/empty screenshots to `evidence/` and performance JSON. Start server bound to 127.0.0.1 port 4173 if free; main controls final preview/stop.
- [ ] Run `node --test tests/*.test.mjs` (or equivalent actual provided command), `python tests/browser_test.py`, and syntax checks. View actual screenshot outputs. Record commands, pass/fail, any unverified checks.
- [ ] Document local serving, static data update, source attribution, current limitations and reproducible tests. No fake deployment URL.

## Final acceptance and publication (main)
- [ ] Review actual rendered screenshots; dispatch fresh read-only reviewer with spec, plan, source evidence, full candidate and verification commands.
- [ ] Return defects to implementer if necessary; fresh reviewer per revision, maximum three rounds.
- [ ] After PASS, use native Sites workflow to commit/push/package exact approved candidate and publish owner-private. Verify deployment result and open it. If publishing blocked, deliver verified local result and state exact blocker.
