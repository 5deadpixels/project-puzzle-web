# In-Game Website Pool (`sites/`)

Drop static website folders here to automatically add them to the game's site pool.
Nothing in `sites/` is served publicly — every file is only reachable through an active player's per-session encrypted slug (`/w/<slug>`).

## Folder Structure

```text
sites/
  my-cool-site/
    index.html         # Required entry point
    about.html         # Optional subpages
    style.css          # Optional local assets (CSS, JS, images, fonts)
    site.json          # Optional metadata shown on the Wiki
```

### Optional `site.json`

```json
{
  "title": "Display Title on Wiki",
  "description": "One-line description shown below the link on the Wiki.",
  "offline": false
}
```

- If `site.json` is omitted, the server uses `<title>` from `index.html` (or the folder name).
- Set `"offline": true` to create a dummy/dead site: it appears on the Wiki like any other node, does not require `index.html`, is never assigned a key chunk or next-wiki URL, and returns `404` when visited.

## Relative Links & Subpages

Write normal relative URLs inside your HTML:

- `<a href="about.html">` -> opens `/w/<slug>/about.html`
- `<link rel="stylesheet" href="style.css">` -> loads `/raw/<slug>/style.css`
- `<img src="images/logo.png">` -> loads `/raw/<slug>/images/logo.png`

## Placing `{{GAME_PAYLOAD}}`

Put `{{GAME_PAYLOAD}}` anywhere in `index.html` or any `.html` subpage where a key chunk or next-wiki URL is allowed to appear:

- A site may have **0, 1, or multiple** `{{GAME_PAYLOAD}}` tokens (across one or many `.html` files).
- Sites with **0** `{{GAME_PAYLOAD}}` tokens are valid decoy/filler sites — the server will **never** auto-inject anything into them or select them to hold a key chunk or next-wiki URL.
- Wiki 1 and Wiki 2 each have **exactly 1** site holding the next-wiki URL (`Wiki 2` / `Wiki 3`).
- The 3 key chunks (`1 - ...`, `2 - ...`, `3 - ...`) are distributed across **any** of the 3 wikis (a wiki may have 0, 1, 2, or all 3 keys, and all 3 are always findable).
- When a site is selected for a key chunk or next-wiki URL, **one** of its `{{GAME_PAYLOAD}}` slots is chosen at random and replaced with **plain text only** (no wrapper tags, classes, or `data-*` attributes):
  - Key chunk: `<index> - <chunk>` (e.g. `1 - a1b2c3d4`, `2 - e5f60718`, `3 - 293a4b5c`) so the player knows the chunk order.
  - Next wiki: the full plain-text URL with its random slug (e.g. `https://example.com/w/<slug>`) for the player to copy/note down — not a clickable `<a>` link.
- Because the replacement is plain text without quotes or HTML tags, `{{GAME_PAYLOAD}}` also works safely inside `<script>` tags (e.g. `const secret = "{{GAME_PAYLOAD}}";`).
- All other `{{GAME_PAYLOAD}}` tokens (on non-selected sites, or non-chosen slots on the same site) are cleanly stripped to an empty string.
