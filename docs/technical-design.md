# Technical design

A self-hosted web app to manage collections of anything (vinyl records, LEGO, card decks, …) with
user-defined fields, and to share a **have** and **want** list per collection.

Decided in a design session on 2026-11-11. Build plan and tickets: [releases/v1/overview.md](releases/v1/overview.md).

## Scope

**One owner.** A single admin account manages everything. Everyone else is an anonymous, read-only visitor. The owner
can also connect an AI agent through the MCP server at `/api/mcp`, which acts as the owner after a one-time approval
(TICKET-MCP-01, [ADR 0006](adr/0006-mcp-with-oauth.md)).

| v1 | v2 |
|---|---|
| First-run setup, admin login | Restore from export zip (empty instance only) |
| Collections with field editor and public toggle | Mapped CSV import (design still open, see [TICKET-IMP-01](import/tickets/TICKET-IMP-01-csv-import.md)) |
| Items: one image, `have` + quantity, `want` + rank | Catalog lookups (Discogs, Rebrickable, Scryfall) |
| Table and grid views, search / sort / filter | |
| Public index and public collection pages | |
| Full zip export (JSON + CSV + images) | |
| NL + EN UI | |

## Domain

### Collection

- A collection **is** its own schema: one level, no separate "type". Categorising inside a collection is done
  with a select field plus a filter.
- Has `name`, `slug`, `is_public` (default **off**), `default_view` (`table` | `grid`), a `title_field_id`, and an
  optional `image`: one picture of the whole collection, stored and served like an item image, shown on its cards, above
  its items and as the public link preview (TICKET-COL-06).
- `default_sort` / `default_dir` (TICKET-COL-07): the have tab's order when the URL has no `sort`, stored as the `sort`
  param takes it (`created` or a field id; null = the title). Checked on read: a deleted field, or a private one on a
  public page, falls back to the title. The want tab always opens by rank.
- `title_link_field_id` (TICKET-COL-09): a `url` field the title links to, `ON DELETE SET NULL`. On public pages the
  title opens the item's value there; in admin the title stays the edit link and a "↗" opens the source. Used only
  while the field is still a `url` field the viewer may see, and only for an http(s) value.
- `item_image` (TICKET-COL-08): an optional image shown for the collection's items without one, stored like an item
  image, set in its own form in the settings. It is decorative in lists (`alt=""`, no enlarge dialog), goes with the
  collection on delete, and is exported like the collection picture (`itemImage` in `data.json`).
- Which wishlists show its wants is chosen on each wishlist, not on the collection (TICKET-WSH-12, see § Wishlist).
  Migration 014 dropped the per-collection `show_on_wishlist` (TICKET-WSH-06).

### Field

- Types: `text`, `number`, `date`, `select`, `checkbox`, `url`, `rating`. Nothing nested.
- A `rating` stores a whole number from 1 to its `rating_max` (2..10, default 5) and shows that many of its
  `rating_symbol` (one grapheme, default ★) in ink, the rest faded. Lowering the maximum is refused while an item is
  rated above it. It sorts numerically, isn't searched, and can't be the title field (TICKET-COL-05).
- Each field has: `label`, `type`, `options` (select only: list of strings), `required`, `is_public` (default on),
  `position`, and an optional `prefix` / `suffix` (text, number and select only, ≤ 20 characters, display-only: shown
  around a non-blank value, never stored in it, so sort, search and conversions see the plain value; TICKET-COL-04).
- **Title field**: exactly one per collection, always required and always public. Created with the collection.
- `is_public = false` fields (e.g. purchase price, storage location) **never leave the server** on public routes.
  They are stripped at the query layer, not only hidden in the UI.

### Item

- `status`: `have` or `want`.
  - `have` carries `quantity` (integer ≥ 1, default 1). No rank.
  - `want` carries `rank` (dense integer, 1..n per collection). No quantity.
  - Enforced with a CHECK constraint.
- `values`: JSON object keyed by **field id**, so renaming a field touches no item data.
- One optional image.

### Want ranking

- Rank is per collection, dense integers 1..n, 1 = most wanted.
- Reorder by drag-and-drop **or** by typing a rank number; the other wants shift to make room. Both go through one
  transaction that renumbers.
- `have → want`: item joins at the **bottom** (rank n+1).
- `want → have`: rank is cleared and the gap closed.
- Deleting a want closes the gap.
- See [ADR 0004](adr/0004-dense-integer-ranks.md).

### Wishlist

- Wishlists are not bound to a collection (TICKET-WSH-01; several since TICKET-WSH-08). Each has a name, a slug
  (`slugify` / `uniqueSlug` like collections, unique among wishlists only: they live under `/wishlist/`), and is
  private or public on its own. Listed by name, like collections; no manual order. A new one is private with no
  collections picked; migration 012 turned the one wishlist into `Wishlist` / `wishlist` with its visibility, so it
  looked as before.
- Items have fixed fields: title (required), link (http(s) only), note, price (free text: nothing sorts or sums it)
  and one image. Nothing on them is private. An item belongs to one wishlist; moving it to another is delete and add.
- Ranked exactly like collection wants, per wishlist: dense 1..n, a new item joins at the bottom, deleting closes the
  gap, moves clamp and renumber in one transaction (`moveInList`), never touching another wishlist's ranks.
- An item you receive is deleted: there is no received state.
- Picked collections (`wishlist_collections`, TICKET-WSH-12): each wishlist picks and orders the collections whose
  wants in its price range (`min_price` / `max_price`) show on its public page. Ranked dense 1..n per wishlist like
  its items; a new pick joins at the bottom, removing one or deleting the collection closes the gap. A picked private
  collection stays picked but isn't shown, and neither is one without wants in the range. Picked in the wishlist's
  settings; nothing is picked automatically. Migration 014 replaced `show_reminders` and the collections'
  `show_on_wishlist` with it: a wishlist with reminders on got every opted-in collection, by name.

### Schema evolution

| Change | Behaviour |
|---|---|
| Rename field | Free: values are keyed by id. |
| Reorder fields | Free: changes column order and form order. |
| Delete field | Confirm, then remove the key from every item. The export is the undo. |
| Change field type | Preview: convert what parses, list values that would be blanked, apply on confirm. |
| Rename select option | Rewrite matching item values (one `json_set` UPDATE). |
| Remove select option | Preview affected items, blank those values on confirm. The last option stays. |
| Make a field required | Allowed; existing blank values stay until the item is next edited. |
| Change a rating's maximum | Raising: free. Lowering: refused while an item is rated above it, with the count. |
| Change to or from rating | To: whole numbers 1..5 convert (max 5, ★). From: the number, or its string form ("4"). |

### Slugs

- Generated from the name (`Magic: The Gathering` → `magic-the-gathering`), unique, editable.
- No redirect from an old slug: old shared links 404. Accepted for a personal app.
- Reserved: `admin`, `setup`, `uploads`, `api`, `locale`, `theme`, `assets`, `wishlist`. Migration 010 moved a collection
  already at `wishlist` to the first free `wishlist-N` (TICKET-WSH-04).
- See [ADR 0005](adr/0005-plain-public-slugs.md).

## Routes

### Public (no client JS)

| Route | Shows |
|---|---|
| `/` | Index of public collections, below one full-width card per public wishlist, by name (TICKET-WSH-05, TICKET-WSH-10). |
| `/wishlist/:slug` | A public wishlist, in rank order (TICKET-WSH-04), then the in-budget wants of its picked public collections, in the picked order (TICKET-WSH-06, TICKET-WSH-12). 404 while it is private or unknown. |
| `/wishlist` | Redirects (302) to the first public wishlist by name, so links from before there were several keep working; 404 when none is public (TICKET-WSH-10). |
| `/:slug` | The `have` tab of a public collection. |
| `/:slug/want` | The `want` tab, ordered by rank by default. |
| `POST /locale` | Sets the locale cookie and redirects back (works without JS). |
| `POST /theme` | Sets the theme cookie (`system` / `light` / `dark`) and redirects back (works without JS). |

- Private or unknown collections return **404**, not a login prompt.
- View, search, sort, filter and grouping live in the query string and are handled on the server through GET forms:
  `?view=grid&q=blue&sort=<fieldId>&dir=desc&f.<fieldId>=<value>&group=<fieldId>`.
- `group` (TICKET-ITM-06) takes a choice, yes/no or text field other than the title (public fields only on public
  pages). `groupItems` splits the already filtered and sorted list in memory: a text value on its commas
  (case-insensitive, first spelling names the group, groups sorted by the locale), a choice in option order, a
  checkbox Yes then No, items without a value last. Each group is a `<details open>` holding the current view, so it
  folds without JS. Want drag-and-drop is off while grouped; the rank inputs stay.
- Public pages should ship essentially no client JS. Interactive primitives use native `<dialog>` and the
  Popover API.

### Admin

| Route | Purpose |
|---|---|
| `/setup` | Set the admin password. Works only while no admin exists, then 404s for good. |
| `/admin` | Login (unlinked from the public site), then dashboard: list of collections. |
| `/admin/collections/new` | Create a collection. |
| `/admin/c/:slug` | Items in table or grid view, have/want tabs, search / sort / filter, reorder wants. |
| `/admin/c/:slug/settings` | Name, slug, public toggle, default view, delete collection. |
| `/admin/c/:slug/fields` | Field editor. |
| `/admin/c/:slug/items/new`, `/admin/c/:slug/items/:id` | Item form. |
| `/admin/wishlists` | The wishlists by name with visibility and item count; "New wishlist" (TICKET-WSH-09). |
| `/admin/wishlists/new` | Create a wishlist from a name; the slug is generated, unique among wishlists. |
| `/admin/w/:slug` | One ranked wishlist, reorder by drag or typed rank (TICKET-WSH-03). |
| `/admin/w/:slug/items/new`, `/admin/w/:slug/items/:id` | Wishlist item form: title, link, note, price, image; Delete. An item of another wishlist 404s. |
| `/admin/w/:slug/settings` | Name, slug, public toggle, budget range, cover, the picked collections in order (add, drag or move, remove; TICKET-WSH-12), delete wishlist (with its items' images). |
| `/admin/settings` | Default language for visitors; connected apps with Revoke (TICKET-MCP-01). |
| `/admin/authorize` | OAuth consent for an agent: Approve or Deny (TICKET-MCP-01). |
| `/admin/export` | Download the full export zip. |

Admin pages may use client components freely.

### API (TICKET-MCP-01, [ADR 0006](adr/0006-mcp-with-oauth.md))

Served by `src/features/mcp/api.ts` ahead of React Router. Exempt from the cross-origin write check; never read the
session cookie.

| Route | Purpose |
|---|---|
| `POST /api/mcp` | MCP over Streamable HTTP, stateless. `Authorization: Bearer` only; 401 with `WWW-Authenticate` otherwise. |
| `GET /.well-known/oauth-protected-resource/api/mcp` | Protected Resource Metadata (RFC 9728). |
| `GET /.well-known/oauth-authorization-server` | Authorization Server Metadata (RFC 8414). |
| `POST /api/oauth/register` | Dynamic Client Registration (RFC 7591). |
| `POST /api/oauth/token` | Authorization code with PKCE, refresh token with rotation. |

Tools (`src/features/mcp/tools.ts`): collections (`list_collections`, `get_collection`, `create_collection`), fields
(`create_field`, `update_field`), items (`list_items`, `get_item`, `create_item`, `update_item`, `delete_item`,
`move_want`) and the wishlists (TICKET-WSH-07, TICKET-WSH-11: `list_wishlists`, `create_wishlist`, `list_wishlist`
and `create_wishlist_item` by wishlist slug, `update_wishlist_item`, `delete_wishlist_item`, `move_wishlist_item` by
item id, their output naming the item's wishlist; a wishlist's output lists its picked `collections` slugs in order).
Visibility, the picked collections, and deleting a collection or a wishlist, stay admin-UI only.

## Auth and security

- First-run `/setup` stores a password hash in `admin`. Hash with `node:crypto` `scrypt` and compare with
  `timingSafeEqual` (no native dependency).
- Sessions: random 32-byte token in an `httpOnly`, `SameSite=Lax`, `Secure` cookie; the DB stores its SHA-256 hash.
  30-day expiry, sliding.
- Login rate limit: 5 failed attempts per minute, in memory (single process).
- Lost password: `npm run reset-password` inside the container.
- Every server action re-checks the session. Actions are public HTTP endpoints even when nothing links to them.
- All action input is validated with zod on the server.
- Mutating requests check `Origin` matches the host, on top of `SameSite=Lax`.
- TLS is handled by the reverse proxy in front of the app. The `Secure` cookie requires HTTPS.
- Agents (TICKET-MCP-01, [ADR 0006](adr/0006-mcp-with-oauth.md)): OAuth 2.1 with this app as the authorization
  server. Opaque tokens stored as SHA-256 hashes (access 1 h, refresh 30 days with rotation and reuse detection, codes
  60 s), bound to `<origin>/api/mcp`. Admin pages send `frame-ancestors 'none'` so the consent page can't be framed.
  An agent's image URL (TICKET-MCP-02) may not reach an internal address, since content the agent reads can steer
  it: the download refuses hosts that resolve to loopback, private, link-local or CGNAT ranges, and doesn't follow
  redirects. The admin UI's own URL field keeps the plain download (the owner's choice).

## Images

- Source: file upload (max 15 MB) **or** a pasted URL. URLs are downloaded once and stored like uploads (no
  hotlinking: links rot and leak visitor IPs).
- `sharp` produces `<uuid>.webp` (max 1000 px) and `<uuid>.thumb.webp` (max 300 px). The original is not kept.
- Served from `/uploads/`. Filenames are random UUIDs, so images of private collections are unlisted, not
  access-controlled. Accepted.
- Replacing or deleting an item's image deletes the old files.
- Request bodies over 16 MB are refused in `entry.rsc` before React Router buffers them (by Content-Length, and while
  streaming for chunked bodies); the reverse proxy holds the real limit. HEIC isn't decoded by the prebuilt `sharp`.

## Export (backup)

`GET /admin/export` streams `hoardr-export-<date>.zip`:

```
data.json            # full backup: settings, collections, fields, items, wishlists. The format v2 restore reads.
csv/<slug>.csv       # one human-readable file per collection, columns = field labels + status/quantity/rank/image
csv/_wishlist-<slug>.csv  # one per wishlist: rank, title, link, note, price, image (a slug can't start with "_")
images/<file>.webp   # all images
```

Both `data.json` and the CSVs reference images by their path inside the zip (`images/<uuid>.webp`). `data.json`
carries a `version` number for v2 restore: 2 added the one wishlist (TICKET-WSH-02) under a `wishlist` key; 3 has
several (TICKET-WSH-08), under `wishlists: [{ name, slug, isPublic, showReminders, items }]`; 4 (TICKET-WSH-12)
replaces `showReminders` with `collections` (the picked collections' slugs, in order) and drops the collections'
`showOnWishlist`.

## Data model

```sql
admin(id INTEGER PRIMARY KEY CHECK (id = 1), password_hash TEXT NOT NULL)
sessions(token_hash TEXT PRIMARY KEY, expires_at INTEGER NOT NULL)
settings(id INTEGER PRIMARY KEY CHECK (id = 1), default_locale TEXT NOT NULL DEFAULT 'en')
         -- 009 added wishlist_public, 012 dropped it for wishlists.is_public
collections(id INTEGER PRIMARY KEY, slug TEXT UNIQUE NOT NULL, name TEXT NOT NULL,
            is_public INTEGER NOT NULL DEFAULT 0, default_view TEXT NOT NULL DEFAULT 'table',
            title_field_id INTEGER, created_at INTEGER, updated_at INTEGER,
            image TEXT,  -- 004
            default_sort TEXT, default_dir TEXT NOT NULL DEFAULT 'asc',  -- 006
            title_link_field_id INTEGER REFERENCES fields ON DELETE SET NULL,  -- 007
            item_image TEXT)  -- 008; 011 added show_on_wishlist, 014 dropped it
fields(id INTEGER PRIMARY KEY, collection_id INTEGER NOT NULL REFERENCES collections ON DELETE CASCADE,
       label TEXT NOT NULL, type TEXT NOT NULL, options_json TEXT, required INTEGER NOT NULL DEFAULT 0,
       is_public INTEGER NOT NULL DEFAULT 1, position INTEGER NOT NULL,
       prefix TEXT, suffix TEXT,  -- 002
       rating_max INTEGER, rating_symbol TEXT)  -- 003
items(id INTEGER PRIMARY KEY, collection_id INTEGER NOT NULL REFERENCES collections ON DELETE CASCADE,
      status TEXT NOT NULL CHECK (status IN ('have','want')),
      quantity INTEGER, rank INTEGER,
      values_json TEXT NOT NULL DEFAULT '{}', image TEXT, created_at INTEGER, updated_at INTEGER,
      CHECK ((status = 'have' AND coalesce(quantity, 0) >= 1 AND rank IS NULL)
          OR (status = 'want' AND coalesce(rank, 0) >= 1 AND quantity IS NULL)))
-- 005: OAuth for agents (TICKET-MCP-01). Codes and tokens by SHA-256 hash; a client's go with it.
oauth_clients(id TEXT PRIMARY KEY, name TEXT NOT NULL, redirect_uris_json TEXT NOT NULL,
              approved_at INTEGER, last_used_at INTEGER, created_at INTEGER)
oauth_codes(code_hash TEXT PRIMARY KEY, client_id TEXT NOT NULL REFERENCES oauth_clients ON DELETE CASCADE,
            redirect_uri TEXT NOT NULL, code_challenge TEXT NOT NULL, resource TEXT NOT NULL, expires_at INTEGER NOT NULL)
oauth_tokens(token_hash TEXT PRIMARY KEY, client_id TEXT NOT NULL REFERENCES oauth_clients ON DELETE CASCADE,
             kind TEXT NOT NULL CHECK (kind IN ('access','refresh')), resource TEXT NOT NULL,
             expires_at INTEGER NOT NULL, used_at INTEGER)
-- 009, 012: wishlists (TICKET-WSH-01, TICKET-WSH-08). Ranks dense 1..n per wishlist.
wishlists(id INTEGER PRIMARY KEY, name TEXT NOT NULL, slug TEXT UNIQUE NOT NULL,
          is_public INTEGER NOT NULL DEFAULT 0,  -- 012 added show_reminders, 014 dropped it
          created_at INTEGER, updated_at INTEGER,
          image TEXT, min_price REAL, max_price REAL)  -- 013
wishlist_items(id INTEGER PRIMARY KEY, wishlist_id INTEGER NOT NULL REFERENCES wishlists ON DELETE CASCADE,
               title TEXT NOT NULL, link TEXT, note TEXT, price TEXT, image TEXT,
               rank INTEGER NOT NULL CHECK (rank >= 1), created_at INTEGER, updated_at INTEGER)
-- 014: the collections each wishlist shows (TICKET-WSH-12). Ranks dense 1..n per wishlist.
wishlist_collections(wishlist_id INTEGER NOT NULL REFERENCES wishlists ON DELETE CASCADE,
                     collection_id INTEGER NOT NULL REFERENCES collections ON DELETE CASCADE,
                     rank INTEGER NOT NULL CHECK (rank >= 1), PRIMARY KEY (wishlist_id, collection_id))
```

- `created_at` / `updated_at` are unix seconds (`DEFAULT (unixepoch())`).
- The CHECK uses `coalesce` because a bare `quantity >= 1` is NULL for a NULL quantity, and SQLite's CHECK only
  rejects FALSE: a `have` without a quantity would slip through.
- The schema lives in [migrations/001-initial.sql](../migrations/001-initial.sql); later changes are new numbered files.
- Values in `values_json` are keyed by field id as a string: `{"12": "Kind of Blue", "13": 1959}`.
- Search uses `json_each(values_json)` restricted to text-like field ids. Sort uses
  `json_extract(values_json, '$."<id>"')`.

## Stack

| Concern | Choice |
|---|---|
| MCP | `@modelcontextprotocol/server` (SDK v2, exact pin), stateless Streamable HTTP. See [ADR 0006](adr/0006-mcp-with-oauth.md). |
| Rendering | React 19 Server Components via **React Router v8 RSC, data mode**, on **`@vitejs/plugin-rsc`**, served by **Express** through `@remix-run/node-fetch-server`. See [ADR 0001](adr/0001-rsc-react-router-vite.md). |
| Versions | **Exact pins** for `react`, `react-dom`, `react-server-dom-*`, `react-router`, `@vitejs/plugin-rsc`, `@lingui/*`. Everything in this layer is officially experimental. |
| Mutations | `'use server'` actions bound to `<form action>`, so they work before hydration. Client-invoked actions only where a form doesn't fit (dropping a dragged want), with `useOptimistic`. |
| Client components | Admin: allowed freely. Public: avoid. Drag-and-drop uses native HTML drag events, no `@dnd-kit`. |
| Database | `better-sqlite3`, plain SQL, numbered `.sql` migrations applied at startup. See [ADR 0003](adr/0003-plain-sql.md). |
| Validation | zod. Item schemas are built at runtime from a collection's field definitions by one function shared by server and client. |
| Styling | Tailwind (v4, `@tailwindcss/vite`). Colour tokens hold a day and a night value (`light-dark()`); `color-scheme` on `<html>` picks one, from the device or the `theme` cookie (TICKET-UI-03). |
| UI library | Own components in `src/ui/`: native `<dialog>` / Popover API, variants with `cva` + `tailwind-merge`. No showcase page, no Storybook. |
| i18n | Lingui, explicit message ids, minimal JSON catalogs, NL + EN. Imports go through `src/i18n/` where possible. See [ADR 0002](adr/0002-lingui-explicit-ids.md). |
| Locale | Cookie → `Accept-Language` → `settings.default_locale`. No URL prefix. User-typed content (collection names, field labels, options) is not translated. |
| Images | `sharp`. |
| Zip | `yazl` for writing (v2 restore: `yauzl`, same author). CSV writing is a small hand-written RFC 4180 escaper. |
| Tests | vitest unit tests for most logic. No component tests unless asked. |
| Deploy | One Docker image (`node:*-slim`, glibc, for `sharp` and `better-sqlite3` prebuilds), one `/data` volume holding `db.sqlite` and `uploads/`. Behind your TLS reverse proxy. |

### i18n caveats (from [research](research/lingui-rsc.md))

- In server components call `setI18n` per request in the root server component (Lingui stores it in `React.cache`).
- `setI18n` does **not** reach server actions (Lingui issue #2615). Translated messages returned from actions use
  `i18n._(…)` on an instance built from the request's locale.
- Client components get an `I18nProvider` fed with the locale and messages from the server.

### Backups

The `/data` volume is covered by the server's own backups. The admin export zip is the portable backup.

## Parked

- **CSV import** (v2): mapping CSV columns to status/quantity/rank, duplicate detection (match field, skip or update),
  bad-row reporting, unmapped columns becoming new fields. Open questions live in [TICKET-IMP-01](import/tickets/TICKET-IMP-01-csv-import.md).

## Ticketing defaults

Chosen while writing tickets, not in the design session. Each one is flagged in its ticket, so change it there:

- Admin password minimum length 12 ([TICKET-AUTH-01](auth/tickets/TICKET-AUTH-01-first-run-setup.md)).
- The login rate limit is global, not per IP ([TICKET-AUTH-02](auth/tickets/TICKET-AUTH-02-login-and-sessions.md)).
- Slugs truncated to 60 characters ([TICKET-COL-01](collections/tickets/TICKET-COL-01-collection-management.md)).
- No pagination in v1. Grid cards show the title + the first two fields ([TICKET-ITM-05](items/tickets/TICKET-ITM-05-collection-views.md)).
- Export includes display-size images only; thumbnails are regenerated on restore ([TICKET-BAK-01](backup/tickets/TICKET-BAK-01-export-zip.md)).
