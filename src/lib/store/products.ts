export type Category = { name: string; blurb: string; icon: string; gradient: string };

export const CATEGORIES: Category[] = [
  {
    name: "Kits",
    blurb: "Complete starter sets",
    icon: "package",
    gradient: "from-emerald-500 to-green-600",
  },
  {
    name: "Electronics",
    blurb: "Components & parts",
    icon: "zap",
    gradient: "from-navy-2 to-navy",
  },
  { name: "Boards", blurb: "Microcontrollers", icon: "cpu", gradient: "from-sky-600 to-blue-800" },
  {
    name: "Sensors",
    blurb: "Detect & measure",
    icon: "radar",
    gradient: "from-green-400 to-emerald-600",
  },
  {
    name: "Motors",
    blurb: "Motion & actuators",
    icon: "cog",
    gradient: "from-slate-500 to-slate-700",
  },
  { name: "Robots", blurb: "Ready-to-use robots", icon: "bot", gradient: "from-navy-3 to-navy" },
];

export type Product = {
  id: number;
  name: string;
  category: string;
  price: number;
  /** Original price, shown struck through when higher than price. */
  mrp?: number;
  stock: number;
  rating: number;
  badge?: string;
  /** Tailwind gradient used as a placeholder until real images are wired in. */
  gradient: string;
};

export const PRODUCTS: Product[] = [
  {
    id: 1,
    name: "4WD Smart Robot Car Chassis Kit",
    category: "Kits",
    price: 1299,
    mrp: 1699,
    stock: 40,
    rating: 4.6,
    badge: "Best seller",
    gradient: "from-slate-200 to-slate-400",
  },
  {
    id: 2,
    name: "Arduino Uno Starter Kit",
    category: "Kits",
    price: 3499,
    mrp: 4299,
    stock: 25,
    rating: 4.8,
    badge: "Top rated",
    gradient: "from-teal-400 to-emerald-700",
  },
  {
    id: 3,
    name: "Robot Dog",
    category: "Robots",
    price: 8999,
    mrp: 10999,
    stock: 12,
    rating: 4.7,
    badge: "New",
    gradient: "from-sky-300 to-blue-700",
  },
  {
    id: 4,
    name: "New pro",
    category: "Robots",
    price: 10,
    stock: 8,
    rating: 4.1,
    gradient: "from-slate-300 to-blue-500",
  },
  {
    id: 5,
    name: "Arduino Uno R3 Board",
    category: "Boards",
    price: 649,
    mrp: 799,
    stock: 120,
    rating: 4.7,
    gradient: "from-emerald-500 to-teal-800",
  },
  {
    id: 6,
    name: "ESP32 DevKit V1",
    category: "Boards",
    price: 499,
    stock: 90,
    rating: 4.8,
    badge: "Popular",
    gradient: "from-zinc-500 to-zinc-800",
  },
  {
    id: 7,
    name: "Raspberry Pi Pico",
    category: "Boards",
    price: 399,
    stock: 60,
    rating: 4.5,
    gradient: "from-rose-300 to-emerald-500",
  },
  {
    id: 8,
    name: "HC-SR04 Ultrasonic Sensor",
    category: "Sensors",
    price: 129,
    mrp: 179,
    stock: 300,
    rating: 4.4,
    gradient: "from-blue-300 to-blue-600",
  },
  {
    id: 9,
    name: "DHT11 Temperature Sensor",
    category: "Sensors",
    price: 99,
    stock: 5,
    rating: 4.2,
    gradient: "from-sky-200 to-sky-500",
  },
  {
    id: 10,
    name: "IR Obstacle Sensor",
    category: "Sensors",
    price: 79,
    stock: 210,
    rating: 4.3,
    gradient: "from-red-300 to-red-500",
  },
  {
    id: 11,
    name: "SG90 Micro Servo Motor",
    category: "Motors",
    price: 149,
    mrp: 199,
    stock: 150,
    rating: 4.6,
    gradient: "from-amber-300 to-orange-500",
  },
  {
    id: 12,
    name: "N20 Geared DC Motor",
    category: "Motors",
    price: 299,
    stock: 75,
    rating: 4.4,
    gradient: "from-stone-300 to-stone-500",
  },
  {
    id: 13,
    name: "L298N Motor Driver",
    category: "Electronics",
    price: 189,
    stock: 130,
    rating: 4.5,
    gradient: "from-red-400 to-rose-700",
  },
  {
    id: 14,
    name: "Breadboard + Jumper Wire Set",
    category: "Electronics",
    price: 249,
    mrp: 329,
    stock: 200,
    rating: 4.6,
    gradient: "from-neutral-200 to-neutral-400",
  },
  {
    id: 15,
    name: "Line Follower Robot Kit",
    category: "Kits",
    price: 1799,
    stock: 30,
    rating: 4.5,
    gradient: "from-lime-300 to-green-600",
  },
  {
    id: 16,
    name: "Humanoid Robot",
    category: "Robots",
    price: 15999,
    mrp: 18999,
    stock: 4,
    rating: 4.9,
    badge: "Premium",
    gradient: "from-slate-300 to-navy-2",
  },
];

export const PRICE_RANGES = [
  { label: "Under ₹500", min: 0, max: 499 },
  { label: "₹500 - ₹2,000", min: 500, max: 2000 },
  { label: "₹2,000 - ₹5,000", min: 2000, max: 5000 },
  { label: "₹5,000 & above", min: 5000, max: Infinity },
];

export const inr = (n: number) => `₹${n.toLocaleString("en-IN")}`;
