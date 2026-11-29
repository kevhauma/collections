import { getCollectionBySlug } from "../../db/collections";
import { listFields, type Field } from "../../db/fields";
import { listItems, type Item } from "../../db/items";
import { listWishlistCollections, type Wishlist } from "../../db/wishlist";

// The in-budget want items of each collection picked for a public wishlist (TICKET-WSH-06, picked per wishlist since
// TICKET-WSH-12): per public collection, in the picked order, its want items whose price sits in the wishlist's range, with the collection's public fields so the page can show a small
// grid (picture and title) that enlarges to the item's other fields. Items are read with publicOnly, so private
// fields never reach a visitor.

export type CollectionSuggestions = {
  slug: string;
  name: string;
  titleFieldId: number;
  // The url field the title links to (TICKET-COL-09), when public.
  titleLinkFieldId: number | null;
  // The detected price field, featured on the card and in the picture header; null when the collection has none.
  priceFieldId: number | null;
  // The collection's default item image (TICKET-COL-08), for wants without a picture.
  itemImage: string | null;
  // Public fields in position order, for the card and the enlarged-picture panel.
  fields: Field[];
  // Every in-budget want, oldest first.
  items: Item[];
};

// A collection's price field: its first number field carrying a currency prefix or suffix (TICKET-COL-04).
// shortcut: with several affixed number fields the first wins; add an explicit price-field setting if that bites.
const priceFieldOf = (fields: Field[]): Field | undefined =>
  fields.find((field) => field.type === "number" && (field.prefix !== null || field.suffix !== null));

// The numeric part of a stored price (e.g. "€12.50" → 12.5), or null when it holds no number.
export const priceAmount = (raw: unknown): number | null => {
  if (raw === null || raw === undefined) return null;
  const digits = String(raw).replace(/[^0-9.]/g, "");
  const amount = Number(digits);
  return digits === "" || Number.isNaN(amount) ? null : amount;
};

const inRange = (amount: number, min: number | null, max: number | null): boolean =>
  (min === null || amount >= min) && (max === null || amount <= max);

// A collection without a price field only matches an open-ended range, since its items carry no comparable price.
// shortcut: scans every want item of those collections in memory; fine for a personal hoard, add SQL paging past a few thousand.
export const wishlistSuggestions = ({ id, minPrice: min, maxPrice: max }: Pick<Wishlist, "id" | "minPrice" | "maxPrice">): CollectionSuggestions[] => {
  const groups: CollectionSuggestions[] = [];
  for (const picked of listWishlistCollections(id).filter((collection) => collection.isPublic === 1)) {
    const collection = getCollectionBySlug(picked.slug);
    if (!collection) continue;
    const fields = listFields(collection.id);
    const priceField = priceFieldOf(fields);
    const wants = listItems({ collectionId: collection.id, status: "want", publicOnly: true });
    const items = wants.filter((item) => {
      if (!priceField) return min === null && max === null;
      const amount = priceAmount(item.values[String(priceField.id)]);
      return amount !== null && inRange(amount, min, max);
    });
    if (items.length === 0) continue;
    const publicFields = fields.filter((field) => field.isPublic === 1);
    const titleLinkPublic = publicFields.some((field) => field.id === collection.titleLinkFieldId);
    groups.push({
      slug: collection.slug,
      name: collection.name,
      titleFieldId: collection.titleFieldId,
      titleLinkFieldId: titleLinkPublic ? collection.titleLinkFieldId : null,
      priceFieldId: priceField?.id ?? null,
      itemImage: collection.itemImage,
      fields: publicFields,
      items,
    });
  }
  return groups;
};
