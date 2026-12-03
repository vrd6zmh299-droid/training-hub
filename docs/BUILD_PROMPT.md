# Build prompt: Training Hub (personal S&C + martial arts log)

> **For Claude Code.** You are building a personal training app for one user, Oscar. Read this whole file before writing any code. Also read the two companion documents in `docs/`:
> - `docs/bjj-progress-research.md`: the research behind the martial arts features.
> - `docs/bjj-app-implementation-spec.md`: the build-facing spec for the BJJ module. Its data model, metrics, algorithms and acceptance tests are binding unless this file overrides them.
>
> Work **one phase at a time** (section 10). At the end of each phase, update `PROGRESS.md`, commit, and stop. Oscar is a beginner-level programmer, so every setup step he must do himself goes in `SETUP.md` as numbered, click-by-click instructions.

---

## 1. What this app is

A single hub for all of Oscar's training:

- **S&C sessions**, logged set by set in the gym, one-handed, on a phone.
- **BJJ sessions**, plus lighter logs for MMA and Muay Thai, using the evidence-based model in the spec.
- **Imported endurance and other activities** from Strava (which receives his Garmin data).
- **Two-way connections**: pull activities and heart-rate data from Strava; push logged sessions to Strava; mirror everything to Notion.

The user is a single athlete (Oscar), not a gym. Where the spec mentions coaches, keep the features but treat "coach" as an optional person Oscar records sign-offs from.

Locale: UK. Use metric units, kg, `DD/MM/YYYY` dates, a 24-hour clock and Europe/London time.

---

## 2. Architecture (decided; don't relitigate)

| Part | Choice | Why |
|---|---|---|
| Front end | Vite + TypeScript + React, installable **PWA** | Runs on his phone like an app and works offline in the gym |
| Storage | IndexedDB via Dexie | Local-first; the app is fully usable with no network |
| Hosting | GitHub Pages (free) | Static; gives a stable HTTPS URL for the Strava OAuth redirect |
| Backend | **One Cloudflare Worker** (free tier) | (a) Strava OAuth token exchange and refresh, which need the client secret; (b) a proxy for the Notion API, which doesn't allow direct browser calls; (c) it holds all secrets |
| Charts | One lightweight library (e.g. Recharts or uPlot) | Keep the bundle small |
| Tests | Vitest | The spec's acceptance tests must run as unit tests |
| Text-to-speech | Browser Web Speech API (`speechSynthesis`) | Free and on-device |

Rules:
- **Local-first.** IndexedDB is the source of truth. Strava and Notion are sync targets fed by a persistent **outbox queue** that retries when the device is online. Never block logging on the network.
- Guard the Worker with a shared secret header (it's a personal app). Keep secrets in Worker secrets, never in the repo or the front-end bundle.
- Keep dependencies minimal. Don't add a dependency without saying why in the commit message.
- Provide **Export all data (JSON)** and **Import (JSON)** from day one, so data can't be lost.

---

## 3. Design for the gym

- Mobile-first, dark mode by default, large tap targets (≥ 48 px), usable one-handed between sets with sweaty hands.
- Number inputs: steppers (± buttons), not keyboards, wherever possible. Weight steps of 1.25 / 2.5 kg are configurable per exercise.
- Logging a BJJ session shell must take **under 20 seconds** (spec §2.2). Logging a set must be one or two taps when it matches the plan.
- Autosave every input immediately. A session can be left and resumed.
- Fewer screens are better. Merge the spec's six screens (§9) into this navigation: **Today · Log · Progress · Plan · Body**, with Skill Map inside Progress. Settings lives behind an icon.

---

## 4. S&C module (Oscar's own requirements)

### 4.1 Exercise library and measurement types
Each exercise has a `measure` that decides which inputs a set shows. Use your own judgement for sensible defaults:

| measure | Set inputs | Examples |
|---|---|---|
| `load_reps` | kg, reps | Back squat, bench, deadlift |
| `bodyweight_plus` | added kg (can be negative for assisted), reps | Pull-ups, dips |
| `reps_only` | reps | Push-ups, sit-ups |
| `time` | seconds (with a built-in timer) | Gi hangs, plank, static grip holds |
| `load_time` | kg, seconds | Weighted carries for time, kettlebell holds |
| `distance` | cm or m | Broad jump |
| `height` | cm | Countermovement jump, box jump |
| `load_distance` | kg, m | Sled push, farmer's carry |
| `intervals` | work s, rest s, rounds, optional surges | MAS intervals, BJJ-specific conditioning blocks (research §Physical preparation) |

Every exercise also has: a name, aliases, a movement pattern (hinge / squat / horizontal push / vertical pull / carry / jump / grip / core / conditioning), equipment (gym or home: kettlebells, parallettes, mats, floor), coaching cues (3–5 short bullets) and a diagram id (§4.5). Seed the library with the hinge/squat/press/pull, grip and jump work the research recommends, plus home-session options using kettlebells, parallettes and mat drills (e.g. shrimping, technical stand-ups, bridges). Oscar can add and edit exercises.

### 4.2 Logging a set
For each set, record:
- **Planned** values (from the plan or the last session) shown as defaults.
- **Actual** value (weight, time or distance per the measure).
- **Target reps** and **successful reps**.
- **Reps in reserve (RIR)**, 0–5+.
- Derived **set RPE = 10 − RIR**, editable if he wants to override it.
- Optional note (e.g. "left knee twinge").

Actions:
- A **"Done as planned"** button logs the set exactly as prescribed in one tap.
- **Bulk adjust**: "+2.5 kg to all remaining sets", "+2.5 kg to all sets of this exercise", and a session-wide "+X% to everything". Use the right unit for the measure (seconds for time, cm for distance).
- **Exercise RPE**: once the exercise's sets are done, show a suggested exercise RPE calculated from the set RPEs. Use the max of the set RPEs weighted toward the final set, and state the formula in the UI's info tooltip. He confirms it or overrides it with one tap.

### 4.3 Session flow
1. **Session paragraph at the top**: a short template-generated summary of today's plan, with suggested weights for each exercise shown *above* the inputs.
2. Exercises as cards. Each card opens with its **exercise summary paragraph** (§4.4), then the set rows.
3. **End of session, entered once**: session RPE, time in gym (auto from start/stop, editable), soreness (1–5), niggles (body-region picker from the spec §8.4 plus free text), and sleep quality (1–5, optional).
4. **Delayed session RPE**: per spec §4.1, session RPE is best captured 20–30 minutes after the session. Pre-fill it at the end of the session but mark it provisional. Show a banner the next time the app opens (≥ 20 min later): "Confirm session RPE". If the browser supports notifications and he has opted in, send one.
5. Session load = session RPE × duration (spec §4.1). It feeds the shared load metrics (§6).

### 4.4 Exercise summaries and read-aloud
- Each exercise card has a summary paragraph built by a **template engine** (free, instant, deterministic). It covers last session's numbers, today's targets, the trend over the last 4 sessions (e.g. "top set up 5 kg in three weeks"), any PR, and one coaching cue.
- **Read-aloud**: when a card scrolls to the centre of the screen (IntersectionObserver), read its summary using `speechSynthesis`. Include a global on/off toggle, a voice and rate picker (prefer an en-GB voice), and don't re-read the same card within a session unless he taps a speaker icon. Cancel speech immediately when he scrolls on.
- **Future self-hosted AI hook.** Implement summaries behind an interface:
  ```ts
  interface SummaryProvider {
    id: string;
    summariseExercise(ctx: ExerciseSummaryContext): Promise<string>;
    summariseSession(ctx: SessionSummaryContext): Promise<string>;
  }
  ```
  Ship `TemplateSummaryProvider` (the default) and a disabled-by-default `OpenAICompatibleSummaryProvider`. The second takes a base URL, model name and optional API key, so it can later point at a self-hosted model (Ollama, LM Studio and llama.cpp all expose an OpenAI-compatible `/v1/chat/completions`). If an AI provider fails or times out (3 s), fall back to the template instantly. Cache generated text per exercise per session. In Settings, add a short note that a local model server must allow the app's origin (CORS). Don't build anything else for this now.

### 4.5 Exercise diagrams and block intros
- Build a **library of hand-authored inline SVG diagrams**, one per seeded exercise. Use a simple, consistent stick-figure style showing the start and end positions, with arrows for the movement direction and one or two labelled cues. Make them theme-aware (use `currentColor`). Generate them yourself as code. No external image APIs and no copyrighted imagery.
- **Block intro screen**: whenever a new training block starts, show a swipeable intro listing every exercise in the block, each with its diagram, cues, measure type and the block's set/rep scheme. He can revisit it from the Plan screen at any time.
- Exercises without a diagram show a neutral placeholder plus an "add image/video link" option.

### 4.6 Blocks and progression
- Programmes are made of **blocks → weeks → sessions → exercises → planned sets**.
- Seed the default 12-week block from the research doc ("A default 12-week block": accumulation → deload → intensification → deload → power/conversion → consolidate or taper). Also offer the sub-elite 9-week (3 × 3-week) variant.
- Suggested weights use a simple, explainable rule, which the UI explains when tapped. For example: all sets hit target reps with RIR ≥ 2 → +2.5 kg (upper body) / +5 kg (lower body); RIR 0–1 on the target → hold; target reps missed → −5%. During deload weeks, use −40% volume (spec §5.3).
- Estimate 1RM (Epley, using RIR-adjusted reps) for trend charts only. Label it "estimated".
- Physical tests (spec §8.1) are logged as special exercises. Show his own trend first and the normative band second.

---

## 5. Martial arts module

Implement `docs/bjj-app-implementation-spec.md` faithfully, with these adjustments:

- **Session kinds**: add `muay_thai`, `mma` and `wrestling` to `SessionKind`. These get a lighter log: rounds, round length, sparring yes/no and intensity, partner familiarity, one focus, "did it work in live rounds?", notes and session RPE. Only BJJ uses the full evidence/skill-state model.
- **Default discipline: no-gi.** Gi stays available. Support a **target competition/bout date**, which drives the Compete phase and the taper logic (spec §5.1–5.2).
- Keep every [Design] rule, the anti-gaming rules (§10) and the "what not to build" list (§12). Use the spec's exact UI copy for readiness and belt timing. Never show a countdown or an estimated promotion date.
- Put the tunable weights (context weights, multipliers, thresholds) in a single `config.ts`, as the spec requires.
- Onboarding asks only for: current belt, stripes, belt start date, disciplines and an optional competition date. Infer the technique inventory from belt (spec §6).
- **Video**: store clips locally (IndexedDB/OPFS) by default, with a size warning. Add a "compare with a clip from ~12 months ago" view (Danaher's year-over-year test).

---

## 6. Shared load, recovery and progress

- One **load model** across all sessions (S&C, BJJ, striking, imported Strava activities): spec §4.2 (acute, chronic, stress ratio, spike flag), §4.3 consistency, §5.3 deload flag. Use the spec's wording. Never call it ACWR.
- **Strava imports** have no RPE. Ask for one with a single-tap 1–10 prompt in a "needs RPE" inbox. Until he answers, estimate RPE from average HR as a fraction of max HR, mark the value *estimated*, and exclude estimated values from any [Evidence]-labelled display.
- Resting HR, if available from a Strava/Garmin import or entered manually, feeds deload condition 5.
- The Progress screen always shows a comparison (this period vs a previous period), per spec §9.

---

## 7. Integrations

### 7.1 Garmin (Fēnix 5X Sapphire)
- Primary route: **Garmin Connect auto-syncs to Strava, and the app reads from Strava.** No direct Garmin API (it's restricted to approved businesses) and no Connect IQ watch app in this build.
- Secondary route: **FIT file import.** Oscar can export a `.fit` file from Garmin Connect and share or upload it to the app. Parse it in the browser with a small FIT parser and extract the start time, duration, HR stream, calories and, for Garmin "Strength" activities, the recorded sets (reps, weight, duration) where present. Offer to merge these into a matching logged S&C session by time overlap.
- Write a short note in `docs/FUTURE.md` about a possible Connect IQ wrist app for logging sets. Don't build it.

### 7.2 Strava
- OAuth 2.0 with scopes `read,activity:read_all,activity:write`. Do the token exchange and refresh in the Worker. The redirect URI is the GitHub Pages URL.
- **Pull**: on app open and on manual refresh, fetch new activities since the last sync. Store a summary of each and, on demand, its HR stream. Show them in the timeline.
- **Push** when a session is finished:
  1. First look for a matching Strava activity (overlapping time ±30 min, e.g. the Garmin-recorded "Strength" or "Training" activity). If one exists, **update it** (name and description) instead of creating a duplicate.
  2. Otherwise **create a manual activity** with the right sport type, start time, duration, a clear name (e.g. "S&C – Lower A (Week 5)" or "BJJ – No-gi, 6 rounds") and a description containing the template summary: the exercise lines with top sets, session RPE and focus.
  3. Make each behaviour toggleable per session kind in Settings, and record the Strava activity id so the session is never pushed twice.
- Respect rate limits: back off on HTTP 429, and use the outbox queue.
- Don't hard-code API facts you aren't sure of. Check the current Strava API docs at build time and note anything that differs from this file in `PROGRESS.md`.

### 7.3 Notion (sync for now; the app is the source of truth)
- A one-way mirror from the app to Notion, through the Worker proxy, using a Notion internal integration token.
- Oscar already has a Notion database called **"BJJ Training Log"**. In Phase 4, read its schema through the API, propose a property mapping in `PROGRESS.md`, and wait for his OK before writing. Create the databases that are missing, e.g. **S&C Sessions** and **S&C Sets** (relation to Sessions), with properties for date, kind, duration, session RPE, load, soreness, niggles, focus, summary text and Strava link.
- Make sync idempotent: store the Notion page id per record and update rather than duplicate. Edits made in Notion don't flow back in this version. Document that clearly.

---

## 8. Data model notes

- Extend the spec's TypeScript types; don't fork them. Add `StrengthSet { plannedValue, actualValue, targetReps, successfulReps, rir, rpe, rpeOverridden, note }`, `ExerciseLog { exerciseId, sets, exerciseRpe, exerciseRpeOverridden, summaryText }`, `Block`, `Week`, `PlannedSession` and `SyncRecord { target: 'strava'|'notion', externalId, lastSyncedAt, status }`.
- Every record has an `id` (ULID), `createdAt` and `updatedAt`, plus a `schemaVersion` for future migrations.

---

## 9. Quality bar

- All 12 acceptance tests in spec §11 pass as Vitest tests. Add tests for: RIR→RPE, the exercise-RPE suggestion, the progression rule, bulk adjust per measure type, the Strava "update instead of duplicate" matching, outbox retry and Notion idempotency.
- Lighthouse PWA installable, works offline (log a full S&C session in airplane mode, then sync later).
- No secrets in the repo. `.env.example` lists every variable.
- Plain-English code comments where logic is non-obvious, since Oscar will read the code.

---

## 10. Phases (one per Claude Code session)

Each phase ends with: tests passing, `PROGRESS.md` updated (what's done, what's next, any decisions or open questions), and a commit. Then **stop and summarise** for Oscar in five lines or fewer.

| Phase | Scope | Done when |
|---|---|---|
| **0. Foundation** | Scaffold the Vite/React/TS PWA, Dexie schema, all types, `config.ts`, navigation shell, export/import JSON, GitHub Pages deploy workflow, `SETUP.md` (GitHub Pages part) | App installs on his phone from the Pages URL |
| **1. S&C logging** | Exercise library and measures, set logging, RIR/RPE, bulk adjust, end-of-session fields, delayed RPE, blocks and progression, session load | He can run a real gym session start to finish offline |
| **2. Summaries, read-aloud, diagrams** | `SummaryProvider` + template engine, read-aloud, SVG diagram library, block intro screen, AI provider stub | Scrolling a session reads each exercise aloud; a new block shows its diagrams |
| **3. BJJ and striking** | The full spec: rounds capture, evidence, skill states, metrics, focus selection, review queue, readiness, belt screen, injuries, video compare | All spec §11 tests pass |
| **4. Cloudflare Worker + Strava** | Worker (OAuth, proxy, shared secret), Strava pull/push with matching, outbox, `SETUP.md` steps for creating the Strava API app and deploying the Worker | A logged session appears on Strava without duplicating the Garmin upload |
| **5. Notion sync** | Schema read, mapping proposal (pause for approval), database creation, idempotent mirror | Sessions appear in Notion and re-syncing creates no duplicates |
| **6. Progress, load and polish** | Progress charts with comparisons, load/deload views, FIT import, needs-RPE inbox, accessibility pass, performance pass | Everything in §9 is met |

If a phase is too big for one session, split it, record the split in `PROGRESS.md`, and stop at a clean, committed point.

**Start now with Phase 0.** Before coding, list in five bullets or fewer any assumption in this file you think is wrong. Then proceed without waiting unless one of them blocks the build.
