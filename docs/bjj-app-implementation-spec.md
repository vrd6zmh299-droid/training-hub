# BJJ Training Tracker — Implementation Specification

**Audience:** an AI coding assistant (Claude) implementing the app.
**Purpose:** translate the research in `bjj-progress-research.md` into concrete data structures, metrics, algorithms and UI rules.
**Status of claims:** sections marked **[Evidence]** are derived from cited research. Sections marked **[Design]** are product decisions inferred from that research and are not empirically validated. Do not present [Design] rules to end users as scientific fact.

---

## 1. Product thesis

Three sentences, because they should constrain every feature decision:

1. Jiu-jitsu athletes cannot perceive their own improvement because everyone around them improves at the same rate, so relative performance stays flat.
2. Therefore the product's core job is **to make change visible against a stable comparison** — past self, unfamiliar partners, and recorded events — not to gamify attendance.
3. The product measures and suggests. The coach promotes. Never let a score imply a belt is owed.

The top-ranked reason students quit is that they cannot tell whether they are improving, and a peer-reviewed study of 228 practitioners found competence — feeling skilled — was the top training motive ([Jitsai](https://www.jitsai.com/gyms/research/)). Danaher's version: "We have an extremely inaccurate perception of ourselves" ([Danaher](https://letsbjj.com/en/news/news-20250927-guide-danaher-four-keys-submission-rate/)).

---

## 2. Non-negotiable design principles

**[Design]**

1. **Evidence over opinion.** Every skill claim is backed by a recorded event. A self-rating can exist, but it is displayed separately and never averaged into a performance score.
2. **Low friction or nothing.** Logging a session must be possible in under 20 seconds. Anything requiring more than three taps per round will not be used in a real gym.
3. **Small samples are silent.** No success rate is shown below n = 8 attempts. Show "collecting evidence" instead. Use a Wilson lower bound so 1/1 does not look like 100%.
4. **Compare like with like.** A success against a white belt and a success against a brown belt are different evidence. Partner belt, gi/no-gi and familiarity must be captured or inferred.
5. **One focus at a time.** The plan engine surfaces at most three active focus areas, ideally one primary. Breadth is a later-phase objective.
6. **Never imply promotion.** Readiness is a signal for a conversation with a coach, with a persistent disclaimer and a coach sign-off step.

---

## 3. Domain model

**[Design]** TypeScript-style. Field names are suggestions; keep the semantics.

```ts
type Belt = 'white'|'blue'|'purple'|'brown'|'black';
type Discipline = 'gi'|'nogi';
type SessionKind =
  | 'bjj_technique' | 'bjj_positional' | 'bjj_sparring' | 'bjj_open_mat'
  | 'competition' | 'strength' | 'conditioning' | 'cardio' | 'mobility' | 'recovery';

interface Athlete {
  id: string;
  birthYear?: number;
  sex?: 'f'|'m'|'x';
  weightKg?: number;
  weightClass?: string;
  belt: Belt;
  stripes: 0|1|2|3|4;
  beltStartDate: string;          // ISO date
  academyId?: string;
  coachId?: string;
  disciplines: Discipline[];
  goals: Goal[];
  injuryHistory: Injury[];
}

interface Session {
  id: string;
  athleteId: string;
  kind: SessionKind;
  start: string;                  // ISO datetime
  durationMin: number;
  discipline?: Discipline;
  rpe?: number;                   // 1..10, session RPE, asked 20-30 min post
  rounds?: Round[];
  drills?: DrillBlock[];
  strength?: StrengthBlock[];
  conditioning?: ConditioningBlock[];
  mobility?: MobilityBlock[];
  notes?: string;
  videoClipIds?: string[];
  // derived
  loadAU?: number;                // rpe * durationMin
}

interface Round {
  id: string;
  sessionId: string;
  partnerId?: string;
  partnerBelt?: Belt;
  partnerFamiliarity?: 'regular'|'occasional'|'new';   // "new" = first 3 rolls
  startPosition?: PositionId;      // if positional round
  endPosition?: PositionId;
  outcome?: 'win'|'loss'|'draw'|'sub_win'|'sub_loss'|'points_win'|'points_loss';
  submissionsFor: SubmissionEvent[];
  submissionsAgainst: SubmissionEvent[];
  sweepsFor: number;
  sweepsAgainst: number;
  passesFor: number;
  passesAgainst: number;
  escapesFor: number;             // escaped a bad position
  pinsHeld: number;
  intensity?: 1|2|3;              // flow / moderate / hard
  clipId?: string;
}

interface SubmissionEvent {
  techniqueId: TechniqueId;
  attempted: boolean;
  completed: boolean;
  fromPosition: PositionId;
  // captured only when the athlete tags it; otherwise inferred from round aggregate
}

interface DrillBlock {
  techniqueIds: TechniqueId[];
  reps: number;
  resistance: 'cooperative'|'light'|'moderate'|'full';
  minutes?: number;
}

interface StrengthBlock {
  exercises: { name: string; sets: number; reps: number; loadKg?: number; rpe?: number; velocity?: number }[];
}

interface Injury {
  id: string;
  region: BodyRegion;
  side?: 'left'|'right'|'central';
  mechanism?: 'traumatic'|'overuse'|'unknown';
  occurredAt: string;
  severity: 1|2|3|4|5;
  returnToTrainingAt?: string;
  notes?: string;
}

interface Goal {
  id: string;
  horizon: '3m'|'6m'|'1y'|'3y';
  type: 'skill'|'performance'|'physical'|'participation';
  statement: string;              // must be behavioural and observable
  metricKey?: string;
  targetValue?: number;
  dueAt?: string;
  status: 'active'|'achieved'|'missed'|'retired';
}
```

### 3.1 Position taxonomy

**[Design]** Positions are nodes with a `role` (top/bottom/neutral) and an explicit rank used for the hierarchy score. IDs must be stable.

```ts
interface PositionNode {
  id: PositionId;
  name: string;
  role: 'top'|'bottom'|'neutral';
  rank: number;        // 0 = worst for the occupant, 10 = best
  parent?: PositionId;
}
```

Core set (extend, don't rename):

| id | name | role | rank |
|---|---|---|---|
| `back_control` | Back control | top | 10 |
| `mount` | Mount | top | 9 |
| `knee_on_belly` | Knee on belly | top | 8 |
| `side_control` | Side control | top | 7 |
| `north_south` | North-south | top | 7 |
| `turtle_top` | Turtle (top) | top | 6 |
| `half_guard_top` | Half guard (top) | top | 6 |
| `guard_top` | Guard (top) | top | 5 |
| `leg_entanglement_top` | Leg entanglement (top) | top | 5 |
| `neutral_standing` | Standing neutral | neutral | 5 |
| `guard_bottom` | Guard (bottom) | bottom | 4 |
| `half_guard_bottom` | Half guard (bottom) | bottom | 4 |
| `leg_entanglement_bottom` | Leg entanglement (bottom) | bottom | 4 |
| `turtle_bottom` | Turtle (bottom) | bottom | 3 |
| `side_control_bottom` | Side control (bottom) | bottom | 2 |
| `north_south_bottom` | North-south (bottom) | bottom | 2 |
| `knee_on_belly_bottom` | Knee on belly (bottom) | bottom | 1 |
| `mount_bottom` | Mount (bottom) | bottom | 1 |
| `back_control_bottom` | Back control (bottom) | bottom | 0 |

Sub-positions (guard families, pins) hang off these as `parent` with the same role and rank. Do not create a flat list of 60 positions for beginners; reveal sub-positions progressively by belt.

### 3.2 Technique taxonomy

**[Design]** Each technique declares where it starts and ends. That is what turns a move list into a graph.

```ts
interface Technique {
  id: TechniqueId;
  name: string;
  category: 'submission'|'escape'|'sweep'|'pass'|'takedown'|'back_take'|'pin'|'transition';
  from: PositionId[];
  to: PositionId;
  gi: boolean;
  nogi: boolean;
  beltIntroduced: Belt;
  priority: 1|2|3|4|5;    // 1 = highest percentage / taught first
  aliases?: string[];
}
```

Seed priority from match data at white and blue belt ([Bournemouth](https://eprints.bournemouth.ac.uk/32250/7/full_548b4060f984be99373810dcf90ccbd3_styled.pdf)):

- Submissions by attempt share: armbar 34%, triangle 21%, cross-collar 12%, kimura 8%, rear choke 7%.
- Success rates among those: rear choke 75%, cross-collar high, armbar moderate, triangle lowest at 22%.
- Passes: knee slice, knee pin and bullfighter account for 93% of white-belt pass attempts; bullfighter is the most successful overall.
- Takedowns: guard pull is 50% of attempts at 94% success; single leg attempts rise at blue belt.

So the default white-belt curriculum must include: armbar and triangle from guard, cross-collar choke, rear choke from back, knee slice and bullfighter passes, hip bump and scissor sweeps, and the four core escapes. Anything else is optional enrichment.

### 3.3 Skill state

**[Design]** Never store the state as an editable field. Derive it from evidence so it cannot be gamed by tapping a badge.

| State | Derivation rule |
|---|---|
| `unseen` | no evidence records |
| `introduced` | ≥1 cooperative drill block |
| `drilled` | ≥10 resisted reps (resistance ≥ moderate) |
| `live` | ≥5 live attempts (positional or free round) |
| `reliable` | Wilson LB ≥ 0.35 over ≥10 live attempts within 90 days |
| `competition_proven` | ≥1 completed instance in a competition-tagged session |
| `lapsed` | previously ≥ `live`, no evidence in 120 days |

### 3.4 Evidence record

**[Design]** One table, append-only. This is the analytical backbone.

```ts
interface Evidence {
  id: string;
  athleteId: string;
  techniqueId: TechniqueId;
  sessionId: string;
  at: string;
  context: 'drill_coop'|'drill_resisted'|'positional'|'free_round'|'competition';
  attempted: number;
  succeeded: number;
  partnerBelt?: Belt;
  partnerFamiliarity?: 'regular'|'occasional'|'new';
  discipline?: Discipline;
  clipId?: string;
}
```

Context weights for confidence (used in scoring, not in the raw rate):

| Context | Weight |
|---|---:|
| `drill_coop` | 0.2 |
| `drill_resisted` | 0.4 |
| `positional` | 0.8 |
| `free_round` | 1.0 |
| `competition` | 1.5 |

Multipliers: unfamiliar partner ×1.2; opponent one belt higher ×1.3; two or more belts higher ×1.5. These are [Design] weights, not measured constants. Keep them in one config object so they can be tuned.

---

## 4. Metrics

### 4.1 Session load

**[Evidence]** Session-RPE is validated for combat sports and correlates with heart-rate-derived load at r = 0.52–0.95 ([RPE review](https://pubmed.ncbi.nlm.nih.gov/28933715/)).

```
sessionLoadAU = rpe (1..10) * durationMin
```

Ask for RPE 20–30 minutes after the session ends, not immediately; the same review notes timing affects the value.

### 4.2 Weekly load and trend

**[Design]**

```
acuteLoad   = sum(loadAU) over last 7 days
chronicLoad = mean( sum(loadAU) over each of last 4 weeks )
stressRatio = acuteLoad / chronicLoad      // present as "training stress ratio"
spikeFlag   = stressRatio > 1.3
```

Do **not** call this ACWR or assert an injury threshold. The ratio is a descriptive trend indicator; the evidence for hard injury thresholds is contested. Copy should say "load has risen faster than your recent average."

Monotony and strain may be computed for coaches but should be hidden from athletes by default:

```
monotony = mean(dailyLoad[7]) / sd(dailyLoad[7])
strain   = weeklyLoad * monotony
```

Flag monotony > 2.0 as a heuristic only.

### 4.3 Consistency

**[Design]** Use the athlete's own baseline, not a global target, but seed the target from belt norms.

Beltchecker medians: 2.1 sessions/week at white, 2.5 at blue, 2.6 at purple ([Beltchecker](https://www.beltchecker.com/state-of-bjj-2026)).

```
target28 = beltMedianSessionsPerWeek * 4
consistency = clamp(sessions28 / target28, 0, 1)
```

Display as "sessions in the last 4 weeks vs your typical week", never as a streak that punishes rest. Injury and deload weeks must be excluded from the denominator.

### 4.4 Pressure performance

**[Design]** The single most useful skill metric.

```
For a technique or category:
  n = sum(attempted) where context in {free_round, competition, positional}
  k = sum(succeeded) in the same contexts
  p = k / n
  lb = wilsonLowerBound(k, n, 1.96)
  show rate only if n >= 8
```

Wilson lower bound (use this, not the raw rate):

```
lb = (p + z²/(2n) - z*sqrt(p(1-p)/n + z²/(4n²))) / (1 + z²/n)
```

Rationale: with small samples, 3/3 should not outrank 30/50. The lower bound is a conservative estimate of true ability and is cheap to compute.

### 4.5 Escape, pass, sweep and retention rates

**[Design]** Derived from round aggregates, not per-technique tags, so they stay cheap to capture.

```
escapeRate       = escapesFor / (escapesFor + timesPinnedPast30s)
passRate         = passesFor / (passesFor + passesAgainst + failedPassAttempts)
sweepRate        = sweepsFor / (sweepsFor + sweepsAgainst + failedSweepAttempts)
submissionRate   = submissionsFor / rounds
submissionDefence= 1 - (submissionsAgainst / rounds)
```

If `failedPassAttempts` is not captured, approximate with `passesAgainst / (passesFor + passesAgainst)` and label the metric as approximate in the UI.

### 4.6 Skill coverage

**[Design]** Coverage is the fraction of belt-required categories in which the athlete has at least one `reliable` technique.

```
coverage = reliableCategories / requiredCategories(belt)
```

Required categories by belt (default; editable per academy):

| Belt | Required categories |
|---|---|
| White | escape_mount, escape_side, escape_back, guard_retention, one_sweep, one_pass, one_submission_from_top |
| Blue | + guard_offence, two_passes, two_sweeps, submission_chain, back_control |
| Purple | + three_guards, pressure_passing, movement_passing, leg_entanglement_basics |
| Brown | + submission_systems, wrestling_entry, teaching_demonstration |
| Black | + five_guards, three_passing_styles, full_leg_lock_system, curriculum_explanation |

This mirrors Biernacki's explicit standards ([Biernacki](https://www.sonnybrown.net/rob-biernacki-interview-pedagogy-bjj-concepts/)) and the generic belt benchmarks ([promotion criteria](https://dojotrack.com/blog/belt-promotion-criteria/)).

### 4.7 Readiness signal

**[Design]** Advisory only. Show a band, not a number, by default; expose the number to coaches.

```
readiness = 100 * (0.35*coverage + 0.30*pressurePerf + 0.20*consistency + 0.15*qualitative)
```

Where `pressurePerf` is the mean Wilson LB across required categories, and `qualitative` is the mean of coach rating (1–5, normalised) and, if present, competition evidence.

Hard caps:

- Cannot exceed 60 unless coverage ≥ 0.6.
- Cannot exceed 80 without coach sign-off.
- Cannot exceed 90 without at least one competition-tagged session in the last 12 months.

Always render with: "This is a training signal, not a promotion decision. Your coach decides."

Belt timing context, shown as a range not a date ([Beltchecker](https://www.beltchecker.com/state-of-bjj-2026)):

| Step | Median | Middle half |
|---|---:|---:|
| White → blue | 2.2 yr | 1.5–3.3 |
| Blue → purple | 2.8 yr | 2.1–3.9 |
| Purple → brown | 2.9 yr | 2.1–3.9 |
| Brown → black | 2.7 yr | 2.0–3.6 |

### 4.8 Qualitative indices

**[Design]** Three sliders, sampled after specific rounds rather than every round, to avoid survey fatigue. Derived from Rickson Gracie's three pillars ([invisible jiu-jitsu](https://bjj.media/news/rickson-invisible-jiu-jitsu)):

- `connection` — did your weight transfer into your partner?
- `base` — did you stay balanced under push/pull without stiffening?
- `pressure` — was your top pressure tiring for them rather than for you?

Scale 1–5. Display as a trend line, never as a score. These capture the dimension counts miss.

---

## 5. Algorithms

### 5.1 Focus selection

**[Design]** Run weekly. Deterministic, explainable, no ML required.

```ts
function selectFocus(athlete, evidence, belt): Focus[] {
  const required = requiredCategories(belt);
  const scored = required.map(cat => {
    const techs = techniquesIn(cat);
    const best = maxBy(techs, t => wilsonLB(evidenceFor(t, 90)) * recency(t));
    return { cat, score: best.score, lastPractised: best.lastPractised };
  });

  // Priority 1: required category with weakest reliable technique
  const weakest = minBy(scored, s => s.score);

  // Priority 2: category not practised in 21+ days (spaced review)
  const stale = scored.filter(s => daysSince(s.lastPractised) > 21);

  // Priority 3: defence before offence, unless defence coverage is adequate
  const defensiveGap = scored.filter(s => isDefensive(s.cat) && s.score < 0.35);

  return dedupe([weakest, ...defensiveGap, ...stale]).slice(0, 3);
}
```

Rules:

- Maximum one primary focus per week; two secondary.
- If the athlete is within 8 weeks of a competition, weight competition-relevant categories ×1.5 and suppress new techniques.
- If `spreadFlag` is true, suppress new focus and recommend a recovery week.

### 5.2 Session recommendation

**[Design]** Match the phase model from the research.

| Phase | Trigger | Jiu-jitsu | S&C |
|---|---|---|---|
| Foundation | white belt, or <6 months | Survival, escapes, one guard | Strength base 3×5 @ 75–80%; MAS 1:1 |
| Build | blue belt, or 6–18 months | Guard retention, sweeps, passes, first submissions | Strength 4×3 @ 85%; BJJ-specific intervals |
| Integrate | purple+, or 18+ months | Chaining, breadth, leg entanglements | Power 3×3 @ 70% fast |
| Compete | competition within 8 weeks | Positional sparring from tournament positions | Taper 40–60% over 8–14 days |

Taper figure from [James](https://journals.lww.com/nsca-scj/fulltext/2014/08000/an_evidenced_based_training_plan_for_brazilian.2.aspx).

### 5.3 Deload flag

**[Design]** Fire when 3 or more of the following are true:

1. `stressRatio > 1.3`
2. `monotony > 2.0`
3. mean sleep quality (7d) ≤ 2/5
4. mean soreness (7d) ≥ 4/5
5. resting HR ≥ 7 bpm above 28-day baseline (if available)
6. two or more sessions in 14 days rated RPE ≥ 9 with duration ≥ 90 min

Recommend a 40% volume reduction week. Never diagnose overtraining.

### 5.4 Progressive resistance ladder

**[Design]** From Galvão's 30/60/90 model ([Galvão](https://jiujitsustyle.com/articles/andre-galvao-bjj-drilling-concepts-2026)) and Danaher's drill-to-positional-to-full progression ([Danaher](https://letsbjj.com/en/news/news-20261129-guide-john-danaher-training-plan/)).

```
Stage 1  cooperative reps, 10-20, no resistance
Stage 2  light resistance (~30%), 10 reps
Stage 3  moderate (~60%), 8 reps
Stage 4  full resistance (~90%), 5 reps
Stage 5  positional round from the exact starting position
Stage 6  free round, technique tagged
```

A technique should not be promoted to "focus" until it has reached Stage 5 at least once.

### 5.5 Spaced review queue

**[Design]** From Giles's 12-positions-over-8-weeks with a revision week ([Giles](https://www.sonnybrown.net/lachlan-giles-interview-bjj-lesson-structure/)).

```
intervalDays(state):
  introduced -> 3
  drilled    -> 7
  live       -> 14
  reliable   -> 30
  lapsed     -> 7
```

If an item is overdue by more than one interval, surface it in the next session's "review" slot. Cap the queue at five items.

---

## 6. Capture UX

**[Design]** The single biggest risk is abandonment. Design backwards from 20 seconds.

**Session shell (3 taps):** type → duration → RPE later. Everything else optional.

**Round capture (1 tap per event):** four large buttons — `sub for`, `sub against`, `swept`, `passed` — plus an optional "tag technique" long-press. Undo must be instant.

**Post-session (optional, 30 seconds):** pick the focus technique you were working on and answer one question: "Did it work in live rounds?" Yes / No / Didn't try.

**Weekly (2 minutes):** three sliders (connection, base, pressure), one free-text "what broke?"

**Video:** record from the mat with one tap; clips stay local by default; only the athlete can attach them to evidence.

**Never ask for:** number of repetitions in a live round, subjective "who won" in a hard round, or a technique inventory at onboarding. Infer the inventory from belt and curriculum.

---

## 7. Belt and curriculum model

**[Evidence]** IBJJF minimums for adults: blue at 16; purple at 16 with 2 years at blue; brown at 18 with 1.5 years at purple; black at 19 with 1 year at brown. That is about 4.5 years blue-to-black at the legal minimum ([IBJJF](https://rollbook.app/blog/ibjjf-belt-graduation-requirements/)).

**[Evidence]** Real medians are roughly 2.5× longer, and the interquartile range is wide ([Beltchecker](https://www.beltchecker.com/state-of-bjj-2026)).

Implementation rules:

- Store `beltStartDate`; compute `timeInGrade`.
- Show "minimum" only as a compliance fact, never as an expectation.
- Show the cohort range for the athlete's current belt, labelled "typical range", with the source and the caveat that the data are self-selected.
- Never show a countdown, a percentage complete, or an estimated promotion date.
- Curriculum content per belt should be a list of category requirements, not a checklist of 200 techniques. Biernacki's model — A/B passing options, an A/B submission sequence, one leg attack — is the right granularity ([Biernacki](https://www.sonnybrown.net/rob-biernacki-interview-pedagogy-bjj-concepts/)).

---

## 8. Physical module

### 8.1 Tests to support

**[Evidence]** Normative ranges from [physical profiles](https://pmc.ncbi.nlm.nih.gov/articles/PMC5306420/):

| Test | Field | Beginner | Elite |
|---|---|---:|---:|
| Static gi-grip endurance | seconds | 28–36 | 54–63 |
| Gi chin-ups | reps | 7–10 | 15–18 |
| Countermovement jump | cm | ~30 | 40–45 |
| Bench press 1RM | × body mass | — | 1.3–1.5 |
| Squat 1RM | × body mass | — | ~1.2 |
| Deadlift 1RM | × body mass | — | ~1.7 |

Show the athlete's own trend first; the normative band second. Grip endurance discriminates experience better than maximal grip strength, so prioritise it.

### 8.2 Strength block template

**[Evidence]** Four weeks of ≥85% 1RM at maximal intended concentric velocity improved squat 1RM 15%, bench 11%, CMJ 9%, pull-ups 33% and push-ups 32%, with no body-mass change ([Øvretveit & Tøien](https://ntnuopen.ntnu.no/ntnu-xmlui/bitstream/handle/11250/2592737/AAM.+%C3%98vretveit+and+T%C3%B8ien.+2018.+Maximal+Strength+Training+Improves+Strength+Performance+in+Grapplers.pdf?sequence=2)).

Default template:

- 2–3 sessions/week, full body, 20–30 min.
- 3–5 sets × 3–5 reps at 80–90% on: hinge, squat, horizontal press, vertical pull.
- Cluster sets (e.g. 5 reps, 10s rest, repeat) on the heaviest lift.
- Grip accessory twice weekly: gi hangs, towel pull-ups, 30–60s static holds.
- Avoid hypertrophy emphasis in weight-class athletes ([NSCA](https://www.nsca.com/contentassets/246f9b22016841e68ad57b43efe15f32/coach-10.2.6-developing-strength-power-and-endurance-in-the-brazilian-jiu-jitsu-athlete.pdf)).

### 8.3 Conditioning template

**[Evidence]** BJJ work pattern: ~117s work, ~20s rest, four 3–5s surges per block, 1:5 intra-block, 6:1–10:1 overall; HR ~165 simulated vs ~182 competition ([James](https://journals.lww.com/nsca-scj/fulltext/2014/08000/an_evidenced_based_training_plan_for_brazilian.2.aspx)).

Base phase: MAS intervals 45s @100% / 45s @75%, 3–4 sets, 3–5 min rest between sets.
Build phase: 3–5 rounds of 117–170s work with 20s rest, including 3–5s maximal surges.
Peak: reduce frequency, increase duration, simulate a bracket.

### 8.4 Injury tracking

**[Evidence]** Knee 22%, chest/rib 22%, shoulder next; most injuries in training; beginners and men over 30 at higher risk ([injury review](https://www.scielo.br/j/rbort/a/RDCRjTpRtPrKbZP4G4L3fWN/?lang=en)). Competition: 9.2 per 1,000 exposures, 78% orthopaedic, elbow most common ([NSCA](https://www.nsca.com/contentassets/246f9b22016841e68ad57b43efe15f32/coach-10.2.6-developing-strength-power-and-endurance-in-the-brazilian-jiu-jitsu-athlete.pdf)).

Rules:

- Body-region picker must include left and right knee, left and right shoulder, ribcage, lower back, neck, elbow, ankle.
- Capture mechanism, severity, return date.
- Show a soft risk note for athletes who are beginners and over 30, and before competition for elbow/shoulder.
- Exclude injury weeks from consistency and load baselines.

---

## 9. Screens

**[Design]** Six screens, no more, for v1.

1. **Today** — the recommended session, the one focus, and a single "log" button.
2. **Log** — session shell, round buttons, technique tag.
3. **Skill map** — heat map of positions (rows) × skill states (colour), tap for evidence.
4. **Progress** — the four axes as four small trend charts: skill (pressure performance), performance (competition/unfamiliar partners), physical (tests), participation (consistency).
5. **Plan** — current block, phase, focus, review queue, deload state.
6. **Body** — injuries, tests, load, recovery.

The Progress screen must always show a comparison, not just a current value. "This month vs the same month a year ago" for video and pressure performance is the direct implementation of Danaher's year-over-year test.

---

## 10. Data quality and anti-gaming

**[Design]**

- Only one submission event per round can be marked "completed" unless the round is explicitly a submission-only round.
- A technique cannot reach `competition_proven` without a competition-tagged session and either a clip or a coach confirmation.
- Self-ratings are stored in a separate table and never mixed into `pressurePerf`.
- Partner belt is required for a round to count as pressure evidence; unknown partners count at 0.7 weight.
- Duplicate sessions within 60 minutes are merged.
- Any metric with n < 8 renders as "collecting" with a progress indicator, not a number.
- Show a data completeness indicator (e.g. "62% of rounds tagged") so the athlete knows how much to trust the trends.

---

## 11. Acceptance tests

**[Design]** These should be executable as unit tests.

1. Given 3 attempts and 3 successes, `wilsonLB` < 0.45 and the UI shows "collecting" if n < 8.
2. Given 30 attempts and 18 successes, `wilsonLB` ≈ 0.42 ± 0.03.
3. A technique with 10 resisted reps and 0 live attempts is `drilled`, not `live`.
4. A technique with 12 live attempts at 5 successes and Wilson LB 0.19 is not `reliable`.
5. `readiness` is capped at 60 when coverage < 0.6 even if every other input is 1.0.
6. `readiness` is capped at 80 without a coach sign-off record.
7. A deload flag fires with stressRatio 1.4, monotony 2.2 and sleep 2/5, and does not fire with only one of those.
8. Consistency excludes weeks containing an injury with severity ≥ 3.
9. Belt screen never renders a date or countdown; it renders a range and a source.
10. Selecting "competition" as session kind suppresses new-technique focus for 8 weeks prior.
11. A round with no `partnerBelt` contributes at 0.7 weight and the UI shows a "tag partner" prompt.
12. Two sessions logged 30 minutes apart on the same day merge into one.

---

## 12. What not to build

**[Design]**

- A belt countdown or "percent to next belt".
- A global leaderboard. Progress is against your past self and your own cohort, not strangers.
- Streak mechanics that punish injury or rest. Use "sessions this month vs your typical week".
- A single composite "BJJ score". It will be gamed and it will be wrong. Show four axes.
- Automatic technique recognition from video in v1. It is unreliable and the failure mode is worse than no data.
- Social feed before the logging loop works. Retention in this sport is driven by perceived progress and personal interaction, not by feeds ([Jitsai](https://www.jitsai.com/gyms/research/)).

---

## 13. Provenance

| Rule | Source |
|---|---|
| Video comparison year-over-year is the best self-assessment | [Danaher](https://letsbjj.com/en/news/news-20261129-guide-john-danaher-training-plan/) |
| Goals at 3/6/12/36 months, horizon by gap size | [Danaher](https://www.bjjee.com/articles/john-danaher-breaks-down-how-to-set-jiu-jitsu-goals/) |
| Narrow focus; six submissions = 90% of instruction | [Danaher](https://letsbjj.com/en/news/news-20250927-guide-danaher-four-keys-submission-rate/) |
| Competition > unfamiliar partners > regular partners | [Faria](https://letsbjj.com/en/news/news-20250809-guide-how-to-measure-bjj-progress/) |
| Binary measurable goals; 12 positions over 8 weeks + revision | [Giles](https://www.sonnybrown.net/lachlan-giles-interview-bjj-lesson-structure/) |
| Survival → escapes → guard → passing → submissions | [Ribeiro](https://letsbjj.com/en/instructionals/jiu-jitsu-university-by-saulo-ribeiro/) |
| Belt standards by technique coverage | [Biernacki](https://www.sonnybrown.net/rob-biernacki-interview-pedagogy-bjj-concepts/) |
| Connection, base, pressure | [Rickson Gracie](https://bjj.media/news/rickson-invisible-jiu-jitsu) |
| 30/60/90 resistance ladder; drill entries as hard as finishes | [Galvão](https://jiujitsustyle.com/articles/andre-galvao-bjj-drilling-concepts-2026) |
| White/blue technique frequencies | [Bournemouth](https://eprints.bournemouth.ac.uk/32250/7/full_548b4060f984be99373810dcf90ccbd3_styled.pdf) |
| Session-RPE validity | [RPE review](https://pubmed.ncbi.nlm.nih.gov/28933715/) |
| Strength block effect sizes | [Øvretveit & Tøien](https://ntnuopen.ntnu.no/ntnu-xmlui/bitstream/handle/11250/2592737/AAM.+%C3%98vretveit+and+T%C3%B8ien.+2018.+Maximal+Strength+Training+Improves+Strength+Performance+in+Grapplers.pdf?sequence=2) |
| Work-to-rest and taper | [James, SCJ](https://journals.lww.com/nsca-scj/fulltext/2014/08000/an_evidenced_based_training_plan_for_brazilian.2.aspx) |
| Physical norms | [Andreato et al.](https://pmc.ncbi.nlm.nih.gov/articles/PMC5306420/) |
| Injury distribution | [SciELO review](https://www.scielo.br/j/rbort/a/RDCRjTpRtPrKbZP4G4L3fWN/?lang=en) |
| Belt medians | [Beltchecker](https://www.beltchecker.com/state-of-bjj-2026) |
| IBJJF minimums | [IBJJF](https://rollbook.app/blog/ibjjf-belt-graduation-requirements/) |
| Quit reasons and retention | [Jitsai](https://www.jitsai.com/gyms/research/) |
| Representative practice, partner variety, brinkmanship | [Ecological dynamics](https://d-nb.info/1206166940/34) |
| Video feedback effect and decay | [Self-modelling meta-analysis](https://europepmc.org/article/MED/42688263) |
