import type { Product } from "@/types/commerce";

type Seed = [
  name: string,
  sku: string,
  categoryId: string,
  vendorId: string,
  brand: string,
  cost: number,
  price: number,
  mrp: number,
  stock: number,
  rating: number,
  badge: string,
  description: string,
  specs: Record<string, string>,
  weightKg: number,
  dimensions: string,
];

/**
 * Seed catalogue for MannaiOnline Home Appliances & Furniture.
 * Order matters: mock orders, purchases and reviews refer to products by
 * position / PROD-### id, and demo images are mapped by id in
 * `@/lib/product-images`.
 */
const SEEDS: Seed[] = [
  // ── Refrigerators (CAT-007) ────────────────────────────────────────────────
  ["Frost-Free Double Door Refrigerator 340 L", "REF-DD-340", "CAT-007", "VEN-001", "LG", 26400, 30990, 38990, 14, 4.6, "Best Seller", "Spacious frost-free double door refrigerator with a smart inverter compressor, multi air-flow cooling and a convertible freezer for everyday family storage.", { Capacity: "340 L", "Energy rating": "3 Star", Compressor: "Smart Inverter", Warranty: "1 year + 10 years on compressor" }, 62, "60 x 68 x 172 cm"],
  ["Retro Single Door Refrigerator 190 L", "REF-SD-190", "CAT-007", "VEN-001", "Godrej", 13800, 16490, 19990, 22, 4.4, "New", "Retro-styled direct cool refrigerator in a pastel finish with toughened glass shelves and a large vegetable crisper.", { Capacity: "190 L", "Energy rating": "4 Star", Defrost: "Direct cool", Warranty: "1 year + 10 years on compressor" }, 38, "54 x 62 x 128 cm"],
  ["Convertible Side-by-Side Refrigerator 650 L", "REF-SBS-650", "CAT-007", "VEN-002", "Samsung", 64900, 74990, 92990, 6, 4.7, "", "Premium side-by-side refrigerator with five convertible modes, twin cooling and a stainless steel finish that suits modern kitchens.", { Capacity: "650 L", Cooling: "Twin Cooling Plus", Compressor: "Digital Inverter", Warranty: "1 year + 20 years on compressor" }, 112, "91 x 73 x 178 cm"],
  // ── Washing Machines (CAT-008) ─────────────────────────────────────────────
  ["Front Load Washing Machine 8 kg", "WM-FL-8KG", "CAT-008", "VEN-002", "Bosch", 29800, 34990, 42990, 11, 4.7, "Best Seller", "Fully automatic front load washer with anti-tangle, steam hygiene wash and a quiet brushless inverter motor.", { Capacity: "8 kg", "Spin speed": "1400 RPM", Programmes: "15", Warranty: "2 years + 10 years on motor" }, 70, "60 x 59 x 85 cm"],
  ["Front Load Washing Machine 7 kg", "WM-FL-7KG", "CAT-008", "VEN-002", "IFB", 23900, 27490, 32990, 17, 4.5, "", "Compact front load washer with in-built heater, crescent moon drum and a child lock, ideal for apartments.", { Capacity: "7 kg", "Spin speed": "1200 RPM", Heater: "In-built", Warranty: "4 years comprehensive" }, 64, "60 x 56 x 85 cm"],
  // ── TV & Entertainment (CAT-003) ───────────────────────────────────────────
  ["55\" 4K Ultra HD Smart LED TV", "TV-55-4K", "CAT-003", "VEN-003", "Sony", 51200, 57990, 69900, 9, 4.8, "Best Seller", "Big-screen 4K HDR smart TV with a vivid picture processor, Dolby Audio and all your favourite streaming apps built in.", { "Screen size": "139 cm (55\")", Resolution: "4K Ultra HD (3840 x 2160)", "Smart TV": "Google TV", Warranty: "1 year" }, 17, "124 x 8 x 72 cm"],
  ["43\" Full HD Smart LED TV", "TV-43-FHD", "CAT-003", "VEN-003", "Samsung", 23900, 27990, 34900, 21, 4.5, "", "Slim-bezel Full HD smart TV with HDR, PurColor and screen mirroring - perfect for living rooms and bedrooms.", { "Screen size": "108 cm (43\")", Resolution: "Full HD (1920 x 1080)", "Refresh rate": "50 Hz", Warranty: "1 year" }, 9, "96 x 7 x 56 cm"],
  ["32\" HD Ready Smart LED TV", "TV-32-HD", "CAT-003", "VEN-003", "Xiaomi", 11200, 13499, 17999, 34, 4.3, "Deal", "Value smart TV with HD Ready display, 20 W speakers and wall-mount support for the kitchen, bedroom or kids' room.", { "Screen size": "80 cm (32\")", Resolution: "HD Ready (1366 x 768)", Sound: "20 W", Warranty: "1 year" }, 4, "72 x 8 x 43 cm"],
  // ── Air Conditioners (CAT-011) ─────────────────────────────────────────────
  ["1.5 Ton 5 Star Inverter Split AC", "AC-15T-5S", "CAT-011", "VEN-004", "Daikin", 38600, 44990, 58990, 12, 4.7, "Best Seller", "Energy-efficient inverter split AC with copper condenser, PM 2.5 filter and fast cooling even at 52 C outside.", { Capacity: "1.5 Ton", "Energy rating": "5 Star", Condenser: "Copper", Warranty: "1 year + 10 years on compressor" }, 44, "Indoor 89 x 22 x 30 cm"],
  ["1 Ton 3 Star Inverter Split AC", "AC-1T-3S", "CAT-011", "VEN-004", "Voltas", 27200, 31990, 39990, 15, 4.4, "", "Adjustable inverter split AC for small rooms with 4-in-1 cooling modes, anti-dust filter and stabiliser-free operation.", { Capacity: "1 Ton", "Energy rating": "3 Star", Condenser: "Copper", Warranty: "1 year + 5 years on compressor" }, 36, "Indoor 80 x 20 x 29 cm"],
  // ── Fans & Home Care (CAT-004) ─────────────────────────────────────────────
  ["1200 mm BLDC Energy-Saving Ceiling Fan", "FAN-BLDC-1200", "CAT-004", "VEN-004", "Atomberg", 2900, 3799, 4990, 64, 4.6, "Deal", "Super-efficient 28 W BLDC ceiling fan with remote control, sleep mode and 65% lower power bills.", { Sweep: "1200 mm", Power: "28 W", Control: "IR remote", Warranty: "2 years" }, 5, "120 cm sweep"],
  ["Decorative Wooden Ceiling Fan with Light", "FAN-DECO-WOOD", "CAT-004", "VEN-004", "Havells", 7200, 8990, 11500, 10, 4.5, "New", "Five-blade designer ceiling fan with a real-wood finish and an integrated LED light kit for living and dining rooms.", { Sweep: "1320 mm", Blades: "5", Light: "Integrated LED", Warranty: "2 years" }, 8, "132 cm sweep"],
  // ── Kitchen Appliances (CAT-001) ───────────────────────────────────────────
  ["25 L Convection Microwave Oven", "MWO-CONV-25", "CAT-001", "VEN-005", "IFB", 10400, 12490, 15990, 18, 4.5, "", "Convection microwave that grills, bakes and reheats, with 100+ Indian auto-cook menus and a stainless steel cavity.", { Capacity: "25 L", Type: "Convection", "Auto-cook menus": "101", Warranty: "1 year + 3 years on magnetron" }, 15, "49 x 40 x 29 cm"],
  ["30 L Oven Toaster Grill (OTG)", "OTG-30L", "CAT-001", "VEN-005", "Morphy Richards", 6100, 7490, 9295, 26, 4.4, "", "Motorised rotisserie OTG with convection fan, four heating modes and a 60-minute timer for baking and grilling.", { Capacity: "30 L", Power: "1600 W", Functions: "Bake, grill, toast, rotisserie", Warranty: "2 years" }, 9, "52 x 37 x 33 cm"],
  ["3 Burner Glass Top Gas Stove", "GS-3B-GLASS", "CAT-001", "VEN-005", "Prestige", 5100, 6490, 8995, 30, 4.4, "Deal", "Toughened glass cooktop with three brass burners, ergonomic knobs and a spill-proof design.", { Burners: "3 brass", Top: "Toughened glass", Ignition: "Manual", Warranty: "2 years" }, 7, "72 x 40 x 10 cm"],
  ["60 cm Auto-Clean Kitchen Chimney", "CHM-60-AUTO", "CAT-001", "VEN-005", "Elica", 11800, 13990, 19990, 8, 4.6, "", "Filterless auto-clean chimney with 1200 m3/h suction, touch and gesture control - keeps your kitchen smoke and grease free.", { Width: "60 cm", Suction: "1200 m3/h", Cleaning: "Auto-clean", Warranty: "2 years + 5 years on motor" }, 14, "60 x 48 x 60 cm"],
  ["RO + UV + UF Water Purifier 8 L", "WP-RO-UV-8", "CAT-001", "VEN-005", "Kent", 12700, 14990, 19500, 0, 4.5, "", "Multi-stage RO + UV + UF purifier with TDS controller, mineral retention and an 8 L storage tank.", { Purification: "RO + UV + UF + TDS control", Storage: "8 L", Installation: "Wall / counter", Warranty: "1 year" }, 9, "39 x 26 x 52 cm"],
  // ── Mixers & Small Kitchen (CAT-012) ───────────────────────────────────────
  ["750 W Mixer Grinder with 3 Jars", "MG-750-3J", "CAT-012", "VEN-005", "Preethi", 3400, 4299, 5800, 42, 4.6, "Best Seller", "Powerful 750 W mixer grinder with stainless steel jars for wet grinding, chutneys and smoothies.", { Power: "750 W", Jars: "3 stainless steel", Speed: "3 + pulse", Warranty: "2 years + 5 years on motor" }, 5, "40 x 22 x 32 cm"],
  ["Cold Press Slow Juicer", "JC-COLD-PRESS", "CAT-012", "VEN-005", "Philips", 7400, 8999, 11999, 13, 4.4, "New", "Slow-masticating juicer that keeps nutrients intact, with a wide feeding tube and quick-clean design.", { Power: "200 W", Speed: "60 RPM", "Feeding tube": "80 mm", Warranty: "2 years" }, 5, "24 x 20 x 42 cm"],
  ["Drip Coffee Maker with Grinder", "CM-DRIP-GRIND", "CAT-012", "VEN-005", "Morphy Richards", 4500, 5490, 6995, 19, 4.3, "", "Filter coffee maker with a built-in burr grinder, keep-warm plate and a 10-cup glass carafe.", { Capacity: "10 cups", Grinder: "Burr", "Keep warm": "40 min", Warranty: "1 year" }, 4, "26 x 22 x 38 cm"],
  // ── Home Care (CAT-004) ────────────────────────────────────────────────────
  ["1600 W Steam Iron", "IRN-STEAM-1600", "CAT-004", "VEN-004", "Philips", 1450, 1899, 2495, 56, 4.5, "Deal", "Steam iron with a non-stick soleplate, vertical steam and anti-drip for crisp, wrinkle-free clothes.", { Power: "1600 W", Soleplate: "Non-stick", Steam: "Continuous + vertical", Warranty: "2 years" }, 1.5, "28 x 12 x 15 cm"],
  ["Smart Robot Vacuum Cleaner", "VAC-ROBOT-SMART", "CAT-004", "VEN-004", "Eureka Forbes", 16200, 18990, 26990, 7, 4.5, "New", "App-controlled robot vacuum with LiDAR mapping, wet mopping and auto-recharge for spotless floors every day.", { Navigation: "LiDAR mapping", Battery: "150 min", Modes: "Vacuum + mop", Warranty: "1 year" }, 4, "35 x 35 x 9 cm"],
  // ── Sofas & Armchairs (CAT-009) ────────────────────────────────────────────
  ["3-Seater Velvet Sofa - Emerald Green", "SOF-3S-VELVET", "CAT-009", "VEN-006", "Mannai Living", 27400, 32990, 44990, 8, 4.7, "Best Seller", "Mid-century 3-seater sofa in soft emerald velvet with solid wood legs, high-density foam and bolster cushions.", { Seating: "3 seater", Upholstery: "Velvet", Frame: "Solid wood", Warranty: "3 years on frame" }, 48, "210 x 86 x 82 cm"],
  ["3-Seater Leather Sofa - Tan", "SOF-3S-LEATHER", "CAT-009", "VEN-006", "Mannai Living", 46100, 54990, 69990, 4, 4.6, "", "Classic tan leather sofa with deep channel-tufted seats and a sturdy hardwood frame that ages beautifully.", { Seating: "3 seater", Upholstery: "Top-grain leather", Frame: "Hardwood", Warranty: "5 years on frame" }, 62, "220 x 92 x 80 cm"],
  ["Accent Armchair with Ottoman", "ARM-ACCENT-OTT", "CAT-009", "VEN-006", "Mannai Living", 12300, 14990, 19990, 11, 4.5, "New", "Wingback accent armchair in mustard fabric with a matching ottoman - the perfect reading corner.", { Upholstery: "Linen-blend fabric", Includes: "Chair + ottoman", Frame: "Engineered wood", Warranty: "1 year" }, 22, "76 x 80 x 98 cm"],
  // ── Living & Dining (CAT-005) ──────────────────────────────────────────────
  ["6-Seater Dining Table Set", "DIN-6S-SET", "CAT-005", "VEN-006", "Mannai Living", 38900, 45990, 59990, 5, 4.6, "", "Six-seater dining set with a solid wood table top and upholstered chairs in a deep green fabric.", { Seating: "6 seater", "Table top": "Solid sheesham wood", Chairs: "Upholstered", Warranty: "1 year" }, 95, "180 x 90 x 76 cm"],
  ["Upholstered Dining Chair (Set of 2)", "DIN-CHAIR-2", "CAT-005", "VEN-006", "Mannai Living", 6400, 7990, 10990, 20, 4.4, "", "Curved-back dining chairs in grey fabric with natural wood legs. Sold as a pair.", { Pieces: "2 chairs", Upholstery: "Fabric", Legs: "Rubberwood", Warranty: "1 year" }, 14, "52 x 56 x 88 cm"],
  // ── Beds & Wardrobes (CAT-010) ─────────────────────────────────────────────
  ["Queen Size Upholstered Bed with Storage", "BED-QN-STORE", "CAT-010", "VEN-006", "Mannai Living", 32700, 38990, 49990, 7, 4.7, "Best Seller", "Tufted upholstered queen bed with hydraulic lift-up storage and a padded headboard for a hotel-like feel.", { Size: "Queen (60 x 78 in)", Storage: "Hydraulic", Headboard: "Upholstered", Warranty: "3 years" }, 88, "165 x 210 x 115 cm"],
  ["King Size Platform Bed", "BED-KG-PLAT", "CAT-010", "VEN-006", "Mannai Living", 39400, 46990, 58990, 3, 4.6, "New", "Low-profile king platform bed in a dark walnut finish with a wide headboard and integrated side tables.", { Size: "King (72 x 78 in)", Finish: "Walnut", Storage: "Box storage", Warranty: "3 years" }, 104, "190 x 210 x 95 cm"],
  ["3-Door Sliding Wardrobe with Mirror", "WRD-3D-SLIDE", "CAT-010", "VEN-006", "Mannai Living", 44300, 52990, 64990, 2, 4.5, "", "Spacious sliding wardrobe with a full-length mirror, hanging space, drawers and soft-close runners.", { Doors: "3 sliding", Mirror: "Full length", Material: "Engineered wood", Warranty: "3 years" }, 140, "180 x 60 x 210 cm"],
  ["Solid Wood Bedside Table", "BST-SOLID", "CAT-010", "VEN-006", "Mannai Living", 3500, 4490, 5990, 28, 4.4, "Deal", "Compact bedside table with an open shelf and a drawer, crafted in solid mango wood.", { Material: "Solid mango wood", Storage: "1 drawer + shelf", Finish: "Natural", Warranty: "1 year" }, 9, "45 x 35 x 55 cm"],
  // ── Bedroom & Study (CAT-006) ──────────────────────────────────────────────
  ["Engineered Wood Study Table", "STD-TABLE-ENG", "CAT-006", "VEN-006", "Mannai Living", 7300, 8990, 12490, 16, 4.5, "", "Minimal study and work-from-home desk with a cable cut-out, sturdy metal legs and a scratch-resistant top.", { Top: "Engineered wood", Legs: "Powder-coated metal", "Load capacity": "60 kg", Warranty: "1 year" }, 21, "120 x 60 x 75 cm"],
  ["Ergonomic Mesh Office Chair", "CHR-MESH-ERGO", "CAT-006", "VEN-006", "Mannai Living", 7700, 9490, 13990, 24, 4.6, "Best Seller", "Breathable mesh office chair with adjustable lumbar support, 3D armrests and a synchro-tilt mechanism.", { Back: "Mesh", Adjustments: "Height, tilt, arms, lumbar", Base: "Nylon 5-star", Warranty: "3 years" }, 15, "66 x 66 x 118 cm"],
];

const stamp = (i: number) =>
  `2026-${String((i % 9) + 1).padStart(2, "0")}-${String((i % 27) + 1).padStart(2, "0")}T10:00:00.000Z`;

export const MOCK_PRODUCTS: Product[] = SEEDS.map(
  (
    [
      name,
      sku,
      categoryId,
      vendorId,
      brand,
      costPrice,
      price,
      mrp,
      stock,
      rating,
      badge,
      description,
      specifications,
      weightKg,
      dimensions,
    ],
    i,
  ) => ({
    id: `PROD-${String(i + 1).padStart(3, "0")}`,
    name,
    sku,
    categoryId,
    vendorId,
    brand,
    description,
    specifications,
    costPrice,
    price,
    mrp,
    stock,
    reserved: stock > 10 && i % 4 === 0 ? 2 : 0,
    lowStockThreshold: 5,
    weightGrams: Math.round(weightKg * 1000),
    dimensions,
    imageUrls: [],
    tags: [brand.toLowerCase(), (name.split(" ")[0] ?? name).toLowerCase()],
    rating,
    reviewCount: 12 + ((i * 17) % 140),
    badge,
    status: "Active" as const,
    createdAt: stamp(i),
    updatedAt: stamp(i + 3),
  }),
);
