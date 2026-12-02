/** Catalogue photos are self-hosted under /public/images/catalog (CSP allows 'self' only). */
const img = (name: string) => `/images/catalog/${name}.webp`;

/**
 * Demo catalogue images.
 *
 * Static assets in /public/images/catalog are mapped to products by stable product id
 * (never by array position). They are kept separate from `Product.imageUrls`, which
 * still holds the real, admin-editable image URLs. Set NEXT_PUBLIC_USE_DEMO_PRODUCT_IMAGES=false
 * to turn the demo images off; every product then uses its saved image URLs again.
 */
export const USE_DEMO_PRODUCT_IMAGES =
  process.env.NEXT_PUBLIC_USE_DEMO_PRODUCT_IMAGES !== "false";

/** productId -> ordered gallery images (first one is the primary/card/cart image). */
export const DEMO_PRODUCT_IMAGES: Record<string, string[]> = {
  // Frost-Free Double Door Refrigerator
  "PROD-001": [img("fridge-kitchen"), img("kitchen-steel")],
  // Retro Single Door Refrigerator
  "PROD-002": [img("fridge-retro")],
  // Convertible Side-by-Side Refrigerator
  "PROD-003": [img("fridge-double-door")],
  // Front Load Washing Machine 8 kg
  "PROD-004": [img("washer-laundry"), img("washer-drum")],
  // Front Load Washing Machine 7 kg
  "PROD-005": [img("washer-front-load")],
  // 55" 4K Ultra HD Smart LED TV
  "PROD-006": [img("tv-4k-smart")],
  // 43" Full HD Smart LED TV
  "PROD-007": [img("tv-living-stand")],
  // 32" HD Ready Smart LED TV
  "PROD-008": [img("tv-wall-unit")],
  // 1.5 Ton 5 Star Inverter Split AC
  "PROD-009": [img("ac-split-indoor"), img("ac-outdoor-unit")],
  // 1 Ton 3 Star Inverter Split AC
  "PROD-010": [img("ac-living-room")],
  // 1200 mm BLDC Ceiling Fan
  "PROD-011": [img("fan-bldc"), img("fan-three-blade")],
  // Decorative Wooden Ceiling Fan
  "PROD-012": [img("fan-wooden"), img("fan-light")],
  // 25 L Convection Microwave Oven
  "PROD-013": [img("microwave-convection"), img("kitchen-built-in")],
  // 30 L Oven Toaster Grill
  "PROD-014": [img("otg-oven")],
  // 3 Burner Glass Top Gas Stove
  "PROD-015": [img("gas-stove-3-burner"), img("gas-stove-flame")],
  // 60 cm Auto-Clean Kitchen Chimney
  "PROD-016": [img("chimney-glass"), img("chimney-black")],
  // RO + UV + UF Water Purifier
  "PROD-017": [img("water-purifier")],
  // 750 W Mixer Grinder
  "PROD-018": [img("mixer-kitchen"), img("mixer-jar")],
  // Cold Press Slow Juicer
  "PROD-019": [img("juicer")],
  // Drip Coffee Maker with Grinder
  "PROD-020": [img("coffee-maker"), img("espresso-machine")],
  // 1600 W Steam Iron
  "PROD-021": [img("iron-steam"), img("iron-board")],
  // Smart Robot Vacuum Cleaner
  "PROD-022": [img("robot-vacuum")],
  // 3-Seater Velvet Sofa
  "PROD-023": [img("sofa-velvet-green"), img("sofa-blue")],
  // 3-Seater Leather Sofa
  "PROD-024": [img("sofa-leather-tan"), img("sofa-grey-living")],
  // Accent Armchair with Ottoman
  "PROD-025": [img("armchair-yellow"), img("armchair-room")],
  // 6-Seater Dining Table Set
  "PROD-026": [img("dining-set")],
  // Upholstered Dining Chair (Set of 2)
  "PROD-027": [img("dining-chair")],
  // Queen Size Upholstered Bed
  "PROD-028": [img("bed-queen-upholstered"), img("bed-queen-room")],
  // King Size Platform Bed
  "PROD-029": [img("bed-king-platform"), img("bed-king-room")],
  // 3-Door Sliding Wardrobe
  "PROD-030": [img("wardrobe-sliding"), img("wardrobe-white")],
  // Solid Wood Bedside Table
  "PROD-031": [img("bedside-table")],
  // Engineered Wood Study Table
  "PROD-032": [img("study-table"), img("study-table-window")],
  // Ergonomic Mesh Office Chair
  "PROD-033": [img("office-chair-mesh")],
};

type ImageSource = { id: string; imageUrls?: string[] };

/**
 * Saved product image URLs only: trimmed, non-empty and de-duplicated for
 * display. This never falls back to demo images and never rewrites stored data.
 */
export function storedProductImages(
  imageUrls: readonly string[] | undefined,
): string[] {
  const seen = new Set<string>();
  for (const raw of imageUrls ?? []) {
    if (typeof raw !== "string") continue;
    const url = raw.trim();
    if (url) seen.add(url);
  }
  return [...seen];
}

/** Static demo images for a product, or [] when none are mapped / demo mode is off. */
export function getDemoImages(productId: string): string[] {
  return USE_DEMO_PRODUCT_IMAGES ? (DEMO_PRODUCT_IMAGES[productId] ?? []) : [];
}

/** Saved product images take precedence; demo images are a display-only fallback. */
export function getProductImagesForDisplay(
  productId: string,
  imageUrls: readonly string[] | undefined,
): string[] {
  const savedImages = storedProductImages(imageUrls);
  return savedImages.length > 0 ? savedImages : getDemoImages(productId);
}

/** The single image to show for a product at gallery position `index` (static first, else saved URL). */
export function resolveProductImage(
  product: ImageSource,
  index = 0,
): string | undefined {
  const demo = getDemoImages(product.id);
  if (demo.length > 0) return demo[index];
  return product.imageUrls?.[index] || undefined;
}

/** Gallery positions that should be rendered for a product. */
export function resolveGalleryIndexes(product: ImageSource, max = 4): number[] {
  const demo = getDemoImages(product.id);
  const count = demo.length > 0 ? demo.length : max;
  return Array.from({ length: Math.min(count, max) }, (_, i) => i);
}
