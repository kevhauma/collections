import { Trans, useLingui } from "@lingui/react/macro";
import type { PickedCollection } from "../db/wishlist";
import { Badge } from "../ui/badge";
import { Button } from "../ui/button";
import { Card } from "../ui/card";
import { FormField } from "../ui/form-field";
import { Select } from "../ui/input";
import { SortableList } from "../ui/sortable-list";
import { moveWishlistCollectionAction } from "./wishlist-collection-actions";

// The "Collections on this wishlist" card of a wishlist's settings (TICKET-WSH-12): the picked collections in order,
// each with no-JS move buttons and a remove button, and a select to pick another. Every form posts an `intent` to the
// settings route's action.

type RowProps = { collection: PickedCollection; rank: number; last: number };

const PickedRow = ({ collection, rank, last }: RowProps) => {
  const { t } = useLingui();
  const name = collection.name;
  return (
    <div className="flex flex-wrap items-center gap-2 py-2">
      <strong className="mr-1">{name}</strong>
      {collection.isPublic === 0 && (
        <Badge variant="pencil">{t({ id: "wishlists.collections.private", message: "Private, not shown" })}</Badge>
      )}
      <div className="ml-auto flex flex-wrap items-center gap-1">
        <form method="post" className="flex gap-1">
          <input type="hidden" name="intent" value="moveCollection" />
          <input type="hidden" name="collectionId" value={collection.id} />
          <Button
            variant="ghost"
            size="sm"
            type="submit"
            name="to"
            value={rank - 1}
            disabled={rank === 1}
            aria-label={t({ id: "wishlists.collections.moveUp", message: `Move ${name} up` })}
          >
            ↑
          </Button>
          <Button
            variant="ghost"
            size="sm"
            type="submit"
            name="to"
            value={rank + 1}
            disabled={rank === last}
            aria-label={t({ id: "wishlists.collections.moveDown", message: `Move ${name} down` })}
          >
            ↓
          </Button>
        </form>
        <form method="post">
          <input type="hidden" name="intent" value="removeCollection" />
          <input type="hidden" name="collectionId" value={collection.id} />
          <Button
            variant="danger"
            mark="cross"
            size="sm"
            type="submit"
            aria-label={t({ id: "wishlists.collections.removeLabel", message: `Remove ${name} from this wishlist` })}
          >
            <Trans id="wishlists.collections.remove">Remove</Trans>
          </Button>
        </form>
      </div>
    </div>
  );
};

type Props = { slug: string; picked: PickedCollection[]; others: Array<Pick<PickedCollection, "id" | "name">> };

export const WishlistCollections = ({ slug, picked, others }: Props) => {
  const { t } = useLingui();
  return (
    <Card heading={t({ id: "wishlists.collections.heading", message: "Collections on this wishlist" })}>
      <div id="collections" className="grid scroll-mt-6 gap-4">
        <p className="text-ink-soft">
          <Trans id="wishlists.collections.hint">
            Their wants within the budget range show on the public wishlist, in this order, while the collection is public.
          </Trans>
        </p>
        {picked.length === 0 ? (
          <p>
            <Trans id="wishlists.collections.empty">No collections yet: their wants won't show here.</Trans>
          </p>
        ) : (
          <SortableList
            className="grid gap-2"
            items={picked.map((collection, index) => ({
              id: collection.id,
              anchor: `collection-${collection.id}`,
              content: <PickedRow collection={collection} rank={index + 1} last={picked.length} />,
            }))}
            onMove={moveWishlistCollectionAction.bind(null, slug)}
            handleLabel={t({ id: "fields.dragHandle", message: "Drag to reorder" })}
            failedMessage={t({ id: "order.moveFailed", message: "Couldn't save the new order. Try again." })}
          />
        )}
        {others.length > 0 && (
          <form method="post" className="flex flex-wrap items-end gap-2">
            <input type="hidden" name="intent" value="addCollection" />
            <FormField id="wishlist-add-collection" label={t({ id: "wishlists.collections.pick", message: "Collection" })}>
              {(control) => (
                <Select {...control} name="collectionId">
                  {others.map((collection) => (
                    <option key={collection.id} value={collection.id}>
                      {collection.name}
                    </option>
                  ))}
                </Select>
              )}
            </FormField>
            <Button type="submit">
              <Trans id="wishlists.collections.add">Add</Trans>
            </Button>
          </form>
        )}
      </div>
    </Card>
  );
};
