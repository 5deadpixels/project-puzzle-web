# ShadowNet Puzzle Webgame

A _"Welcome to the Game"_-inspired browser puzzle game built with **SvelteKit (Svelte 5)**, **TypeScript**, and `@sveltejs/adapter-node`.

Players explore randomly generated "dank web" websites using real browser URLs (`/w/<slug>`) to uncover three secret key fragments and beat the 30-minute timer.

---

## How the Game Works

- **3 Progressive Wikis (`Wiki 1 → Wiki 2 → Wiki 3`)**: Each Wiki lists up to 20 sites from the `sites/` pool. Site pools are strictly **disjoint** across all three Wikis (no site repeats within a run).
- **Next-Wiki Discovery**: Wiki 1 and Wiki 2 each contain **1 site** hiding the plain-text URL (`https://.../w/<slug>`) to the next Wiki — players must copy or note it down rather than clicking an `<a>` link.
- **Key Fragments**: A 24-character hex key is generated per run and split into three 8-character chunks formatted as `<index> - <chunk>` (e.g. `1 - a1b2c3d4`). All 3 chunks are scattered across any combination of the 3 Wikis (a Wiki may hold `0`, `1`, `2`, or `3` keys).
- **Per-Session Encrypted Slugs**: Every node URL (`/w/<slug>` and `/w/<slug>/subpage.html`) is encrypted per run using **AES-256-GCM** with a session-specific secret and deterministic HMAC IV. Slugs cannot be memorized across runs, guessed, or accessed outside an active run.
- **Persistent HUD**: A top bar stays mounted across navigation with a 30-minute countdown timer, a **Wiki 1** shortcut, a **single-slot Bookmark** (saving a new page replaces the previous bookmark), a **Submit Key** modal, and an **Abandon** button.
- **Offline Dummy Sites**: Sites marked `"offline": true` in `site.json` appear on the Wiki normally but return `404` when visited.

---

## Quick Start

```sh
npm install
npm run dev
```

### Useful Scripts

```sh
npm run check      # SvelteKit sync + TypeScript / Svelte check
npm run lint       # ESLint check
npm run build      # Production build (adapter-node)
npm run preview    # Preview production build
```

### Environment Variables (Optional)

- `SITES_DIR` — Path to the website pool directory (defaults to `sites`).
- `SITES_PER_WIKI` — Max sites listed per Wiki (defaults to `20`).

---

## Adding In-Game Websites (`sites/`)

Websites are completely data-driven. Drop a folder containing `index.html` into `sites/` (kept outside `static/` so it is never publicly exposed):

- **Optional `site.json`**: Configure `title`, `description`, or `"offline": true` (for dead `404` nodes).
- **`{{GAME_PAYLOAD}}` Slots**: Place one or more `{{GAME_PAYLOAD}}` tokens in HTML or `<script>` tags. If the site is selected for a key chunk or next-wiki URL, **one** slot is chosen at random and replaced with **plain text only** (no wrapper tags, classes, or `data-*` attributes); all unchosen slots are stripped to `""`. Sites with zero `{{GAME_PAYLOAD}}` tokens act as decoy sites and are never auto-injected.

See [sites/README.md](sites/README.md) for the full authoring guide.

---

## Project Structure

```text
sites/                              # Data-driven website pool (10 sample sites included)
src/
  lib/server/
    slugs.ts                        # Per-session AES-256-GCM slug encode/decode
    sites.ts                        # Pool discovery, path-traversal guard, {{GAME_PAYLOAD}} renderer
    sessionStore.ts                 # POC in-memory session store (cookie-keyed)
    game.ts                         # Disjoint 3-wiki generator, timer & key verification
  routes/
    +page.server.ts / +page.svelte  # Lobby
    w/
      +layout.server.ts / .svelte   # Persistent HUD (timer, bookmark, key modal, nav bridge)
      [slug]/[...subpath]/          # Wiki directory & isolated site <iframe> router
    raw/[slug]/[...subpath]/        # Authenticated raw HTML & static asset endpoint
    api/game/                       # start, submit-key, abandon, bookmark endpoints
```

---

## Status & Roadmap

### Implemented (POC)

- Per-session AES-256-GCM slug router (`/w/<slug>` + subpages)
- Authenticated `/raw/<slug>/...` server with path-traversal protection and iframe navigation bridge
- Data-driven `sites/` pool with plain-text `{{GAME_PAYLOAD}}` injection, offline dummy nodes, and 10 sample sites (static, multi-page, offline, and interactive JS puzzles)
- Disjoint 3-wiki session generator, 30-minute timer, key verification, and single-slot bookmark HUD

### Planned Next

- **Database**: Prisma ORM (SQLite / MariaDB / PostgreSQL) with UUID primary keys
- **Auth**: Registration & login with Argon2id (`@node-rs/argon2`) and `HttpOnly` JWT cookies (`jose`)
- **Single-Tab Guard**: Web Locks + `BroadcastChannel` + SSE heartbeat enforcement
- **Leaderboard**: All winning runs sorted by fastest completion time
- **Deployment**: `Dockerfile` + `docker-compose.yml`
