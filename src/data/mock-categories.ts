import type { Category } from "@/types/commerce";

const img = (name: string) => `/images/catalog/${name}.webp`;

const c = (
  n: number,
  name: string,
  slug: string,
  description: string,
  icon: string,
  imageUrl: string,
  parentId: string | null = null,
): Category => ({
  id: `CAT-${String(n).padStart(3, "0")}`,
  name,
  slug,
  description,
  parentId,
  icon,
  imageUrl,
  status: "Active",
});

export const MOCK_CATEGORIES: Category[] = [
  c(1, "Kitchen Appliances", "kitchen-appliances", "Cook, bake & brew", "cooking-pot", img("kitchen-built-in")),
  c(2, "Large Appliances", "large-appliances", "Refrigerators & washers", "refrigerator", img("washer-laundry")),
  c(3, "TV & Entertainment", "tv-entertainment", "Smart TVs for every room", "tv", img("tv-living-stand")),
  c(4, "Home Comfort & Care", "home-comfort-care", "ACs, fans & home care", "fan", img("ac-split-indoor")),
  c(5, "Living & Dining", "living-dining", "Sofas, seating & dining", "sofa", img("living-room-modern")),
  c(6, "Bedroom & Study", "bedroom-study", "Beds, wardrobes & desks", "bed-double", img("bed-queen-upholstered")),
  c(7, "Refrigerators", "refrigerators", "Single door, double door & side-by-side", "refrigerator", img("fridge-retro"), "CAT-002"),
  c(8, "Washing Machines", "washing-machines", "Front load & top load washers", "washing-machine", img("washer-front-load"), "CAT-002"),
  c(9, "Sofas & Armchairs", "sofas-armchairs", "Fabric, velvet & leather seating", "armchair", img("sofa-velvet-green"), "CAT-005"),
  c(10, "Beds & Wardrobes", "beds-wardrobes", "Queen & king beds, storage wardrobes", "bed-double", img("bed-king-room"), "CAT-006"),
  c(11, "Air Conditioners", "air-conditioners", "Inverter split ACs", "air-vent", img("ac-split-indoor"), "CAT-004"),
  c(12, "Mixers & Small Kitchen", "mixers-small-kitchen", "Mixers, juicers & coffee makers", "blend", img("mixer-kitchen"), "CAT-001"),
];
