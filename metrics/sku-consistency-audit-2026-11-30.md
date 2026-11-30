# SKU / Item No. consistency audit — 2026-11-30

Scope: all 72 records in `data/products.json` before the merge below (71 after).
Checks run: duplicate SKU across records · spec-table `Item No.` vs `variants[].sku` ·
image filename number vs SKU · missing `Item No.` row · spec MOQ vs record MOQ ·
duplicate factory number · duplicate title.

## Resolved in this pass

**S204546 — plush unicorn bag, listed twice.**

| Record | SKU | Price / MOQ | Spec table | Photos |
|---|---|---|---|---|
| `wholesale-kids-diy-makeup-set-cute-animal-themed-…` (removed) | S200628 | 7.57 / 60 | S200628, 36 pcs/carton, 81.5×24×70 | `HN204546-*` — plush bag |
| `unicorn-plush-bag-kids-makeup-set` (kept) | S204546 | 6.31 / 60 | S204546, 12 pcs/carton, 64×60×59 | `204546-*` — same plush bag |

The removed record carried the plush-bag photos but the S200628 carton data, i.e. a
hybrid of two products. Old URL now 301s to the surviving page.

## Open — needs the correct Item No. from the owner

### 1. S200628 claimed by two live records (after the merge)

| SKU | Handle | Title | Price / MOQ |
|---|---|---|---|
| S200628 | `diy-kids-makeup-craft-box-with-electric-nail-grinder` | DIY Kids Makeup Craft Box with Electric Nail Grinder | 10.98 / 72 |
| B2B-FDX18 | `washable-kids-makeup-toy-kit-with-cute-bag` | Washable Kids Makeup Kit with Rainbow Carry Bag | 10.98 / 72 |

Both print `Item No. S200628` and the identical carton block (21.3×8.6×15.8 box,
36 pcs/carton, 81.5×24×70, 24.5/22.5 kg) at the same price and MOQ, but the photos
show two different products (glitter rainbow case with beads vs lilac case with
sunglasses and hairbrush). `B2B-FDX18` is a Shopify-era SKU format.

### 2. Legacy `B2B-` prefix on one SKU

`B2B-S194029` (`girls-premium-complete-makeup-jewelry-toy-set`) prints `Item No. S194029`
in its spec table but carries the SKU `B2B-S194029`. Price 6.88 / MOQ 72.

### 3. Image filename number differs from the SKU (8 records)

Cosmetic by itself — the page shows whatever image it has — but each one is a hint
that either the SKU or the photos were filed under the wrong number.

| SKU | Image files | Product |
|---|---|---|
| S190395 | HN190398 | Non-Toxic Kids Makeup Box with Drawer |
| S200687 | HN200688 | Transforming Mechanical Water Gun |
| S200883 | HN200884 | Rose Flower Bubble Machine |
| S206845 | 216845 | Bulk Water Elf Trial Pack |
| S206851 | 216851 | Water Elf Magic Gel Kit |
| S211993 | 209929 | Christmas Bubble Stick 6-Hole |
| S216414 | 216415 / 216416 | Dinosaur Egg Bubble Machine |
| S216424 | 216423 | USB Sunflower Bubble Machine |

### Clean

No duplicate factory numbers, no duplicate titles, no variant/record price drift,
no spec-MOQ vs record-MOQ drift, no record missing an `Item No.` row other than the
two above.
