# Progress

## Status

| Phase | State |
|---|---|
| 0. Foundation | ✅ Done (03/12/2026) |
| 1. S&C logging | ⏭ Next |
| 2. Summaries, read-aloud, diagrams | — |
| 3. BJJ and striking | — |
| 4. Cloudflare Worker + Strava | — |
| 5. Notion sync | — |
| 6. Progress, load and polish | — |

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
3. **Exercise RPE formula** (for Phase 1, recorded in `config.exerciseRpe`):
   `max( hardest set RPE , weighted mean where the final set counts ×2 )`.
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

## Open questions for Oscar

- What should the GitHub repo be called (default `training-hub`)? Once it
  exists and is attached to the session, Claude can push the code.
- Roughly how many S&C sessions a week, and gym-only or some at home?
  (Sets the default plan in Phase 1; there's a sensible default if not.)

## Next: Phase 1 — S&C logging

Likely too big for one session; planned split:

- **1a.** Exercise library seed (all measures, cues, home options), set
  logging UI with steppers and "Done as planned", RIR→RPE, exercise-RPE
  suggestion, autosave/resume, end-of-session fields, delayed RPE banner,
  session load.
- **1b.** Blocks → weeks → planned sessions; seed the default 12-week and
  sub-elite 9-week templates; progression rule with "why?" explanation;
  bulk adjust (per measure); deload −40% volume; estimated 1RM (Epley,
  RIR-adjusted); physical tests as special exercises.
