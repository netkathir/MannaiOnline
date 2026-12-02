import type { Banner, Campaign, PromoCode } from "@/types/commerce";

const img = (name: string) => `/images/catalog/${name}.webp`;

export const MOCK_PROMOS: PromoCode[] = [
  { id: "PRM-001", code: "WELCOME10", name: "10% off for new customers", discountType: "Percentage", discountPercent: 10, minOrderAmount: 500, maxUses: 500, usedCount: 112, startAt: "", endAt: "2027-03-31T23:59", active: true },
  { id: "PRM-002", code: "HOME15", name: "15% off furniture & home makeovers", discountType: "Percentage", discountPercent: 15, minOrderAmount: 2000, maxUses: 200, usedCount: 87, startAt: "2026-10-01T00:00", endAt: "2026-12-31T23:59", active: true },
  { id: "PRM-003", code: "FESTIVE5", name: "5% festive offer on appliances", discountType: "Percentage", discountPercent: 5, minOrderAmount: 1500, maxUses: 100, usedCount: 41, startAt: "", endAt: "", active: true },
  { id: "PRM-004", code: "SUMMER20", name: "Summer cooling sale (expired)", discountType: "Percentage", discountPercent: 20, minOrderAmount: 1000, maxUses: 300, usedCount: 300, startAt: "2026-04-01T00:00", endAt: "2026-06-30T23:59", active: false },
];

/** Homepage hero carousel (Admin > Banners). */
export const MOCK_BANNERS: Banner[] = [
  {
    id: "BNR-001",
    title: "Festive Home Makeover Sale",
    subtitle: "Up to 35% off on sofas, beds, wardrobes and dining sets. Free delivery and assembly on furniture.",
    imageUrl: img("living-room-modern"),
    buttonText: "Shop Furniture",
    buttonLink: "/store/categories/CAT-005",
    sortOrder: 1,
    active: true,
  },
  {
    id: "BNR-002",
    title: "Stay Cool, Save Power",
    subtitle: "5-star inverter ACs and energy-saving BLDC fans from Daikin, Voltas, Havells and Atomberg.",
    imageUrl: img("ac-living-room"),
    buttonText: "Shop Cooling",
    buttonLink: "/store/categories/CAT-004",
    sortOrder: 2,
    active: true,
  },
  {
    id: "BNR-003",
    title: "Smart Kitchen, Happy Home",
    subtitle: "Refrigerators, microwaves, chimneys and mixer grinders from trusted brands with genuine warranty.",
    imageUrl: img("kitchen-modern"),
    buttonText: "Explore Kitchen",
    buttonLink: "/store/categories/CAT-001",
    sortOrder: 3,
    active: true,
  },
];

/** Homepage "Promotional campaigns" cards (Admin > Campaigns). */
export const MOCK_CAMPAIGNS_SEED: Campaign[] = [
  {
    id: "CMP-001",
    title: "15% Off Your Living Room",
    content: "Use code HOME15 on furniture orders above ₹2,000 - sofas, armchairs, dining and more.",
    imageUrl: img("sofa-grey-living"),
    buttonText: "Shop Sofas",
    buttonLink: "/store/categories/CAT-009",
    startAt: "",
    endAt: "2026-12-31T23:59",
    sortOrder: 1,
    active: true,
  },
  {
    id: "CMP-002",
    title: "Big Screen Season",
    content: "Bring the cinema home with 4K and Full HD smart TVs from Sony, Samsung and Xiaomi.",
    imageUrl: img("tv-4k-smart"),
    buttonText: "Shop TVs",
    buttonLink: "/store/categories/CAT-003",
    startAt: "",
    endAt: "",
    sortOrder: 2,
    active: true,
  },
  {
    id: "CMP-003",
    title: "Furnishing an Office or New Home?",
    content: "Get a special bulk price on appliances and furniture for homes, offices, hostels and rental flats.",
    imageUrl: img("showroom"),
    buttonText: "Request a Quote",
    buttonLink: "/store/quote",
    startAt: "",
    endAt: "",
    sortOrder: 3,
    active: true,
  },
];
