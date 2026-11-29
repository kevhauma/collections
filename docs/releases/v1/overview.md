# v1: build order and status

Progress: **49 / 51 done**

Work top to bottom. A ticket can start once everything in **Needs** is ✅. Rows marked ‖ can run in parallel with
the row above.

**Status:** ⬜ todo · 🔄 in progress · ⛔ blocked · ✅ done

This table is the source of truth for status. When a ticket is ✅, also tick its checkbox in its area's
`overview.md`, update the progress count above, and set the ticket's `Released in:` to `v1`.

| # | Ticket | Title | Milestone | Needs | Status |
|---|---|---|---|---|---|
| 1 | [PLAT-01](../../platform/tickets/TICKET-PLAT-01-stack-spike.md) | Stack spike (throwaway) | M0 Prove the stack | none | ✅ |
| 2 | [PLAT-02](../../platform/tickets/TICKET-PLAT-02-project-scaffold.md) | Project scaffold | M1 Foundation | PLAT-01 | ✅ |
| 3 | [PLAT-03](../../platform/tickets/TICKET-PLAT-03-database-and-migrations.md) | Database, migrations, initial schema | M1 Foundation | PLAT-02 | ✅ |
| 4 ‖ | [UI-01](../../ui/tickets/TICKET-UI-01-ui-library-foundation.md) | UI library foundation | M1 Foundation | PLAT-02 | ✅ |
| 5 | [I18N-01](../../i18n/tickets/TICKET-I18N-01-lingui-setup.md) | Lingui setup and locale resolution | M1 Foundation | PLAT-02, PLAT-03 | ✅ |
| 6 | [UI-02](../../ui/tickets/TICKET-UI-02-app-shells.md) | App shells and error pages | M1 Foundation | UI-01, I18N-01 | ✅ |
| 7 ‖ | [PLAT-04](../../platform/tickets/TICKET-PLAT-04-docker-deployment.md) | Docker image and deploy notes | M1 Foundation | PLAT-02, PLAT-03 | ✅ |
| 8 | [AUTH-01](../../auth/tickets/TICKET-AUTH-01-first-run-setup.md) | First-run setup | M2 Admin access | PLAT-03, UI-02, I18N-01 | ✅ |
| 9 | [AUTH-02](../../auth/tickets/TICKET-AUTH-02-login-and-sessions.md) | Admin login, sessions, request guards | M2 Admin access | AUTH-01 | ✅ |
| 10 | [AUTH-03](../../auth/tickets/TICKET-AUTH-03-reset-password-cli.md) | Password reset CLI | M2 Admin access | AUTH-02 | ✅ |
| 11 ‖ | [I18N-02](../../i18n/tickets/TICKET-I18N-02-locale-switcher-and-default.md) | Locale switcher and default locale | M2 Admin access | I18N-01, UI-02, AUTH-02 | ✅ |
| 12 | [COL-01](../../collections/tickets/TICKET-COL-01-collection-management.md) | Collection management | M3 Collections and fields | AUTH-02, UI-02 | ✅ |
| 13 | [COL-02](../../collections/tickets/TICKET-COL-02-field-editor.md) | Field editor | M3 Collections and fields | COL-01 | ✅ |
| 14 | [ITM-01](../../items/tickets/TICKET-ITM-01-item-schema-builder.md) | Item schema builder | M3 Collections and fields | COL-02 | ✅ |
| 15 | [ITM-02](../../items/tickets/TICKET-ITM-02-item-crud.md) | Create, edit and delete items | M4 Items | ITM-01 | ✅ |
| 16 | [ITM-05](../../items/tickets/TICKET-ITM-05-collection-views.md) | Collection views: table, grid, search, sort, filter | M4 Items | ITM-02 | ✅ |
| 17 ‖ | [ITM-03](../../items/tickets/TICKET-ITM-03-want-ranking.md) | Reorder wants | M4 Items | ITM-02 | ✅ |
| 18 ‖ | [ITM-04](../../items/tickets/TICKET-ITM-04-item-images.md) | Item images | M4 Items | ITM-02 | ✅ |
| 19 ‖ | [COL-03](../../collections/tickets/TICKET-COL-03-schema-evolution.md) | Field type changes and option edits | M4 Items | COL-02, ITM-02 | ✅ |
| 20 | [PUB-01](../../sharing/tickets/TICKET-PUB-01-public-index.md) | Public index of collections | M5 Sharing | COL-01, UI-02 | ✅ |
| 21 | [PUB-02](../../sharing/tickets/TICKET-PUB-02-public-collection-pages.md) | Public have and want pages | M5 Sharing | ITM-05, ITM-03, PUB-01 | ✅ |
| 22 | [BAK-01](../../backup/tickets/TICKET-BAK-01-export-zip.md) | Full export as zip | M6 Backup | ITM-04 | ⛔ Excel double-click on `;`-separator systems: CSV kept as commas by decision, criterion open |
| 23 ‖ | [COL-04](../../collections/tickets/TICKET-COL-04-field-prefix-suffix.md) | Field prefix and suffix | M7 After the first cut | COL-02, ITM-05 | ✅ |
| 24 ‖ | [COL-05](../../collections/tickets/TICKET-COL-05-rating-field.md) | Rating field | M7 After the first cut | COL-03 | ✅ |
| 25 ‖ | [UI-03](../../ui/tickets/TICKET-UI-03-dark-mode.md) | Dark mode | M7 After the first cut | UI-02, I18N-02 | ✅ |
| 26 ‖ | [COL-06](../../collections/tickets/TICKET-COL-06-collection-picture.md) | Collection picture | M7 After the first cut | COL-01, ITM-04, BAK-01 (built) | ✅ |
| 27 ‖ | [MCP-01](../../mcp/tickets/TICKET-MCP-01-admin-mcp-server.md) | MCP server for admin edits by an AI agent | M7 After the first cut | AUTH-02, ITM-02, COL-03 | ✅ |
| 28 ‖ | [UI-04](../../ui/tickets/TICKET-UI-04-pen-drawn-switcher-icons.md) | Pen-drawn switcher icons | M7 After the first cut | UI-03, I18N-02 | ✅ |
| 29 ‖ | [UI-06](../../ui/tickets/TICKET-UI-06-flags-keep-day-colours.md) | Flags keep their colours in dark mode | M7 After the first cut | UI-03, UI-04 | ✅ |
| 30 ‖ | [UI-07](../../ui/tickets/TICKET-UI-07-no-font-flash-on-navigation.md) | No font jump when switching pages | M7 After the first cut | UI-01 | ✅ |
| 31 ‖ | [UI-05](../../ui/tickets/TICKET-UI-05-pen-drawn-hover-marks.md) | Red-pen hover marks | M7 After the first cut | UI-04 | ✅ |
| 32 ‖ | [MCP-02](../../mcp/tickets/TICKET-MCP-02-create-collections-and-item-images.md) | MCP tools to create collections and set item images | M7 After the first cut | MCP-01 (built) | ✅ |
| 33 ‖ | [UI-08](../../ui/tickets/TICKET-UI-08-notebook-polish.md) | Notebook polish | M7 After the first cut | ITM-04, ITM-05 | ✅ |
| 34 ‖ | [UI-09](../../ui/tickets/TICKET-UI-09-random-fastening.md) | Pin, tape or paperclip at random per item | M7 After the first cut | UI-08 | ✅ |
| 35 ‖ | [COL-07](../../collections/tickets/TICKET-COL-07-default-sort.md) | Default sort per collection | M7 After the first cut | ITM-05 | ✅ |
| 36 ‖ | [COL-09](../../collections/tickets/TICKET-COL-09-title-source-link.md) | Link the title to a URL field | M7 After the first cut | ITM-05 | ✅ |
| 37 ‖ | [COL-08](../../collections/tickets/TICKET-COL-08-default-item-image.md) | Default image for items without one | M7 After the first cut | COL-06 | ✅ |
| 38 ‖ | [ITM-06](../../items/tickets/TICKET-ITM-06-group-by-field.md) | Group the item list by a field | M7 After the first cut | ITM-05 | ✅ |
| 39 ‖ | [UI-10](../../ui/tickets/TICKET-UI-10-page-load-and-page-turn-motion.md) | Pen-test page load, page turn and handwritten title | M7 After the first cut | UI-05, UI-07 | 🔄 |
| 40 | [WSH-01](../../wishlist/tickets/TICKET-WSH-01-wishlist-data.md) | Wishlist table and repository, with dense ranks | M8 Wishlist | ITM-03 | ✅ |
| 41 | [WSH-02](../../wishlist/tickets/TICKET-WSH-02-wishlist-in-export.md) | Wishlist items and images in the export zip | M8 Wishlist | WSH-01, BAK-01 (built) | ✅ |
| 42 ‖ | [WSH-03](../../wishlist/tickets/TICKET-WSH-03-admin-wishlist.md) | Admin wishlist page | M8 Wishlist | WSH-01, ITM-04 | ✅ |
| 43 | [WSH-04](../../wishlist/tickets/TICKET-WSH-04-public-wishlist-page.md) | Public `/wishlist` page | M8 Wishlist | WSH-01, WSH-03, PUB-02 | ✅ |
| 44 | [WSH-05](../../wishlist/tickets/TICKET-WSH-05-wishlist-on-home.md) | Wishlist card at the top of the public home page | M8 Wishlist | WSH-04, PUB-01 | ✅ |
| 45 ‖ | [WSH-06](../../wishlist/tickets/TICKET-WSH-06-collection-reminders.md) | Collection want-list reminders, with opt-out | M8 Wishlist | WSH-04, COL-01 | ✅ |
| 46 | [WSH-07](../../wishlist/tickets/TICKET-WSH-07-wishlist-mcp-tools.md) | MCP tools for the wishlist | M8 Wishlist | WSH-01, MCP-02 | ✅ |
| 47 | [WSH-08](../../wishlist/tickets/TICKET-WSH-08-several-wishlists-data.md) | Several wishlists: table, repository and export | M8 Wishlist | WSH-01..07 | ✅ |
| 48 | [WSH-09](../../wishlist/tickets/TICKET-WSH-09-admin-several-wishlists.md) | Admin pages for several wishlists | M8 Wishlist | WSH-08 | ✅ |
| 49 | [WSH-10](../../wishlist/tickets/TICKET-WSH-10-public-several-wishlists.md) | Public pages and home cards for several wishlists | M8 Wishlist | WSH-08, WSH-09 | ✅ |
| 50 ‖ | [WSH-11](../../wishlist/tickets/TICKET-WSH-11-mcp-several-wishlists.md) | MCP tools for several wishlists | M8 Wishlist | WSH-08 | ✅ |
| 51 | [WSH-12](../../wishlist/tickets/TICKET-WSH-12-pick-collections-per-wishlist.md) | Pick and order the collections on each wishlist | M8 Wishlist | WSH-06, WSH-08..11 | ✅ |

## Why this order

- **PLAT-01 first.** Every layer of the stack is experimental, so its findings can change the scaffold, the i18n
  setup and how public pages avoid client JS.
- **ITM-05 before ITM-03.** The reorder controls live inside the want-tab list that ITM-05 builds.
- **PUB-01 can start any time after COL-01.** It's listed late only because PUB-02 needs the items work first.
- **BAK-01 last.** Its round-trip test needs images to exist.
- **WSH-02 right after WSH-01.** No build should hold wishlist data that the export misses.
- **WSH-07 last in M8.** MCP comes after the owner-facing pages, by decision. It only needs WSH-01, so it can move up.

## Milestones

| Milestone | Done when |
|---|---|
| M0 Prove the stack | Spike results recorded, versions pinned, go/no-go per layer |
| M1 Foundation | A translated, styled shell runs from a Docker image with a migrated DB |
| M2 Admin access | The owner can set up, log in, switch language and recover the password |
| M3 Collections and fields | Collections with custom fields can be defined |
| M4 Items | Items with images, have/want, ranks, views and safe schema changes |
| M5 Sharing | Public index and have/want pages, with private fields never leaked |
| M6 Backup | Full zip export |
| M7 After the first cut | Field units, ratings, dark mode and collection pictures: independent tickets added after M6 |
| M8 Wishlist | A public, ranked general wishlist with collection reminders, backed up and editable by MCP |

## Dependency graph

```mermaid
graph LR
  PLAT01[PLAT-01 spike] --> PLAT02[PLAT-02 scaffold]
  PLAT02 --> PLAT03[PLAT-03 database]
  PLAT02 --> UI01[UI-01 ui library]
  PLAT02 --> I18N01[I18N-01 lingui]
  PLAT03 --> I18N01
  PLAT02 --> PLAT04[PLAT-04 docker]
  PLAT03 --> PLAT04
  UI01 --> UI02[UI-02 shells]
  I18N01 --> UI02
  UI02 --> AUTH01[AUTH-01 setup]
  PLAT03 --> AUTH01
  AUTH01 --> AUTH02[AUTH-02 login]
  AUTH02 --> AUTH03[AUTH-03 reset CLI]
  AUTH02 --> I18N02[I18N-02 switcher]
  UI02 --> I18N02
  AUTH02 --> COL01[COL-01 collections]
  COL01 --> COL02[COL-02 field editor]
  COL02 --> ITM01[ITM-01 schema builder]
  ITM01 --> ITM02[ITM-02 item CRUD]
  ITM02 --> ITM05[ITM-05 views]
  ITM02 --> ITM03[ITM-03 want ranking]
  ITM02 --> ITM04[ITM-04 images]
  ITM02 --> COL03[COL-03 schema evolution]
  COL01 --> PUB01[PUB-01 public index]
  PUB01 --> PUB02[PUB-02 public pages]
  ITM05 --> PUB02
  ITM03 --> PUB02
  ITM04 --> BAK01[BAK-01 export]
  COL02 --> COL04[COL-04 prefix/suffix]
  ITM05 --> COL04
  COL03 --> COL05[COL-05 rating]
  UI02 --> UI03[UI-03 dark mode]
  I18N02 --> UI03
  COL01 --> COL06[COL-06 collection picture]
  ITM04 --> COL06
  BAK01 --> COL06
  UI03 --> UI04[UI-04 switcher icons]
  I18N02 --> UI04
  UI04 --> UI06[UI-06 flag colours]
  UI01 --> UI07[UI-07 font preload]
  UI04 --> UI05[UI-05 hover marks]
  MCP01[MCP-01 MCP server] --> MCP02[MCP-02 collections and images]
  ITM04 --> UI08[UI-08 notebook polish]
  ITM05 --> UI08
  UI08 --> UI09[UI-09 random fastening]
  ITM05 --> COL07[COL-07 default sort]
  ITM05 --> COL09[COL-09 title link]
  COL06 --> COL08[COL-08 default item image]
  ITM05 --> ITM06[ITM-06 group by field]
  UI05 --> UI10[UI-10 page motion]
  UI07 --> UI10
  ITM03 --> WSH01[WSH-01 wishlist data]
  WSH01 --> WSH02[WSH-02 wishlist export]
  BAK01 --> WSH02
  WSH01 --> WSH03[WSH-03 admin wishlist]
  ITM04 --> WSH03
  WSH03 --> WSH04[WSH-04 public wishlist]
  PUB02 --> WSH04
  WSH04 --> WSH05[WSH-05 home card]
  WSH04 --> WSH06[WSH-06 collection reminders]
  WSH01 --> WSH07[WSH-07 wishlist MCP]
  MCP02 --> WSH07
  WSH07 --> WSH08[WSH-08 several wishlists data]
  WSH08 --> WSH09[WSH-09 admin wishlists]
  WSH09 --> WSH10[WSH-10 public wishlists]
  WSH08 --> WSH11[WSH-11 wishlists MCP]
```

## Not in v1

| Ticket | Title | Why later |
|---|---|---|
| [BAK-02](../../backup/tickets/TICKET-BAK-02-restore-from-zip.md) | Restore from export zip | v2 by decision |
| [IMP-01](../../import/tickets/TICKET-IMP-01-csv-import.md) | CSV import with column mapping | v2; needs a design session first |
| [IMP-02](../../import/tickets/TICKET-IMP-02-catalog-lookups.md) | Catalog lookups | v2; needs a design session first |
