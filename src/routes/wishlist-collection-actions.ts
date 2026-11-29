"use server";
import { z } from "zod";
import { moveWishlistCollection } from "../db/wishlist";
import { requireAdmin } from "../features/auth/guard";
import { requireWishlist } from "../features/wishlist/require-wishlist";

const moveSchema = z.object({ slug: z.string(), collectionId: z.number().int(), to: z.number().int() });

// Drag-and-drop of the picked collections on /admin/w/:slug/settings (TICKET-WSH-12, bound to the slug there). The
// up/down buttons post the same move to the route action instead. Throws when the collection isn't picked, so the
// dragged order falls back.
export const moveWishlistCollectionAction = async (slug: string, collectionId: number, to: number): Promise<void> => {
  requireAdmin();
  const input = moveSchema.parse({ slug, collectionId, to });
  if (!moveWishlistCollection(requireWishlist(input.slug).id, input.collectionId, input.to)) throw new Error("Not picked for this wishlist");
};
