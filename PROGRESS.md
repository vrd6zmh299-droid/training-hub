# Progress

## Status

| Phase | State |
|---|---|
| 0. Foundation | ✅ Done (03/12/2026) |
| 1. S&C logging | ✅ Done (03/12/2026) |
| 2. Summaries, read-aloud, diagrams | ⏭ Next |
| 3. BJJ and striking | — |
| 4. Cloudflare Worker + Strava | — |
| 5. Notion sync | — |
| 6. Progress, load and polish | — |

---

---

## Phase 0 — Foundation (done)

**Built**
- Vite 7 + React 19 + TypeScript (strict) PWA via `vite-plugin-pwa`
  (precaches everything; works in airplane mode; "new version, reload"
  banner instead of silent mid-session updates).
- All data types in `src/types/`: the spec's model extended (not forked)
  with `StrengthSet`, `ExerciseLog`, `Block`, `Week`, `PlannedSession`,
  `SyncRecord`, `OutboxItem`, `ImportedActivity`, plus striking kinds
  (`muay_thai`, `mma`, `wrestling`) and their lighter `StrikingLog`.
  Every record has a ULID `id`, `createdAt`, `updatedAt`, `schemaVersion`.
- `src/config.ts`: every tunable from the spec (context weights,
  multipliers, Wilson z, skill-state thresholds, review intervals, load and
  deload thresholds, readiness weights and caps, required categories, belt
  timing, progression rule, test norms, Strava/outbox/AI timeouts).
- Dexie schema v1 with 23 tables (`src/db/db.ts`).
- Export all data (JSON) and Import (JSON) with **merge** (newest
  `updatedAt` wins) or **replace** modes; video optional (base64-encoded).
  On phones, export uses the share sheet so it can go straight to Files.
- Persistent-storage request on launch, with status shown in Settings.
- Navigation shell: Today · Log · Progress · Plan · Body, Settings behind
  the top-right icon. Dark by default; light/system option. ≥ 48 px targets,
  safe-area aware.
- UK locale helpers: `DD/MM/YYYY`, 24-hour clock, Europe/London (BST-aware).
- GitHub Actions workflow: test → build (base path from repo name) → Pages.
- `SETUP.md` Part 1 (GitHub Pages and installing on the phone), `.env.example`,
  `docs/FUTURE.md` (Connect IQ wrist app; Web Push for delayed RPE).

**Verified**
- 18 unit tests pass (ULID, UK time incl. BST, backup round-trip / merge /
  replace / video blobs / validation, routes, kind families).
- In headless Chromium (iPhone 13 profile) with the Pages base path:
  manifest served, service worker takes control, all tabs navigate, export
  downloads a valid backup, app reloads with the network **off**, no console
  errors.
- Not yet verified: install on Oscar's actual phone (needs the repo pushed
  and Pages enabled — `SETUP.md` Part 1).

## Phase 1 — S&C logging (done; 1a and 1b both landed in one session)

**Built**
- **Exercise library**: 46 seeded exercises across all 9 measure types
  (barbell main lifts, grip, jumps, core, kettlebell/parallette home work,
  mat drills, conditioning intervals, and the 6 spec §8.1 physical tests).
  Each has 3–5 cues, pattern, equipment, gym/home, body half, load step
  (1.25 kg presses, 2.5 kg lower body, 4 kg kettlebells). Seeding only adds
  missing ones, so edits are never overwritten. Add/edit/hide in
  Plan → Exercise library.
- **Set logging** (`src/screens/session/`): one line per set, a big
  **Done as planned** button (one tap), then a one-tap RIR prompt if RIR is
  unknown. Tap a set to edit with ± steppers (tap the number to type).
  Typing a value into set 1 carries it to later sets with no value. Count-up
  timer for timed holds. Per-set note. RPE = 10 − RIR, with a one-tap override.
- **Bulk adjust**: ±step to remaining sets, +step to all sets (also
  corrects logged sets), and a session-wide ±% that rounds to each
  exercise's step. Each uses the measure's own unit (kg / s / cm / m / reps).
- **Exercise RPE**: suggested once all sets are done, with the formula in
  an info tooltip; confirm with one tap or pick your own.
- **End of session**: session RPE (provisional), time in gym (auto,
  editable), soreness 1–5, niggles (body-region picker incl. all spec §8.4
  regions, side where relevant, free text), sleep 1–5, notes.
- **Delayed RPE**: an in-app "Confirm session RPE" banner from 20 minutes
  after finishing, plus an opt-in notification while the app is running.
  Confirming recalculates load.
- **Session load** = RPE × minutes, stored on the session and
  recalculated on every edit.
- **Blocks**: default 12-week and sub-elite 9-week templates, each with
  Full body A/B, Conditioning and an optional Home session every week.
  The Plan tab shows week-by-week phase, focus, testing and sessions;
  Today shows this week's sessions with ✓ ticks and a **Start** button.
- **Progression rule** with a "why?" explanation on every exercise card
  (+2.5/+5 kg, hold, −5%, %1RM on a rep-scheme change, deload −40% sets).
  Estimated 1RM uses Epley with RIR-adjusted reps and is always labelled
  "estimated".
- **Physical tests** on the Body tab: your latest result versus the
  previous one first, research ranges second.
- Autosave: every tap writes to IndexedDB, so a session can be left and
  resumed (Today shows **Resume**).

**Verified**
- 58 unit/integration tests pass: RIR→RPE, exercise-RPE suggestion,
  every branch of the progression rule, bulk adjust per measure, Epley,
  finish/load/delayed-RPE timing, block templates, carry-over editing, and a
  data-level run of block → session → sets → finish → confirm → next
  session suggests +5 kg (plus deload cutting 3 sets to 2).
- In headless Chromium (iPhone 13) with the network **off**: chose a block,
  started Full body A, typed 100 kg (carried to sets 2–3), bulk +2.5 kg,
  Done as planned ×2, confirmed exercise RPE, used the hold timer, reloaded
  mid-session and resumed with nothing lost, finished with RPE, soreness and
  a left-knee niggle, then saw the RPE banner 25 min later (simulated) and
  confirmed it. No console errors.
- Not yet verified on Oscar's real phone in a real gym.

---

## Decisions (and deviations from the brief)

1. **Duplicate merge is per kind family.** Spec §10 / test 12 says sessions
   within 60 minutes merge. In a hub that also holds S&C, that would merge a
   lift into the BJJ class after it. Merge only within the same family
   (`kindFamily()` in `src/types/session.ts`: bjj / striking / snc /
   endurance / recovery). Test 12 will be implemented for same-family
   sessions, plus a test that cross-family sessions don't merge.
2. **Delayed-RPE notifications.** A closed PWA can't fire a timed local
   notification without a push server. Phase 1 will rely on the in-app
   "Confirm session RPE" banner and only notify while the app is open or
   backgrounded. Real Web Push via the Worker is noted in `docs/FUTURE.md`.
3. **Exercise RPE formula** (`config.exerciseRpe.finalSetWeight` = 0.6):
   `0.6 × final set RPE + 0.4 × hardest set RPE`, rounded to 0.5. (The
   Phase 0 note said "max of hardest and a weighted mean", but that always
   equals the hardest set, so it ignored the final-set weighting the brief
   asks for.)
4. **No router or state library.** Five tabs + Settings use a 20-line hash
   router; Dexie is the state store.
5. **Dependencies:** runtime = `react`, `react-dom`, `dexie` only. Dev =
   `vite`, `@vitejs/plugin-react`, `typescript`, `vitest`, `vite-plugin-pwa`
   (service worker + manifest), `fake-indexeddb` (lets Dexie run in tests),
   `@types/*`. ULID is hand-written (30 lines) to avoid a dependency.
   Vitest 5 is used because v3/v4 pull in a `tinypool` with a critical
   advisory; `npm audit` still lists moderate, build-time-only issues in
   workbox's `glob`, which never ship to the phone.
6. **Strava-derived data stays out of the AI summary provider by default**
   (Strava API terms restrict AI use). To be confirmed against the live docs
   in Phase 4.
7. **Repo visibility:** public is required for free GitHub Pages. Only code
   is in the repo; data and secrets never are.
8. **"Done as planned" and RIR.** One tap logs the planned numbers. RIR is
   copied from the previous set if there is one; otherwise a one-tap RIR row
   appears. A blank RIR makes the progression rule *hold* rather than guess.
   If the plan has no weight yet (first time, or no 1RM), the button reads
   "Enter weight" instead.
9. **Deload = same weight, fewer sets** (3 → 2, 4 → 2), per spec §5.3's
   "−40% volume". Weeks in the template aren't pre-trimmed; the trim happens
   when the session starts.
10. **%1RM only when the rep scheme changes** (e.g. 3×5 → 4×3). Within a
   scheme, the +/hold/− rule drives the weight. %1RM needs history, so
   week 1 of a first block asks Oscar to pick a starting weight.
11. **Strength tests are 3RMs, not 1RMs** (Oscar's request, 03/12/2026).
   Squat, bench and deadlift tests log the heaviest clean set of 3; the Body
   screen shows the 3RM and, only for comparing with the research norms
   (which are 1RM × body mass), its Epley estimated 1RM. Schema v2 archives
   the old 1RM test exercises so they leave the pickers; nothing is deleted. The spec's norms are in ×bodyweight; the
   comparison will use body weight once it's captured (Phase 3 onboarding).
12. **Single athlete id** `"me"`; no Athlete record is needed until Phase 3
   onboarding.

13. **Notion history import (one-off, read-only).** The 8 "BJJ Training
   Log" rows (26/10–01/12/2026) were converted to a normal backup file and
   imported via Settings → Import → Merge. The file is **not** in the repo
   (personal data). Ids are `notion-<page id>`, so re-importing never
   duplicates, and a sync record remembers each Notion page for Phase 5.
   Assumptions: start 12:00 unless Notion gave a time; missing duration =
   0 (no load); farmer carry 20 kg × 30 m (Notion said 30–40 m); exercise
   RPE taken from Oscar's notes where given ("5/6" → 5.5, baseline "RPE 7–8"
   → 7.5). Added exercises seen in the log: split squat, single-arm row,
   Pallof press, neck isometrics, Copenhagen plank, ab wheel.
14. **Progression with imported history.** Imported sets have no RIR, so
   the rule uses the exercise RPE instead (RIR ≈ 10 − RPE); with neither,
   it holds and says so. Increases round **up** to a weight that exists
   (e.g. 2 kg dumbbell steps: 34 + 2.5 → 38).

## Open questions for Oscar

- Is a week of **2 gym sessions + 1 conditioning + 1 optional home
  session** right? Exercises can be swapped per session in the app, but
  the template itself is in `src/domain/snc/templates.ts`.
- Do you own fixed-weight kettlebells (4 kg jumps assumed) and micro-plates
  (1.25 kg steps assumed on presses)? Both are editable per exercise.

## Next: Phase 2 — Summaries, read-aloud, diagrams

- `SummaryProvider` interface + `TemplateSummaryProvider` (replaces the
  simple paragraph in `src/domain/snc/paragraph.ts`): last session, today's
  target, 4-session trend, PRs, one cue.
- Read-aloud via `speechSynthesis` + IntersectionObserver, en-GB voice
  picker, rate, global toggle, speaker icon to replay.
- Hand-authored SVG stick-figure diagrams for every seeded exercise
  (ids already set as `diagramId`), placeholder + link for the rest.
- Block intro screen (swipeable) on block start and from Plan.
- Disabled-by-default `OpenAICompatibleSummaryProvider` with 3 s fallback.
