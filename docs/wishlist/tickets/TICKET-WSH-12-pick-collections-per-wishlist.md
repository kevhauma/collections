# TICKET-WSH-12: Pick and order the collections shown on each wishlist

- **Area:** Wishlist
- **Released in:** _unreleased_
- **Type:** Feature
- **Traceability:** changes [technical-design.md § Collection](../../technical-design.md#collection),
  [§ Wishlist](../../technical-design.md#wishlist) and § Export; revises
  [TICKET-WSH-06](./TICKET-WSH-06-collection-reminders.md), [TICKET-WSH-10](./TICKET-WSH-10-public-several-wishlists.md)
  and [TICKET-WSH-11](./TICKET-WSH-11-mcp-several-wishlists.md)

## User story

As the owner, I want to choose on each wishlist which collections' wants it shows, and in what order, so a birthday
list can point to the Lego wants first and a house list to nothing at all.

## Description

Today the choice is split: each collection has a "Show on wishlist" flag, and each wishlist has a "Show my
collections' want lists" switch, so every wishlist that shows collections shows the same ones, by name. This moves
the whole choice onto the wishlist as an ordered list of collections, and removes both flags.

## Current situation (as-is)

- `collections.show_on_wishlist` ([migrations/011-show-on-wishlist.sql](../../../migrations/011-show-on-wishlist.sql))
  is set by the "Show on wishlist" checkbox in
  [src/routes/admin-collection-settings.tsx](../../../src/routes/admin-collection-settings.tsx), parsed in
  [src/features/collections/validation.ts](../../../src/features/collections/validation.ts), and exported as
  `showOnWishlist` ([src/features/backup/export.ts](../../../src/features/backup/export.ts)).
- `wishlists.show_reminders` ([migrations/012-several-wishlists.sql](../../../migrations/012-several-wishlists.sql))
  is set by the "Show my collections' want lists on this wishlist" checkbox in
  [src/routes/admin-wishlist-settings.tsx](../../../src/routes/admin-wishlist-settings.tsx), exported as
  `showReminders` ([src/db/export.ts](../../../src/db/export.ts)) and returned by the MCP `list_wishlists` /
  `list_wishlist` tools ([src/features/mcp/tools.ts](../../../src/features/mcp/tools.ts)).
- The public page ([src/routes/public-wishlist.tsx](../../../src/routes/public-wishlist.tsx)) calls
  `wishlistSuggestions()` ([src/features/wishlist/suggestions.ts](../../../src/features/wishlist/suggestions.ts))
  when `showReminders` is on. That reads `listWishlistReminders()`
  ([src/db/collections.ts](../../../src/db/collections.ts)): every public collection with the flag on and at least
  one want, by name, the same for every wishlist.

## Desired result (to-be)

- A new numbered migration (014) adds
  `wishlist_collections(wishlist_id, collection_id, rank)`: primary key `(wishlist_id, collection_id)`,
  `on delete cascade` on both foreign keys, `rank >= 1`, dense 1..n per wishlist (ADR 0004).
- The migration seeds it so public pages look as before: every wishlist with `show_reminders = 1` gets every
  collection with `show_on_wishlist = 1` (any visibility), ranked by name. Other wishlists get none. It then drops
  `collections.show_on_wishlist` and `wishlists.show_reminders`.
- The repository (`src/db/wishlist.ts`) lists a wishlist's picked collections in rank order and adds one at the
  bottom, removes one (closing the gap) and moves one (`moveInList`, one transaction), never touching another
  wishlist's ranks.
- Deleting a collection closes the gap it leaves in every wishlist, in the same transaction as the delete.
- The public page shows the groups in the picked order. A picked collection is skipped while it's private or has no
  wants in the budget range, like today. An empty list shows no groups.
- New collections and new wishlists start with nothing picked.
- Export: each wishlist carries `collections: ["<slug>", ...]` in rank order in place of `showReminders`.
  Collections lose `showOnWishlist`.
- MCP: `list_wishlists` and `list_wishlist` return the same ordered `collections` slugs in place of `showReminders`.
  There's no tool to set them. The `create_wishlist` description says "without collections" instead of "without
  collection reminders".
- `listWishlistReminders`, the `showOnWishlist` / `showReminders` fields, their validation, and their i18n keys
  (`collections.settings.showOnWishlist*`, `wishlists.settings.reminders`) are removed.

## UI requirements

- Collection settings: the "Show on wishlist" checkbox and its hint are gone.
- Wishlist settings: the reminders checkbox is gone. A new card, "Collections on this wishlist", sits above the
  budget range, built like the fields page: a `SortableList` ([src/ui/sortable-list.tsx](../../../src/ui/sortable-list.tsx))
  of the picked collections, each with a drag handle and a remove button, plus a select of the collections not
  yet picked with an "Add" button. Each action is its own form intent, saved immediately.
- A private picked collection shows a "private, not shown" note in that list.
- With no collections picked, the card shows a short empty line ("No collections yet: their wants won't show here").
  The select disappears once every collection is picked.
- The budget hint reads "Wants from the collections above that cost within this range show on the public wishlist.
  Leave a box empty for no limit."
- Explicit i18n ids (EN + NL) for everything new. 360 px and desktop.

## Acceptance criteria

- [ ] Migration 014 creates `wishlist_collections`, seeds it from the old flags (reminders-on wishlists get the
      opted-in collections by name, the others get none), and drops both old columns. A shipped migration is not
      edited.
- [ ] On a wishlist's settings, adding Vinyl then Lego, then dragging Lego above Vinyl, shows Lego's group before
      Vinyl's on the public page.
- [ ] Removing a collection from the list removes its group from the public page and offers it in the select
      again.
- [ ] Two wishlists keep independent lists: picking or reordering on one doesn't change the other.
- [ ] A picked private collection stays in the list with the "private, not shown" note and is not on the public
      page. Making it public shows it in its picked place.
- [ ] Deleting a picked collection removes it from every wishlist and leaves ranks 1..n.
- [ ] Collection settings no longer show "Show on wishlist". Wishlist settings no longer show the reminders
      checkbox.
- [ ] The export carries each wishlist's `collections` slugs in order and no `showReminders` / `showOnWishlist`.
- [ ] MCP `list_wishlists` / `list_wishlist` return `collections` in order. `create_wishlist`'s description is
      updated.
- [ ] Persistence goes through `src/db/wishlist.ts` / `src/db/collections.ts`. The settings actions keep
      `requireAdmin()` and validate the collection id (an unknown id or one already picked is refused).
- [ ] Unit tests cover: the 014 migration seed (reminders on / off, opted in / out, private, name order) and the
      dropped columns; add / remove / move with dense ranks and independence between wishlists; the gap closed on
      collection delete; the suggestions order and skipping private or empty-in-budget collections; the export and
      MCP shapes.
- [ ] `docs/technical-design.md` § Collection, § Wishlist, § Data model and § Export describe the new table and drop
      the old flags.
- [ ] UI follows the design direction in `DESIGN.md`; live browser check at 360 px and desktop.
- [ ] Verified with the fallow skill and the coding-conventions skill.

## Notes

- Independent of other open tickets. It builds on TICKET-WSH-06 and TICKET-WSH-08..11, which have all shipped.
- There's no backup import, so the export change needs no reader.
- shortcut: no MCP tool sets the picked collections. Add `set_wishlist_collections` if an agent ever needs it.
- The settings card follows the field-reorder pattern ([src/routes/admin-collection-fields.tsx](../../../src/routes/admin-collection-fields.tsx)):
  one intent per action, no client state for an unsaved order.
