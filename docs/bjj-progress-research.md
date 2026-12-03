# Tracking Progress and Structuring Training in Brazilian Jiu-Jitsu

**A research brief on how elite coaches and athletes measure progress, periodise training, and sequence skill acquisition — with the evidence behind each claim.**

Prepared December 2026. Companion document: `bjj-app-implementation-spec.md` (the build-facing specification derived from this research).

---

## Executive summary

1. **Progress in jiu-jitsu is not one thing.** Elite practice separates four axes that are routinely conflated: skill (can you do it against resistance), performance (does it survive competition), physical capacity, and participation (do you keep showing up). Each has a different best measure and a different failure mode.
2. **The strongest single indicator of progress is performance against unfamiliar, resisting opponents.** Competition is the gold standard because it removes partner familiarity and mutual game-knowledge; rolling with visitors and people outside your usual circle is the best proxy ([Bernardo Faria](https://letsbjj.com/en/news/news-20250809-guide-how-to-measure-bjj-progress/)).
3. **Video is the highest-fidelity self-assessment tool available.** John Danaher's position is blunt: "we have an extremely inaccurate perception of ourselves" and "video doesn't lie"; comparing footage of similar sparring a year apart is his preferred test of real improvement ([Danaher on training plans](https://letsbjj.com/en/news/news-20261129-guide-john-danaher-training-plan/), [Danaher's four principles](https://letsbjj.com/en/news/news-20250927-guide-danaher-four-keys-submission-rate/)).
4. **Narrow focus beats breadth, consistently.** Danaher teaches roughly six core submissions that make up about 90% of his daily instruction; Faria's advice to beginners is to pick one, two or three techniques and drill them for months and years; Lachlan Giles built an ADCC camp around a one-page list of three positions ([Danaher](https://letsbjj.com/en/news/news-20250927-guide-danaher-four-keys-submission-rate/), [Faria](https://bjj.media/news/faria-foundations-of-foundations), [Giles](https://www.sonnybrown.net/lachlan-giles-interview-bjj-lesson-structure/)).
5. **Defence-first is the dominant curriculum logic, but not defence-only.** Saulo Ribeiro's belt sequence runs survival → escapes → guard → passing → submissions, and that ordering has become close to orthodoxy. The correction from competition data is that guard attacks are a beginner reality, not an advanced topic: at white and blue belt, more than 76% of armbar, triangle and cross-collar attempts came from bottom guard ([Ribeiro](https://letsbjj.com/en/instructionals/jiu-jitsu-university-by-saulo-ribeiro/), [Bournemouth match analysis](https://eprints.bournemouth.ac.uk/32250/7/full_548b4060f984be99373810dcf90ccbd3_styled.pdf)).
6. **Belt timelines are long and highly variable.** Median white-to-black is 11.5 years (middle half 9.5–14.1); each belt after white takes close to three years; the UK median is 12.2 years. The IBJJF legal minimum path is about 4.5 years, so the gap between minimum and reality is roughly a factor of two and a half ([Beltchecker](https://www.beltchecker.com/state-of-bjj-2026), [IBJJF graduation rules](https://rollbook.app/blog/ibjjf-belt-graduation-requirements/)).
7. **Most progress data should be captured in seconds, not minutes.** The evidence-backed high-value fields are few: session RPE and duration, rounds and partners, focus technique success/failure in live rounds, video clips, and a small number of physical tests. Session-RPE is validated for combat sports and correlates with heart-rate-derived load at r = 0.52–0.95 ([RPE review](https://pubmed.ncbi.nlm.nih.gov/28933715/)).
8. **Strength work has unusually good short-term evidence for grapplers.** Four weeks of maximal strength training (≥85% 1RM, maximal intended concentric velocity) alongside normal BJJ improved squat 1RM by 15%, bench 1RM by 11%, countermovement jump by 9%, pull-ups by 33% and push-ups by 32%, with no change in body mass ([Øvretveit & Tøien](https://ntnuopen.ntnu.no/ntnu-xmlui/bitstream/handle/11250/2592737/AAM.+%C3%98vretveit+and+T%C3%B8ien.+2018.+Maximal+Strength+Training+Improves+Strength+Performance+in+Grapplers.pdf?sequence=2)).

---

## The measurement problem

Jiu-jitsu has a specific and well-documented feedback failure: everyone in the room improves at roughly the same rate, so relative performance stays flat even while absolute skill rises. The training partner who used to tap you still taps you; the people you used to beat now survive longer. The signal is real but invisible.

This matters commercially as well as pedagogically. In gym-facing research summaries, the top-ranked reason students quit is not injury, cost or schedule — it is that **they cannot tell whether they are improving**. The same summary describes this as perceived stagnation rather than actual stagnation ([Jitsai research summary](https://www.jitsai.com/gyms/research/)). A peer-reviewed study of 228 BJJ practitioners cited there found the top training motive was competence — feeling skilled — above fitness and appearance.

Danaher makes the same point from the coaching side: "We have an extremely inaccurate perception of ourselves," with practitioners reliably overrating some parts of their game and underrating others ([Danaher](https://letsbjj.com/en/news/news-20250927-guide-danaher-four-keys-submission-rate/)). Any tracking system therefore has two jobs: **capture objective events** the athlete would otherwise forget, and **present them against a comparison** that makes change visible.

---

## Four axes of progress

| Axis | Question it answers | Best available measures | Typical failure mode |
|---|---|---|---|
| **Skill** | Can I execute this against a resisting opponent? | Live-round success rates for specific techniques; positional-sparring outcomes; video review | Confusing knowledge with ability; drilling with a cooperative partner |
| **Performance** | Does it hold up against people who don't know my game? | Competition results; rounds with unfamiliar partners; open mats at other gyms | Partner familiarity masking stagnation |
| **Physical** | Is my body capable and durable enough? | Strength tests, grip endurance, jump, aerobic markers, injury/availability | Training hard but detraining a quality; ignoring asymmetry |
| **Participation** | Am I actually doing the work? | Sessions per week, mat hours, consistency streaks, load | Volume without intent; intent without volume |

The four are weakly coupled. A athlete can add 100 mat hours and barely improve if the hours are unstructured; another can improve sharply in eight weeks of focused positional work with no change in attendance. Tracking only attendance measures the cheapest axis and the one least predictive of skill.

### What "progress" means to a coach

Coaches describe promotion in terms that map onto these axes rather than onto a calendar. A widely used operational summary lists five inputs: technical knowledge, performance under pressure, consistency and mat time, attitude and team contribution, and instructor judgment — with performance under pressure described as "often decisive" and drilling with a cooperative partner as proving "little" ([promotion criteria](https://dojotrack.com/blog/belt-promotion-criteria/)).

The same source gives belt-level benchmarks that are useful as defaults for an app's expectation model:

- **White:** escape mount and side control, understand the positional hierarchy, stay calm underneath.
- **Blue:** retain and recover guard, pass in several ways, several submissions, and chain techniques so a failed attack does not stall.
- **Purple:** breadth and consistency across opponent types; early teaching ability.
- **Brown:** timing, patience, control; sets the pace rather than reacting.
- **Black:** depth, consistency, and the ability to guide others.

Rob Biernacki's academy uses explicit, testable standards instead: A/B passing options, an A/B submission sequence, and one leg attack (usually a straight ankle lock) for blue; three guards plus the leg-lock system for purple; five or six guards, three passing styles and several submission systems for black ([Biernacki interview](https://www.sonnybrown.net/rob-biernacki-interview-pedagogy-bjj-concepts/)). That is a coverage model, not a time model — and it is far more implementable.

---

## What the elite actually do

| Coach / athlete | How they assess progress | How they structure training |
|---|---|---|
| **John Danaher** | Honest self-assessment; filmed sparring; year-over-year video comparison; performance against regular partners | Positional sparring from the weak position; drill with no resistance, add resistance progressively; separate off-season (develop with lesser partners) from competition season (peers) |
| **Bernardo Faria** | Competition first; unfamiliar partners second; regular partners with caution | Small technique menu held for years; fundamentals-first for the first year |
| **Lachlan Giles** | Small measurable goals per six-month block (e.g. sweep a senior black belt once per round); a spreadsheet of tape-study findings with date, opponent, success rate, adjustment | Specific sparring in 20-second bursts with immediate "why did it fail" feedback; 12 core positions cycled over 8 weeks plus a revision week; one-page priority list for a camp |
| **Saulo Ribeiro** | Belt-graded curriculum mastery | Survival → escapes → guard → passing → submissions |
| **Rob Biernacki** | Explicit belt standards by technique coverage; skill demonstrated in constrained games | Monthly position modules; micro-battles and constrained rounds; no free rolling inside technique class |
| **Rickson Gracie** | Feel-based: connection, base, pressure | Slow rolls, weight-only positional rounds, breathing under pressure |
| **André Galvão** | Precision under progressive resistance | Isolate the component, add resistance at 30/60/90%, drill entries and recoveries as hard as finishes |
| **Chris Haueter** | Positional dominance | Always be on top; stay there; if underneath, have an impassable guard |
| **Roger Gracie** | Reproducibility of a small game | Fundamentals; "simple moves made advanced" |
| **Priit Mihkelson** | Comfort and survivability in bad positions | Five defensive postures; escape routes from turtle, flat and running man |
| **Kit Dale / ecological school** | Transfer to live rolling | Task-based games rather than static drilling |

### Danaher: assess, learn, train, review

Danaher's process is the most complete and the most directly implementable ([Danaher training plan](https://letsbjj.com/en/news/news-20261129-guide-john-danaher-training-plan/)):

1. **Self-assess** — what works, what fails, what the next level requires, judged against regular partners and against footage.
2. **Build a programme with two jobs** — sharpen existing strengths and give weaknesses enough attention to change.
3. **Acquire knowledge** — instruction and footage; he notes Roger Gracie made his biggest jump while training mostly with white and blue belts in England, because he had information and used trial and error.
4. **Convert knowledge to skill** — drill with little or no resistance, then positional sparring from the exact situation, then progressive resistance until it holds under full sparring.
5. **Judge over years** — people overestimate six months and underestimate five to ten years.

Two details are especially useful for product design. First, his **goal-setting structure** is explicitly multi-horizon: three months, six months, one year and three years, with the horizon chosen by the size of the gap. Learning an adjacent skill to an existing strength might take three months; building a whole new area from zero might take one year for one or two aspects and three years for the full skill set ([Danaher on goals](https://www.bjjee.com/articles/john-danaher-breaks-down-how-to-set-jiu-jitsu-goals/)). Second, his **partner-selection rule**: development happens best against people somewhat or significantly below your level, because loss aversion makes you risk-averse against equals; competition preparation happens against peers ([Danaher](https://letsbjj.com/en/news/news-20250927-guide-danaher-four-keys-submission-rate/)).

### Giles: measurement at the level of a single round

Giles's practice is the closest thing in the sport to a research protocol ([Giles interview](https://www.sonnybrown.net/lachlan-giles-interview-bjj-lesson-structure/)):

- Goals are **binary and observable**: sweep a senior black belt once per round; hold the back for thirty seconds in competition.
- Tape study is **structured prediction**: watch five high-level matches in a target position at half speed, pause before the guard player moves, predict your own response, then observe what the elite athlete did. The difference becomes a cue to test next session.
- He keeps a **spreadsheet of discoveries** with date, opponent, success rate and adjustment — "the sheet shows which ideas pass the live-sparring test and which remain theoretical."
- Specific sparring runs in **20-second bursts** followed by immediate partner feedback, and the athlete must articulate why the attempt failed before repeating.
- The curriculum cycles **twelve core positions over eight weeks** with week nine for revision, using mini-tests such as escaping a fully locked triangle within ten seconds.

That last point is a spaced-repetition design, and it is the single most copyable curriculum structure in the sport.

### Faria: the narrow-menu thesis

Faria won five IBJJF world titles with a deliberately small game. His advice to beginners is to pick one, two or three techniques and drill them for months and years, and to judge progress by whether a position works reliably under resistance rather than by how many techniques you know ([Faria foundations](https://bjj.media/news/faria-foundations-of-foundations)). For progress measurement without competition he offers a ranked list: competition, then unfamiliar partners, then regular partners "with caution" because they know your game and you know theirs ([Faria](https://letsbjj.com/en/news/news-20250809-guide-how-to-measure-bjj-progress/)).

### Ribeiro: the sequence that became orthodoxy

Jiu-Jitsu University is organised by belt and by need, not by technique category: white belt is entirely survival, blue is escapes, purple is guard, brown is passing, black is submissions ([Ribeiro](https://letsbjj.com/en/instructionals/jiu-jitsu-university-by-saulo-ribeiro/)). Ribeiro's own explanation of why this works is developmental: a beginner who learns survival first stops getting finished, spends more time in positions, and therefore learns faster ([Ribeiro interview](https://www.artemisbjj.com/saulo2/)).

### Biernacki: concepts over techniques, games over drills

Biernacki's shift came from a specific failure: he collected techniques, beat people slightly worse than him, and was destroyed by people slightly better, until he concluded he lacked conceptual understanding. His teaching now runs on universal concepts — alignment, base, posture, structure, frames, levers and wedges — delivered through constrained "micro-battles" rather than long drilling blocks ([Biernacki](https://www.sonnybrown.net/rob-biernacki-interview-pedagogy-bjj-concepts/)).

His class structure is worth noting for any session-template feature: no more than about two minutes of instruction at the start, roughly 20 minutes of technique repetition, no more than about 10 minutes of total instruction, and the rest in situational sparring and games. There is **no free rolling in a regular class**; rolling is a separate session. He argues skill development suffers when students drill briefly and immediately move to rolling.

### Rickson: the qualitative dimension

Rickson Gracie's "invisible jiu-jitsu" is the counterweight to all the counting. It is organised around three pillars — connection, base and pressure — and is explicitly felt rather than seen: "It is based on how I feel it. That's why it is invisible" ([invisible jiu-jitsu](https://bjj.media/news/rickson-invisible-jiu-jitsu)).

This is not mysticism; it is trainable mechanics. Two people can hold the same mount with radically different weight transfer. Practical methods described include weight-only positional rounds (hold mount without grips), slow rolls with eyes closed, and deliberately experiencing good pressure from the bottom. For an app, this argues for including **qualitative self-ratings** alongside counts — not instead of them.

### Galvão and Haueter: resistance and top position

Galvão's drilling model is isolate → progressive resistance at roughly 30%, 60% and 90% → drill the entry and recovery as hard as the finish, on the logic that a submission is "the last three seconds of a much longer sequence" ([Galvão drilling concepts](https://jiujitsustyle.com/articles/andre-galvao-bjj-drilling-concepts-2026)).

Haueter's four rules are the bluntest strategic heuristic in the sport: always be on top; once on top, stay there; if you end up on the bottom, have an impassable guard; never forget rule one ([Haueter](https://bjjfanatics.com/blogs/news/the-golden-fundamentals-of-chris-haueter)).

### Mihkelson: defence as a system

Mihkelson's three-volume defensive system treats turtle, the flat face-down position ("grilled chicken") and a semi-standing "running man" as active defensive postures with defined escape routes, rather than as failures to be avoided. The stated value is psychological as much as technical: not panicking inside the position is what makes the escape work ([Mihkelson review](https://letsbjj.com/en/news/news-20260526-review-priit-mihkelson-defense/)).

---

## Six convergent principles

Across traditions that disagree about almost everything else, six things recur.

**1. Assess before you plan.** Every credible framework starts with an inventory of what currently works and fails. Danaher states it as a rule: "your first step is always self-assessment."

**2. Narrow the focus, and hold it.** Danaher's four factors for submission rate are selection, immersion, concentration and recognising opportunities. His concentration point is that techniques have a hierarchy of importance, and removing lower-priority work can send the improvement curve "through the roof."

**3. Separate skill development from testing.** Biernacki removes free rolling from technique class. Giles separates specific sparring from hard rounds — "hard rounds are a spice, not a staple." Danaher separates off-season development from competition season. When the same round is asked to be practice and exam, it does neither well.

**4. Positional sparring is the bridge.** Every source that discusses converting knowledge into skill names some version of starting from a chosen position: Danaher's positional sparring, Giles's 20-second bursts, Biernacki's micro-battles, Galvão's staged resistance.

**5. External comparison corrects self-perception.** Video, unfamiliar partners, competition, coach judgment. Self-rating alone is systematically biased.

**6. Time-box goals at several horizons.** Three months, six months, one year, three years — with the horizon matched to the size of the gap.

---

## A hierarchy of evidence for progress

Not all progress signals are equally trustworthy. The ordering below is a synthesis of the sources above, ranked by resistance to bias.

| Tier | Signal | What it is good for | Main bias | Cost |
|---|---|---|---|---|
| 1 | **Competition result and match footage** | Ground truth on performance under stress | Infrequent; bracket quality varies; nerves confound | High |
| 2 | **Rounds with unfamiliar partners** | Testing whether skill survives without partner familiarity | Partner quality unknown; small samples | Low |
| 3 | **Video vs your past self** | Detecting technical change; catching self-deception | Analysis skill required; camera angle effects | Medium |
| 4 | **Tracked live-round events** | Quantifying specific techniques over time | Self-report at speed is unreliable; needs low-friction capture | Low |
| 5 | **Coach / senior partner judgment** | Pattern recognition across months | Also fallible; relationship effects | Low |
| 6 | **Self-rating** | Capturing feel and confidence | Over/under-rating; mood-dependent | Very low |

The practical implication is that a tracking product should **weight tiers 1–3 heavily and never present tier 6 as if it were tier 1**. Self-rating is valuable as a leading indicator of confidence and as a prompt for reflection, not as a measure of skill.

A second implication: the app should not treat a single round as data. Giles's own framing is that the spreadsheet reveals which ideas survive the live test over time. Aggregation over a rolling window is what makes the signal.

---

## Periodisation

### Macro: the belt is a multi-year block

Belt progression data from 42,654 adult profiles gives the realistic envelope ([Beltchecker](https://www.beltchecker.com/state-of-bjj-2026)):

| Step | Median | Middle half | Average |
|---|---:|---:|---:|
| White → blue | 2.2 yr | 1.5–3.3 | 2.9 |
| Blue → purple | 2.8 yr | 2.1–3.9 | 3.4 |
| Purple → brown | 2.9 yr | 2.1–3.9 | 3.2 |
| Brown → black | 2.7 yr | 2.0–3.6 | 3.0 |
| White → black | 11.5 yr | 9.5–14.1 | 12.2 |

Additional context that should shape expectation-setting: women reach black belt faster in this dataset (10.2 vs 11.7 years median); the UK median is 12.2 years, the slowest of the twelve largest countries; the median age at black belt is now 40, and 45% of black belts were promoted at 40 or older. Median logged sessions per belt were 176 at white, 257 at blue and 303 at purple, at 2.1–2.6 sessions per week.

The IBJJF minimum is much shorter — two years at blue, 1.5 at purple, one at brown, so about 4.5 years from blue to black for an adult — and the federation is explicit that these are minimums, not predictions ([IBJJF](https://rollbook.app/blog/ibjjf-belt-graduation-requirements/)).

For product design, this means a belt countdown is both statistically dishonest and motivationally harmful. A range with explicit uncertainty, plus the athlete's own trend, is defensible; a date is not.

### Meso: 8–18 week blocks with sequenced qualities

The clearest evidence-based structure for the physical side comes from a review of BJJ physiological demands and a proposed periodised plan ([James, Strength and Conditioning Journal](https://journals.lww.com/nsca-scj/fulltext/2014/08000/an_evidenced_based_training_plan_for_brazilian.2.aspx)):

- **Elite:** 18-week mesocycle, three 6-week blocks, workload rising for four weeks then reduced for two.
- **Sub-elite:** 9-week mesocycle, three 3-week blocks, rising for two weeks then one lighter week.
- **Block 1:** hypertrophy emphasis in resistance training; less specific conditioning at roughly 1:1 work-to-rest; low technical/tactical volume.
- **Block 2:** strength emphasis; conditioning becomes BJJ-specific with work periods of 117–170 seconds, about 20 seconds rest, and 3–5 second high-intensity bursts inside them (1:5 to 1:8 ratio).
- **Block 3:** power emphasis; tactical training becomes the priority; conditioning duration rises while frequency falls.

This sequencing logic — accumulate, intensify, convert — is the template to encode for the strength and conditioning side of the app. It is not a jiu-jitsu curriculum, but it is the best-evidenced structure available for the physical axis.

### Micro: the week

Three templates recur.

**Giles's curriculum cycle:** twelve core positions over eight weeks, then a revision week with mini-tests. Each week rotates a theme (e.g. guard and guard passing, then controls), and advanced sessions start with a two-minute briefing before students choose the position they most need.

**Biernacki's class:** 10–15 minutes warm-up and instruction, ~20 minutes of technique repetition, no more than ~10 minutes of total instruction, remainder in constrained games; rolling is a separate session.

**Danaher's phase split:** during development, most rounds against lesser partners from the target position; during competition preparation, rounds against peers at competition intensity.

A defensible default week for a hobbyist competitor combines these:

| Day | Session | Primary intent |
|---|---|---|
| Mon | BJJ technique + positional sparring | New material at low resistance |
| Tue | Strength (full body, 3–5 reps @ 80–90%) + mobility | Maximal strength |
| Wed | BJJ specific sparring + free rounds | Apply focus under resistance |
| Thu | Conditioning (MAS intervals or BJJ-specific blocks) or rest | Aerobic base / repeat effort |
| Fri | BJJ technique + games | Skill acquisition |
| Sat | Open mat / unfamiliar partners | Testing |
| Sun | Rest or mobility | Recovery |

### Session: the four-part structure

Across sources, a well-formed skill session has four parts: a short technical input, isolated or cooperative repetition, constrained live practice from the target position, and (separately) free rolling. The proportion that matters is the ratio of **live, constrained repetition to free rolling** — Biernacki's argument is that the former is where skill is built and the latter is where it is expressed.

### Competition camp and taper

A four-phase camp is standard practice: preparatory, build, peak/taper, competition week. The one number with meta-analytic support in the review is a **40–60% reduction in total training volume across the 8–14 days before competition**, rather than merely dropping resistance training ([James](https://journals.lww.com/nsca-scj/fulltext/2014/08000/an_evidenced_based_training_plan_for_brazilian.2.aspx)). The same review notes that ordinary open rolling lasts 30+ minutes with minimal breaks and is inherently lower in intensity than tournament matches, so simulating a bracket — one pair rolling under tournament rules while others watch — is a more specific peaking stimulus.

---

## Defence or offence first?

This is the question the evidence answers most clearly, and with an important qualification.

### The case for defence first

1. **It is the dominant curriculum logic.** Ribeiro's white belt volume contains no submissions; it is posture, movement, surviving mount, side control, back and guard. His stated rationale is that survival keeps a beginner in the position long enough to learn.
2. **It is the highest-return instructional category.** Defence-focused work is described as unglamorous but representing "the highest real-world return on investment of any instructional category," alongside Danaher's pin escapes ([Mihkelson review](https://letsbjj.com/en/news/news-20260526-review-priit-mihkelson-defense/)).
3. **It protects the body.** Injury data consistently show beginners and men over 30 at higher risk, with the knee and chest/rib area the most affected regions ([injury systematic review](https://www.scielo.br/j/rbort/a/RDCRjTpRtPrKbZP4G4L3fWN/?lang=en)). A beginner who cannot survive spends more time in uncontrolled scrambles.
4. **It protects the ego.** The top quit reason is not being able to tell whether you are improving; being finished repeatedly without a defensive framework accelerates that.

### The case against defence-only

1. **Guard attacks are not advanced.** In 140 white and blue belt matches, 76%+ of armbar, cross-collar and triangle attempts came from bottom guard, and guard pull was 50% of all takedown attempts with a 94% success rate ([Bournemouth](https://eprints.bournemouth.ac.uk/32250/7/full_548b4060f984be99373810dcf90ccbd3_styled.pdf)). A beginner who never learns guard offence is unprepared for the actual white/blue belt metagame.
2. **Defence without offence is not stable.** Haueter's rules put an impassable guard as the fallback, but the guard is only impassable if it threatens. A purely defensive guard invites passing.
3. **Constraints-led coaching argues for whole-task practice.** The ecological dynamics literature argues that non-interacting drills do not, on their own, entail combat skill, and that representative practice with varied opponents is what develops perception and action coupling ([ecological dynamics in combat sports](https://d-nb.info/1206166940/34)).

### The resolution

The synthesis most consistent with both the elite consensus and the match data is: **defence first in priority, but offence from day one in constrained, high-percentage forms.**

Concretely, the sequence is:

| Phase | Dominant work | Exit criterion |
|---|---|---|
| **0–3 months** | Survival postures, base, frames, one escape from each of mount, side control, back | You can survive 2 minutes in each bad position without being submitted by a same-level partner |
| **3–9 months** | Escapes to guard, guard retention, one closed guard, one sweep, one pass | You can recover guard from a bad position and complete one sweep and one pass against resistance |
| **6–12 months** | Add 2–3 submissions from positions you can already hold; guard attacks (armbar, triangle, collar choke) | You finish a submission in live rounds at least once per week, from a position you chose |
| **9–18 months** | Chaining: sweep → submission, pass → mount → submission; stand-up basics | A failed attack leads to a second option rather than a stall |
| **18 months+** | Breadth, leg entanglements, specialisation | A named game with a coherent A-plan and B-plan |

The reason offence enters early in a constrained form is not motivational — it is that attacking teaches control. You cannot hold a position you cannot threaten from.

---

## Concepts that must be understood

The concepts divide into three clusters. All are teachable, all are observable in footage, and all can be rated.

### Geometric cluster — how bodies generate and transmit force

| Concept | Definition | Why it matters |
|---|---|---|
| **Base** | Ability to stay balanced while being pushed or pulled; a dynamic response, not a rigid stance | Every sweep and takedown exploits a broken base |
| **Posture** | Spinal alignment and head position that resists being broken down | Broken posture is the precondition for most submissions |
| **Structure** | The skeletal arrangement that lets you carry load without muscular effort | Determines whether pressure is sustainable for five minutes |
| **Frames** | Rigid limb configurations placed against an opponent's structure | Primary tool for creating and maintaining space |
| **Levers** | Using limb length and joint angles to multiply force | Explains why small practitioners can move large ones |
| **Wedges** | Angled inserts that prevent an opponent's structure from closing | Central to modern guard retention and passing |
| **Connection** | Quality of contact such that weight and movement transfer into the opponent | Rickson's first pillar; distinguishes pressure from squeezing |
| **Pressure** | Directing weight into a specific point at a specific angle and time | The output of connection plus base; what makes top position exhausting to be under |
| **Weight distribution** | Where mass is placed relative to the opponent's centre of mass | The difference between a mount that feels heavy and one that doesn't |

### Positional cluster — where you are and what is available

| Concept | Definition | Why it matters |
|---|---|---|
| **Positional hierarchy** | Ranking of positions from best to worst from each player's perspective: back, mount, knee-on-belly, side control, half guard top, guard top, neutral | The map that turns techniques into routes ([hierarchy](https://bjj.media/news/positional-hierarchy-white-belt)) |
| **Inside position** | Control of the space between you and the opponent — underhooks, inside ties, knee-elbow connection | Most positional battles are won here before the technique appears |
| **Centre line** | The vertical plane through the opponent's midline | Determines which side you can attack and which you must defend |
| **Distance management** | Controlling the range at which engagement happens | Ecological research identifies interpersonal distance as a control parameter that flips the fight between stable states ([ecological dynamics](https://d-nb.info/1206166940/34)) |
| **Grips and grip fighting** | Who controls whose hands, sleeves, collar or limbs | In gi, grip sequences decide most exchanges before the technique starts |
| **Transitional vs positional hierarchy** | The difference between where you are and where you are going | Beginners learn positions; intermediates learn transitions |

### Strategic cluster — how to decide what to do

| Concept | Definition | Why it matters |
|---|---|---|
| **Position before submission** | Stabilise a dominant position before attacking | A failed submission from a bad position makes the position worse |
| **Kuzushi / off-balancing** | Destroying the opponent's balance before executing a technique | The precondition for almost every throw, sweep and pass |
| **Action–reaction and chaining** | Using the opponent's response to a first attack to open the second | The difference between a blue belt and a purple belt in most coaches' descriptions |
| **Pacing and energy management** | Distributing effort across a 5–10 minute match | Higher belts are expected to rest in good positions rather than move constantly |
| **Representative design / aliveness** | Practice that preserves the perception–action demands of the real task | Justifies positional sparring and games over static drilling |

A useful teaching order for a beginner is: hierarchy → base → posture → frames → escapes → guard retention → inside position → kuzushi → chaining. That is roughly the Ribeiro sequence with the geometric vocabulary made explicit.

---

## Physical preparation

### What a match demands

Time-motion analysis gives a consistent picture ([James](https://journals.lww.com/nsca-scj/fulltext/2014/08000/an_evidenced_based_training_plan_for_brazilian.2.aspx), [NSCA coach article](https://www.nsca.com/contentassets/246f9b22016841e68ad57b43efe15f32/coach-10.2.6-developing-strength-power-and-endurance-in-the-brazilian-jiu-jitsu-athlete.pdf)):

- Roughly **117 seconds of work** followed by ~20 seconds of pause, within longer action periods.
- Each 117-second block contains about **four 3–5 second high-intensity efforts** followed by ~25 seconds of lower-intensity work — a **1:5** ratio inside the block, against a **6:1 to 10:1** overall work-to-rest ratio.
- Match duration by belt: white 5 min, blue 6, purple 7, brown 8, black 10.
- Heart rate in simulated bouts ~165–166 bpm; in actual competition ~182 bpm.
- Work-to-rest ratios for judo (~3:1, 30–37s work) and wrestling (~3:1) are not appropriate models for BJJ.

### Physical benchmarks

Normative values from a systematic review of 58 studies and 1,496 athletes ([physical profiles](https://pmc.ncbi.nlm.nih.gov/articles/PMC5306420/)):

| Measure | Beginner / recreational | State / experienced | Elite |
|---|---|---|---|
| VO₂max (ml/kg/min) | ~42–52 (whole range) | 46–52 | 42–52 (does not discriminate level) |
| Isometric handgrip | 43–47 kgf | 48–54 kgf | 48–57 kgf |
| Static gi-grip endurance | 28–36 s | 38–45 s | 54–63 s |
| Gi chin-ups | 7–10 reps | 8–17 reps | 15–18 reps |
| Countermovement jump | 30 cm | 34–45 cm | 40–45 cm |
| Bench press 1RM | — | ~1.3 × body mass | ~1.3–1.5 × body mass |
| Squat 1RM | — | ~1.2 × body mass | ~1.2 × body mass |
| Deadlift 1RM | — | — | ~1.7 × body mass |
| Body fat (male) | — | — | ~12% average |

Two cautions. Aerobic capacity does not separate elite from sub-elite in this literature — it supports recovery rather than performance. And grip endurance tests discriminate experience better than maximal grip strength does, which suggests the app should track **time under grip** rather than only peak force.

### Strength training: the strongest short-term evidence

A four-week randomised trial in competitive grapplers added maximal strength training to normal BJJ: loads ≥85% of 1RM, maximal intended concentric velocity, three sessions per week ([Øvretveit & Tøien](https://ntnuopen.ntnu.no/ntnu-xmlui/bitstream/handle/11250/2592737/AAM.+%C3%98vretveit+and+T%C3%B8ien.+2018.+Maximal+Strength+Training+Improves+Strength+Performance+in+Grapplers.pdf?sequence=2)).

| Outcome | Change | Effect size |
|---|---:|---:|
| Squat 1RM | +15% | 0.64 |
| Bench press 1RM | +11% | 0.64 |
| Countermovement jump | +9% | 0.54 |
| Pull-ups | +33% | 0.57 |
| Push-ups | +32% | 0.64 |
| Sit-ups | +13% | 0.59 |

Body mass was unchanged, which matters in a weight-class sport. The control group, training BJJ only, showed no improvement — and their sit-up performance declined 11%. The practical reading is that **BJJ training alone does not maintain or build maximal strength**, and a short, low-volume, high-intensity block is enough to move it.

### Structuring the physical side

The NSCA practical review recommends full-body sessions, minimum effective dose, cluster sets on primary lifts, and avoiding unnecessary hypertrophy in weight-class athletes ([NSCA](https://www.nsca.com/contentassets/246f9b22016841e68ad57b43efe15f32/coach-10.2.6-developing-strength-power-and-endurance-in-the-brazilian-jiu-jitsu-athlete.pdf)). Its example week pairs two lifting days with two maximum-aerobic-speed interval days (45s at 100% MAS / 45s at 75%, 3–4 sets), and later shifts to 25s at 80% MAS / 5s maximal.

A practical default for a hobbyist:

- **2–3 full-body strength sessions per week**, 3–5 sets of 3–5 reps at 80–90% on a hinge, a squat, a press and a pull; 20–30 minutes total.
- **Grip work twice weekly**: gi hangs, towel pull-ups, static holds 30–60 seconds; track time, not load.
- **Conditioning once or twice weekly**: MAS intervals in the base phase; BJJ-specific blocks (117–170s work / 20s rest, with 3–5s surges) in the build phase.
- **Mobility**: shoulders, hips, lumbar spine, posterior chain, as a short daily or pre-session practice rather than a separate long session.

### Load monitoring

Session-RPE is validated for combat sports: RPE is higher in competition than pre-competition periods and correlates with heart-rate-derived load at r = 0.58–0.95 (Edwards) and r = 0.52–0.86 (Banister) ([RPE review](https://pubmed.ncbi.nlm.nih.gov/28933715/)). The standard calculation is RPE (1–10) × duration in minutes.

Heart-rate variability has weaker but positive support: a meta-analysis of six RCTs found HRV-guided training improved VO₂max with an effect size of 0.402 versus 0.215 for predefined training, a small between-group difference, with high heterogeneity (I² = 94%) ([HRV meta-analysis](https://pmc.ncbi.nlm.nih.gov/articles/PMC7663087/)). It is a reasonable optional input, not a gate.

### Injury profile

- Knee 22%, chest/rib 22%, then shoulder; most injuries occur in training rather than competition; beginners and men over 30 at higher risk ([injury review](https://www.scielo.br/j/rbort/a/RDCRjTpRtPrKbZP4G4L3fWN/?lang=en)).
- Competition injury rate 9.2 per 1,000 exposures, 78% orthopaedic, with the elbow the most commonly injured joint and elbow injuries twice as common as knee injuries — consistent with armbar exposure ([NSCA](https://www.nsca.com/contentassets/246f9b22016841e68ad57b43efe15f32/coach-10.2.6-developing-strength-power-and-endurance-in-the-brazilian-jiu-jitsu-athlete.pdf)).
- Community-logged data show left knee 13.1%, right knee 11.2%, lower back 6.9%, front ribcage 6.8%, neck 6.0% ([Beltchecker](https://www.beltchecker.com/state-of-bjj-2026)).

For an app, this supports a body-region injury log with mechanism, severity and return-to-training date, plus a risk flag for beginners over 30 and a pre-competition elbow/shoulder note.

---

## Practice design

### Constraints-led games

The ecological dynamics literature argues that combat is an interpersonal synergy, and that skill is the ability to perceive and act on affordances that emerge and decay during interaction. Two practical implications are directly implementable ([ecological dynamics](https://d-nb.info/1206166940/34)):

- **Representative practice.** Training should preserve the perceptual and affective demands of competition; ordinary sparring may be too cooperative and too predictable.
- **Brinkmanship.** Athletes should learn to operate near the edge of their action boundaries, in meta-stable regions where either athlete can win.

Biernacki's micro-battles are the practical form: a half-guard game where both players only fight for the underhook; an arm-drag game where the round ends the moment the drag succeeds. These are small, scorable, and repeatable — which makes them trackable in a way that "did some drilling" is not.

### Deliberate practice

Keenan Cornelius's Legion model is the simplest version: pick one technique for each phase — takedown, passing, guard — and strictly aim to do those techniques in class for a set period ([Legion](https://legionsandiego.com/how-we-use-deliberate-practice-at-legion-to-improve-our-jiu-jitsu/)). The constraint is the point: operating within limits forces creativity.

### Spaced review

Giles's eight-week cycle with a ninth revision week is the clearest example, and it maps onto well-established findings that spacing and retrieval improve retention relative to massed practice ([Giles](https://www.sonnybrown.net/lachlan-giles-interview-bjj-lesson-structure/)). For a curriculum feature, the default should be: every technique enters a review queue, resurfaces at increasing intervals, and is retired only after it has been demonstrated live.

### Video feedback

Video self-modelling has moderate positive evidence: a meta-analysis of ten studies found a post-test effect of SMD 0.81 on movement performance, though the effect was not significant one week later (SMD 0.59, p = 0.09), and dose was the main moderator ([self-modelling meta-analysis](https://europepmc.org/article/MED/42688263)). A review of video feedback in physical education found nine of eleven studies reported significant improvements, with visual feedback generally outperforming verbal feedback alone — but noted few retention tests ([video feedback review](https://d-nb.info/1251189709/34)).

The honest reading: video helps, especially when combined with expert or coach feedback and repeated over time, but the effect fades without continued practice. An app should prompt review, not assume a single clip changes anything.

### Partner variety

The ecological literature recommends regular partner switching and warns against learning only with a preferred partner, because adapting to different sizes, levels and styles expands the range of actions explored ([ecological dynamics](https://d-nb.info/1206166940/34)). This is also Danaher's competition-season prescription and Faria's second-best progress test.

---

## What the evidence does not support

- **The 10,000-hour rule.** Biernacki cites it specifically as largely debunked, and uses it only as a story about early, focused exposure.
- **A belt countdown.** Medians hide a 9.5–14.1 year interquartile range, and the IBJJF minimum is roughly a third of the median. Any single date is false precision.
- **"90% quit before blue belt."** This is described as a folk statistic with no produced dataset ([Jitsai](https://www.jitsai.com/gyms/research/)).
- **Attendance as a proxy for skill.** Mat time is a supporting input, not evidence of ability; coaches consistently describe performance under pressure as decisive.
- **HRV as a precise readiness oracle.** The effect is small and heterogeneous; it is one input among several.
- **A hard drilling-versus-rolling dichotomy.** The elite consensus is a sequence — cooperative repetition, then constrained resistance, then free rounds — not a choice between them.

---

## A default 12-week block

This is a synthesis, not a prescription from any single source. It is offered as the default the app should start from and then personalise.

| Weeks | Jiu-jitsu focus | S&C focus | Testing |
|---|---|---|---|
| 1–3 | One defensive position per week; survive-first positional rounds | Strength accumulation (3×5 @ 75–80%); MAS intervals 1:1 | Baseline: grip endurance, CMJ, 1RM or estimated 1RM |
| 4 | Review and low volume | Deload 40% | Re-test grip endurance |
| 5–7 | Same positions, now escape-to-guard; add one guard and one sweep | Strength intensification (4×3 @ 85%); BJJ-specific intervals | Mid-block video comparison |
| 8 | Review week: mini-tests from each position | Deload | Skill checks |
| 9–11 | Chain: escape → guard → sweep; add one submission from a held position | Power/conversion (3×3 @ 70% fast); shorter, sharper conditioning | Live-round success rates for focus techniques |
| 12 | Consolidate; competition simulation if relevant | Taper 40–60% if competing | End-of-block re-test and video vs week 1 |

---

## Limitations

- The elite-practice material is largely drawn from interviews, articles and instructional summaries rather than peer-reviewed coaching studies. Where a claim is attributed to a coach, it is their stated position, not an experimentally verified effect.
- BJJ-specific performance science is thin. The strongest studies are small (n = 14 in the maximal-strength trial), and several reviews explicitly call for better standardisation.
- Beltchecker data are self-selected: people who stop before blue belt are largely missing and black belts are overrepresented, so absolute timelines are likely optimistic.
- The injury literature is heterogeneous in definition and mostly cross-sectional; the review itself rates the overall risk of bias as moderate.
- The retention figures cited from gym-facing research are operator data, not peer-reviewed cohort studies. They are directionally useful and should be labelled as such in any product.
- There is no high-quality evidence that any specific app-based tracking method improves BJJ outcomes. The design recommendations in the companion specification are inferences from the above, not tested interventions.

---

## Sources

- [Beltchecker, State of BJJ 2026](https://www.beltchecker.com/state-of-bjj-2026)
- [Bournemouth University, technique utilisation at white and blue belt](https://eprints.bournemouth.ac.uk/32250/7/full_548b4060f984be99373810dcf90ccbd3_styled.pdf)
- [Danaher on building a training plan](https://letsbjj.com/en/news/news-20261129-guide-john-danaher-training-plan/)
- [Danaher's four principles for faster improvement](https://letsbjj.com/en/news/news-20250927-guide-danaher-four-keys-submission-rate/)
- [Danaher on goal-setting](https://www.bjjee.com/articles/john-danaher-breaks-down-how-to-set-jiu-jitsu-goals/)
- [Faria on measuring progress without competing](https://letsbjj.com/en/news/news-20250809-guide-how-to-measure-bjj-progress/)
- [Faria's foundations of foundations](https://bjj.media/news/faria-foundations-of-foundations)
- [Giles on lesson structure and self-directed learning](https://www.sonnybrown.net/lachlan-giles-interview-bjj-lesson-structure/)
- [Giles on where competitors waste training time](https://letsbjj.com/en/news/news-20261123-guide-lachlan-giles-training-the-wrong-things/)
- [Ribeiro, Jiu-Jitsu University structure](https://letsbjj.com/en/instructionals/jiu-jitsu-university-by-saulo-ribeiro/)
- [Ribeiro interview on teaching](https://www.artemisbjj.com/saulo2/)
- [Positional hierarchy primer](https://bjj.media/news/positional-hierarchy-white-belt)
- [Biernacki on pedagogy, concepts and gamification](https://www.sonnybrown.net/rob-biernacki-interview-pedagogy-bjj-concepts/)
- [Mihkelson defensive system review](https://letsbjj.com/en/news/news-20260526-review-priit-mihkelson-defense/)
- [Rickson Gracie, invisible jiu-jitsu](https://bjj.media/news/rickson-invisible-jiu-jitsu)
- [Haueter's golden fundamentals](https://bjjfanatics.com/blogs/news/the-golden-fundamentals-of-chris-haueter)
- [Galvão's drilling concepts](https://jiujitsustyle.com/articles/andre-galvao-bjj-drilling-concepts-2026)
- [Roger Gracie on basics](https://letsbjj.com/en/news/news-20260312-guide-roger-gracie-basics-interview/)
- [Belt promotion criteria](https://dojotrack.com/blog/belt-promotion-criteria/)
- [IBJJF graduation requirements](https://rollbook.app/blog/ibjjf-belt-graduation-requirements/)
- [Injury epidemiology systematic review](https://www.scielo.br/j/rbort/a/RDCRjTpRtPrKbZP4G4L3fWN/?lang=en)
- [Physical and physiological profiles of BJJ athletes](https://pmc.ncbi.nlm.nih.gov/articles/PMC5306420/)
- [James, evidence-based training plan for BJJ](https://journals.lww.com/nsca-scj/fulltext/2014/08000/an_evidenced_based_training_plan_for_brazilian.2.aspx)
- [NSCA, developing strength, power and endurance in the BJJ athlete](https://www.nsca.com/contentassets/246f9b22016841e68ad57b43efe15f32/coach-10.2.6-developing-strength-power-and-endurance-in-the-brazilian-jiu-jitsu-athlete.pdf)
- [Øvretveit & Tøien, maximal strength training in grapplers](https://ntnuopen.ntnu.no/ntnu-xmlui/bitstream/handle/11250/2592737/AAM.+%C3%98vretveit+and+T%C3%B8ien.+2018.+Maximal+Strength+Training+Improves+Strength+Performance+in+Grapplers.pdf?sequence=2)
- [RPE for combat-sport load quantification](https://pubmed.ncbi.nlm.nih.gov/28933715/)
- [HRV-guided training meta-analysis](https://pmc.ncbi.nlm.nih.gov/articles/PMC7663087/)
- [Ecological dynamics approach to combat sports](https://d-nb.info/1206166940/34)
- [Self-modelling meta-analysis](https://europepmc.org/article/MED/42688263)
- [Video-based visual feedback review](https://d-nb.info/1251189709/34)
- [Legion on deliberate practice](https://legionsandiego.com/how-we-use-deliberate-practice-at-legion-to-improve-our-jiu-jitsu/)
- [Jitsai, why BJJ students quit](https://www.jitsai.com/gyms/research/)
