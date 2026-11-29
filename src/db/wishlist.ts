import { moveInList } from "../lib/order";
import { db } from "./connection";

// All SQL for the wishlists (TICKET-WSH-01, several since TICKET-WSH-08). Ranks stay dense 1..n per wishlist like
// collection wants (ADR 0004): every write that changes them runs in one transaction. is_public stays SQLite's 0 | 1.

export type Wishlist = {
  id: number;
  name: string;
  slug: string;
  isPublic: 0 | 1;
  // The cover picture (image id, files as for item images), shown on its card and above its items.
  image: string | null;
  // The range that picks the in-budget ideas on its public page; null bounds are open-ended.
  minPrice: number | null;
  maxPrice: number | null;
};

type WishlistSummary = Wishlist & { itemCount: number };

// The export's shape (db/export.ts) depends on this staying the core settings; the cover and price range are edited
// through `WishlistEdit` instead.
export type WishlistSettings = Pick<Wishlist, "name" | "slug" | "isPublic">;

// What the settings form saves besides the cover image (which `updateWishlist` takes separately).
export type WishlistEdit = WishlistSettings & Pick<Wishlist, "minPrice" | "maxPrice">;

export type WishItem = {
  id: number;
  wishlistId: number;
  title: string;
  link: string | null;
  note: string | null;
  price: string | null;
  // The id of the item's image files in uploads/, or null.
  image: string | null;
  rank: number;
};

// What a save writes. Rank is never written by a save: a new item goes to the bottom. `image` undefined keeps it.
export type WishWrite = Pick<WishItem, "title" | "link" | "note" | "price"> & { image?: string | null };

const wishlistColumns =
  "id, name, slug, is_public as isPublic, image, min_price as minPrice, max_price as maxPrice";
const columns = "id, wishlist_id as wishlistId, title, link, note, price, image, rank";

const summaries = (publicOnly: boolean): WishlistSummary[] =>
  db()
    .prepare(
      `select ${wishlistColumns},
         (select count(*) from wishlist_items i where i.wishlist_id = w.id) as itemCount
       from wishlists w where is_public = 1 or not ? order by name collate nocase`,
    )
    .all(publicOnly ? 1 : 0) as WishlistSummary[];

// Every wishlist by name, like collections.
export const listWishlists = (): WishlistSummary[] => summaries(false);

// Public wishlists only, for visitors (TICKET-WSH-10). Private ones aren't read at all, so their names stay off the
// public pages.
export const listPublicWishlists = (): WishlistSummary[] => summaries(true);

// A visitor's wishlist (TICKET-WSH-10): undefined for a private one, as for an unknown slug.
export const getPublicWishlist = (slug: string): Wishlist | undefined =>
  db().prepare(`select ${wishlistColumns} from wishlists where slug = ? and is_public = 1`).get(slug) as Wishlist | undefined;

export const getWishlist = (id: number): Wishlist | undefined =>
  db().prepare(`select ${wishlistColumns} from wishlists where id = ?`).get(id) as Wishlist | undefined;

export const getWishlistBySlug = (slug: string): Wishlist | undefined =>
  db().prepare(`select ${wishlistColumns} from wishlists where slug = ?`).get(slug) as Wishlist | undefined;

export const listWishlistSlugs = (): Set<string> =>
  new Set(db().prepare("select slug from wishlists").pluck().all() as string[]);

// Private, with no collections picked. A taken slug throws (unique constraint): get a free one from `uniqueSlug` first.
export const createWishlist = (name: string, slug: string): number =>
  Number(db().prepare("insert into wishlists (name, slug) values (?, ?)").run(name, slug).lastInsertRowid);

// `image`: a new cover's id, null to remove it, undefined to keep it (same convention as collections).
export const updateWishlist = (id: number, settings: WishlistEdit, image?: string | null): void => {
  db()
    .prepare(
      `update wishlists set name = @name, slug = @slug, is_public = @isPublic,
         min_price = @minPrice, max_price = @maxPrice,
         image = iif(@keepImage, image, @image), updated_at = unixepoch() where id = @id`,
    )
    .run({ name: settings.name, slug: settings.slug, isPublic: settings.isPublic,
      minPrice: settings.minPrice, maxPrice: settings.maxPrice, id, image: image ?? null, keepImage: image === undefined ? 1 : 0 });
};

// Its items go with it through ON DELETE CASCADE. Returns the cover and its items' image ids, whose files the caller
// deletes after this commits.
export const deleteWishlist = (id: number): string[] =>
  db().transaction(() => {
    const images = db()
      .prepare(
        `select image from wishlists where id = @id and image is not null
         union all select image from wishlist_items where wishlist_id = @id and image is not null`,
      )
      .pluck()
      .all({ id }) as string[];
    db().prepare("delete from wishlists where id = ?").run(id);
    return images;
  })();

export const listWishlist = (wishlistId: number): WishItem[] =>
  db().prepare(`select ${columns} from wishlist_items where wishlist_id = ? order by rank`).all(wishlistId) as WishItem[];

export const getWishItem = (id: number): WishItem | undefined =>
  db().prepare(`select ${columns} from wishlist_items where id = ?`).get(id) as WishItem | undefined;

export const createWishItem = (wishlistId: number, item: WishWrite): number =>
  Number(
    db()
      .prepare(
        `insert into wishlist_items (wishlist_id, title, link, note, price, image, rank)
         values (@wishlistId, @title, @link, @note, @price, @image,
           (select coalesce(max(rank), 0) + 1 from wishlist_items where wishlist_id = @wishlistId))`,
      )
      .run({ ...item, wishlistId, image: item.image ?? null }).lastInsertRowid,
  );

// Keeps the rank. False when there is no such item.
export const updateWishItem = (id: number, item: WishWrite): boolean =>
  db()
    .prepare(
      `update wishlist_items set title = @title, link = @link, note = @note, price = @price,
         image = iif(@keepImage, image, @image), updated_at = unixepoch() where id = @id`,
    )
    .run({ ...item, id, keepImage: item.image === undefined ? 1 : 0, image: item.image ?? null }).changes > 0;

// Closes the rank gap inside the item's wishlist. Returns the deleted item's image id so the caller can remove its
// files; null when it had none or there was no such item.
export const deleteWishItem = (id: number): string | null =>
  db().transaction(() => {
    const deleted = db().prepare("delete from wishlist_items where id = ? returning wishlist_id as wishlistId, rank, image").get(id) as
      | Pick<WishItem, "wishlistId" | "rank" | "image">
      | undefined;
    if (deleted) {
      db().prepare("update wishlist_items set rank = rank - 1 where wishlist_id = ? and rank > ?").run(deleted.wishlistId, deleted.rank);
    }
    return deleted?.image ?? null;
  })();

// Moves an item to `toRank` (clamped to 1..n) inside its wishlist and renumbers 1..n in one transaction, like
// `moveWant`. False when the item isn't on that wishlist.
export const moveWishItem = (wishlistId: number, id: number, toRank: number): boolean =>
  db().transaction(() => {
    const ids = db()
      .prepare("select id from wishlist_items where wishlist_id = ? order by rank")
      .pluck()
      .all(wishlistId) as number[];
    if (!ids.includes(id)) return false;
    const setRank = db().prepare("update wishlist_items set rank = ? where id = ?");
    moveInList(ids, ids.indexOf(id), toRank - 1).forEach((itemId, index) => setRank.run(index + 1, itemId));
    return true;
  })();

// A collection picked for a wishlist (TICKET-WSH-12): its in-budget wants show on the wishlist's public page, in rank
// order, while it's public.
export type PickedCollection = { id: number; slug: string; name: string; isPublic: 0 | 1 };

export const listWishlistCollections = (wishlistId: number): PickedCollection[] =>
  db()
    .prepare(
      `select c.id, c.slug, c.name, c.is_public as isPublic from wishlist_collections p
       join collections c on c.id = p.collection_id where p.wishlist_id = ? order by p.rank`,
    )
    .all(wishlistId) as PickedCollection[];

// Picks a collection at the bottom. False for an unknown collection or one already picked.
export const addWishlistCollection = (wishlistId: number, collectionId: number): boolean =>
  db()
    .prepare(
      `insert into wishlist_collections (wishlist_id, collection_id, rank)
       select @wishlistId, id, (select coalesce(max(rank), 0) + 1 from wishlist_collections where wishlist_id = @wishlistId)
       from collections where id = @collectionId
       on conflict do nothing`,
    )
    .run({ wishlistId, collectionId }).changes > 0;

// Unpicks a collection and closes the rank gap. False when it wasn't picked.
export const removeWishlistCollection = (wishlistId: number, collectionId: number): boolean =>
  db().transaction(() => {
    const removed = db()
      .prepare("delete from wishlist_collections where wishlist_id = ? and collection_id = ? returning rank")
      .pluck()
      .get(wishlistId, collectionId) as number | undefined;
    if (removed === undefined) return false;
    db().prepare("update wishlist_collections set rank = rank - 1 where wishlist_id = ? and rank > ?").run(wishlistId, removed);
    return true;
  })();

// Moves a picked collection to `toRank` (clamped to 1..n) and renumbers 1..n, like `moveWishItem`. False when it
// isn't picked for this wishlist.
export const moveWishlistCollection = (wishlistId: number, collectionId: number, toRank: number): boolean =>
  db().transaction(() => {
    const ids = db()
      .prepare("select collection_id from wishlist_collections where wishlist_id = ? order by rank")
      .pluck()
      .all(wishlistId) as number[];
    if (!ids.includes(collectionId)) return false;
    const setRank = db().prepare("update wishlist_collections set rank = ? where wishlist_id = ? and collection_id = ?");
    moveInList(ids, ids.indexOf(collectionId), toRank - 1).forEach((id, index) => setRank.run(index + 1, wishlistId, id));
    return true;
  })();
