# Future ideas (not being built now)

## Garmin Connect IQ wrist app for logging sets

**Idea:** a small Connect IQ "data field" or "widget" for the Fēnix 5X
Sapphire that shows the current exercise and planned set, and logs a set
with one button press ("done as planned") or the up/down buttons to adjust
reps, so the phone can stay in the bag.

**How it could work:**
- Written in Monkey C with the Connect IQ SDK. The Fēnix 5X supports
  Connect IQ 2.x/3.x apps (check the SDK device list for its exact API
  level; memory is tight on this model).
- The watch can't talk to the PWA directly. Two options:
  1. **Through Garmin Connect Mobile:** the watch app syncs a JSON payload
     via `Communications.makeWebRequest` to the Cloudflare Worker, which
     holds it until the PWA next syncs.
  2. **Through the FIT file:** record sets as FIT developer fields in a
     Strength activity; the app already plans to import FIT files (Phase 6),
     so it could read them from there. Simpler, but only after the activity
     is saved.
- The plan for today's session would be pushed to the watch from the Worker
  when the watch app opens.

**Why not now:** Garmin's own Strength activity already records sets, and
the FIT import (Phase 6) can merge those into the logged session. A wrist
app is a separate codebase in a separate language with its own release
process. Worth revisiting once the phone logging loop is proven in the gym.

## Web Push for the delayed session-RPE prompt

A PWA can't fire a timed notification while it's closed without a push
server. The Cloudflare Worker (Phase 4) could send a Web Push 20–30 minutes
after a session ends (using a Cron Trigger or a Durable Object alarm). iOS
supports Web Push only for installed home-screen apps (iOS 16.4+).
