-- TICKET-WSH-12: each wishlist picks and orders the collections whose in-budget wants it shows, replacing the
-- per-collection show_on_wishlist and the per-wishlist show_reminders. Ranks are dense 1..n per wishlist (ADR 0004).
create table wishlist_collections (
  wishlist_id integer not null references wishlists on delete cascade,
  collection_id integer not null references collections on delete cascade,
  rank integer not null check (rank >= 1),
  primary key (wishlist_id, collection_id)
);

-- Public pages look as before: a wishlist with reminders on gets every opted-in collection, by name.
insert into wishlist_collections (wishlist_id, collection_id, rank)
select w.id, c.id, row_number() over (partition by w.id order by c.name collate nocase, c.id)
from wishlists w join collections c on c.show_on_wishlist = 1
where w.show_reminders = 1;

alter table collections drop column show_on_wishlist;
alter table wishlists drop column show_reminders;
