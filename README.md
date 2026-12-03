# Training Hub

A personal, offline-first training log for strength & conditioning, BJJ and
striking. Installable on a phone as a PWA; data lives on the device
(IndexedDB) with JSON export/import. Strava and Notion are optional sync
targets via one Cloudflare Worker.

- **Setup (click-by-click):** [`SETUP.md`](SETUP.md)
- **Build status and decisions:** [`PROGRESS.md`](PROGRESS.md)
- **The brief:** [`docs/BUILD_PROMPT.md`](docs/BUILD_PROMPT.md)
- **BJJ spec and research:** [`docs/bjj-app-implementation-spec.md`](docs/bjj-app-implementation-spec.md), [`docs/bjj-progress-research.md`](docs/bjj-progress-research.md)

## Commands

```bash
npm install        # once
npm run dev        # local dev server at http://localhost:5173
npm test           # unit tests (Vitest)
npm run build      # type-check and build into dist/
npm run preview    # serve the built app locally
```

## Where things live

| Path | What |
|---|---|
| `src/types/` | All data types (extends the spec's model) |
| `src/config.ts` | Every tunable number: weights, thresholds, multipliers |
| `src/db/` | Dexie database, backup (export/import), settings |
| `src/domain/` | Pure logic (no database): S&C measures, RPE, progression, bulk adjust, 1RM, block templates, exercise library |
| `src/data/` | Database reads/writes the screens use |
| `src/lib/` | Small helpers: ULIDs, UK date/time formatting |
| `src/app/` | App shell, navigation, theme |
| `src/screens/` | One file per screen; `session/` is the set-by-set gym logger |
| `src/ui/` | Shared UI pieces and the stylesheet |
| `.github/workflows/deploy.yml` | Test → build → publish to GitHub Pages |
