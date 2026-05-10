import {
  Bell,
  Blend,
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  MapPin,
  Navigation,
  Settings,
  ShoppingCart,
  Star,
  Trash2,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";

// ─── Types ────────────────────────────────────────────────────────────────────
interface Ingredient {
  name: string;
  qty: string;
}
interface Drink {
  id: number;
  name: string;
  kcal: number;
  price: number;
  category: "Protein" | "Veggies" | "Exotic Fruits" | "Milk Shakes";
  image: string;
  description: string;
  protein: number;
  carbs: number;
  fats: number;
  ingredients: Ingredient[];
  tag?: string;
}
interface CartItem {
  drinkId: number | string;
  scoopSelection: 0 | 1 | 2;
  qty: number;
}

interface CustomDrink {
  id: string; // 'custom_' + Date.now()
  name: string;
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
  price: number;
  tag: string;
  image: string;
  category: string;
  goal: string;
  proteinFlavor: string;
  proteinQty: number;
  fruit: string;
  liquid: string;
  // for compatibility with Drink lookups
  fats: number;
  description: string;
  ingredients: { name: string; qty: string }[];
}

type Screen =
  | "home"
  | "menu"
  | "checkout"
  | "success"
  | "map"
  | "settings"
  | "forgotpassword"
  | "register"
  | "aboutus"
  | "reportbug"
  | "reviewrating"
  | "scheduledorders"
  | "custombuilder"
  | "orderhistory"
  | "orderconfirmed";

// Scheduled order type
interface ScheduledOrder {
  id: string;
  memberEmail: string;
  memberName: string;
  cart: CartItem[];
  scheduledTime: string; // ISO datetime string
  status:
    | "scheduled"
    | "scheduled_paid"
    | "confirmed"
    | "cancelled"
    | "completed";
  orderNumber?: string;
  completionTime?: string; // ISO datetime string
}

interface RegisteredUser {
  fullName: string;
  email: string;
  password: string;
}
interface CurrentUser {
  fullName: string;
  email: string;
}

// ─── Drink Photo-Realistic Images (Pollinations.ai) ──────────────────────────

// Shared photography style prefix — plain text, encoded at call site
const PREMIUM_BASE =
  "premium hyper-realistic product photography, beverage in transparent modern glass, ultra-realistic, high-end food photography, soft natural lighting, subtle shadows, slight condensation on glass, minimal soft cream pastel gradient background, drink centered, key ingredients placed decoratively around the glass, slight 45 degree angle, shallow depth of field, soft blur background, no text no logos no people, ";

// Drink-specific descriptions — plain text, one per drink ID
const DRINK_PROMPTS: Record<number, string> = {
  // ── Protein (ids 1-10) ─────────────────────────────────────────────────────
  1: "light beige thick smoothie in transparent modern glass, sliced banana and whole almonds arranged beside glass, protein powder scoop on side, soft cream background",
  2: "white creamy thick smoothie in transparent modern glass, fresh coconut half beside glass, protein scoop nearby, soft white background",
  3: "deep purple thick smoothie in transparent modern glass, mixed fresh strawberries raspberries and blackberries scattered beside glass, protein scoop, soft cream background",
  4: "thick pale yellow smoothie in transparent modern glass, ripe banana slices fanned beside glass, protein powder scoop, soft cream background",
  5: "creamy brown thick smoothie in transparent modern glass, spoonful of peanut butter beside glass dripping slightly, roasted peanuts scattered, protein scoop, soft cream background",
  6: "smooth off-white creamy smoothie in transparent modern glass, whole and halved cashews artfully placed beside glass, protein scoop, soft warm background",
  7: "light cream colored smoothie in transparent modern glass, vanilla pod split open beside glass, whole almonds scattered, protein and vanilla powder scoops, soft cream background",
  8: "thick white creamy yogurt smoothie in transparent modern glass, banana slices fanned on side of glass, dollop of yogurt on top, protein scoop, soft light background",
  9: "rich dark chocolate shake in transparent modern glass with slight froth, scoop of chocolate ice cream beside glass, chocolate shavings scattered, protein scoop, soft cream background",
  10: "light pink-red smoothie in transparent modern glass, dried goji berries scattered artfully beside glass, small handful of goji berries on rim, protein scoop, soft cream background",
  // ── Exotic Fruits (ids 11-20) ──────────────────────────────────────────────
  11: "light pink iced drink in transparent modern glass, fresh mixed berries floating inside, coconut flakes on top, condensation on glass, soft cream background",
  12: "deep ruby red juice in transparent modern glass, pomegranate seeds and fresh berries beside glass, condensation on glass, soft light background",
  13: "soft peach-orange iced drink in transparent modern glass, fresh peach slices on rim and beside glass, condensation, soft pastel background",
  14: "pale light green juice in transparent modern glass, fresh green apple slices fanned beside glass, ice visible in drink, condensation, soft cream background",
  15: "creamy yellow smoothie in transparent modern glass, ripe banana and whole almonds arranged beside glass, soft warm cream background",
  16: "soft peachy-cream yogurt smoothie in transparent modern glass, peach slices layered on top and beside glass, dollop of yogurt, soft warm background",
  17: "purple-pink yogurt smoothie in transparent modern glass, fresh strawberries raspberries and blackberries arranged beside glass, swirl of yogurt on top, soft cream background",
  18: "pale green-white iced drink in transparent modern glass, green apple slices and coconut shavings beside glass, condensation, soft light background",
  19: "clear pink berry infused water in transparent modern glass, fresh berries floating inside glass, ice cubes visible, condensation, soft white background",
  20: "light red-orange drink in transparent modern glass, dried goji berries scattered artfully beside glass and floating inside, soft warm background",
  // ── Veggies / Matcha (ids 21-25) ───────────────────────────────────────────
  21: "vibrant green matcha latte in transparent modern glass, matcha powder dusted on frothy top, whole almonds beside glass, small honey jar, soft cream background",
  22: "layered green and white coconut matcha drink in transparent modern glass, matcha layer over coconut milk, coconut half beside glass, ice cubes, soft light background",
  23: "pale green yogurt smoothie in transparent modern glass, matcha powder swirl on top, banana slices beside glass, soft cream background",
  24: "purple-green swirled drink in transparent modern glass, matcha and berry layers visible, fresh berries and matcha powder beside glass, soft light background",
  25: "green-yellow smoothie in transparent modern glass, matcha powder dusted on top, banana slices and matcha whisk beside glass, soft cream background",
  // ── Milk Shakes ────────────────────────────────────────────────────────────
  101: "thick dark tan peanut butter bulk milkshake, peanut butter swirl and roasted peanuts around glass, indulgent rich",
  102: "thick creamy complete meal replacement shake, mixed wholesome ingredients around glass, nutritious",
};

function getDrinkImageUrl(id: number): string {
  const drinkPrompt =
    DRINK_PROMPTS[id] ??
    "colorful healthy smoothie in glass, fresh ingredients around glass";
  return `https://image.pollinations.ai/prompt/${encodeURIComponent(`${PREMIUM_BASE}${drinkPrompt}`)}?width=600&height=600&nologo=true&model=flux`;
}

const CUSTOM_DRINK_PROMPT =
  "colorful premium custom protein smoothie, personalized blend with fresh ingredients around glass, vibrant colors thick creamy";
const CUSTOM_DRINK_IMAGE_URL = `https://image.pollinations.ai/prompt/${encodeURIComponent(`${PREMIUM_BASE}${CUSTOM_DRINK_PROMPT}`)}?width=600&height=600&nologo=true&model=flux`;

// ─── DrinkImage Component ─────────────────────────────────────────────────────
function DrinkImage({
  id,
  className,
  alt,
  isCustom,
}: {
  id: number | string;
  className?: string;
  alt?: string;
  isCustom?: boolean;
}) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const src = isCustom
    ? CUSTOM_DRINK_IMAGE_URL
    : (() => {
        if (typeof id === "number") {
          const drink = drinks.find((d) => d.id === id);
          if (drink?.image) return drink.image;
        }
        return getDrinkImageUrl(typeof id === "string" ? -1 : id);
      })();

  // Determine fallback gradient color family based on id
  const fallbackClass = (() => {
    if (isCustom) return "from-green-100 to-green-200";
    const numId = typeof id === "number" ? id : -1;
    if (numId === 1 || numId === 4) return "from-green-100 to-emerald-200";
    if (numId === 2) return "from-orange-100 to-amber-100";
    if (numId === 3) return "from-amber-100 to-yellow-200";
    if (numId === 5) return "from-purple-100 to-pink-200";
    if ([3, 10, 11, 12, 17, 19, 24].includes(numId))
      return "from-purple-100 to-pink-200";
    if ([21, 22, 23, 24, 25].includes(numId))
      return "from-green-100 to-emerald-200";
    if ([9, 101].includes(numId)) return "from-amber-100 to-yellow-200";
    if ([13, 16].includes(numId)) return "from-orange-100 to-amber-100";
    return "from-yellow-50 to-amber-100";
  })();

  return (
    <div className={`relative overflow-hidden ${className ?? ""}`}>
      {loading && !error && (
        <div
          className={`absolute inset-0 bg-gradient-to-br ${fallbackClass} animate-pulse`}
        />
      )}
      {error ? (
        <div
          className={`absolute inset-0 bg-gradient-to-br ${fallbackClass} flex items-center justify-center text-3xl`}
        >
          🥤
        </div>
      ) : (
        <img
          src={src}
          alt={alt ?? "Drink"}
          className="w-full h-full object-cover"
          crossOrigin="anonymous"
          onLoad={() => setLoading(false)}
          onError={() => {
            setLoading(false);
            setError(true);
          }}
        />
      )}
    </div>
  );
}

// ─── Drink Data ───────────────────────────────────────────────────────────────
const drinks: Drink[] = [
  {
    id: 1,
    name: "Green Apple Blue Spirulina Protein Shake",
    kcal: 320,
    price: 11.0,
    category: "Exotic Fruits",
    image: "/assets/generated/drink-green-apple-spirulina.dim_400x400.jpg",
    description: "Detoxifying green boost with spirulina & apple",
    protein: 24,
    carbs: 32,
    fats: 9,
    tag: "Detox",
    ingredients: [
      { name: "Almond Milk", qty: "100ml" },
      { name: "Honey", qty: "15ml" },
      { name: "Protein Powder", qty: "25g" },
      { name: "Spirulina", qty: "0.01g" },
      { name: "Vanilla Flavor", qty: "5g" },
      { name: "Nut Butter", qty: "20g" },
      { name: "Green Apple", qty: "100g" },
      { name: "Ice", qty: "125g" },
    ],
  },
  {
    id: 2,
    name: "Peach Protein Smoothie",
    kcal: 270,
    price: 10.0,
    category: "Exotic Fruits",
    image: "/assets/generated/drink-peach-protein.dim_400x400.jpg",
    description: "Soft peach & yogurt blend for skin glow and hydration",
    protein: 26,
    carbs: 28,
    fats: 4,
    tag: "Skin",
    ingredients: [
      { name: "Yogurt", qty: "150ml" },
      { name: "Protein Powder", qty: "25g" },
      { name: "Vanilla Flavor", qty: "10g" },
      { name: "Peach", qty: "140g" },
      { name: "Ice", qty: "75g" },
    ],
  },
  {
    id: 3,
    name: "Classic Chocolate Protein Shake",
    kcal: 520,
    price: 12.0,
    category: "Protein",
    image: "/assets/generated/drink-chocolate-protein.dim_400x400.jpg",
    description: "Rich chocolate shake for muscle building and recovery",
    protein: 27,
    carbs: 22,
    fats: 38,
    tag: "Protein",
    ingredients: [
      { name: "Coconut Milk", qty: "340ml" },
      { name: "Protein Powder", qty: "25g" },
      { name: "Nut Butter", qty: "30g" },
      { name: "Ice", qty: "100g" },
    ],
  },
  {
    id: 4,
    name: "Matcha Protein Shake",
    kcal: 480,
    price: 11.5,
    category: "Veggies",
    image: "/assets/generated/drink-matcha-protein.dim_400x400.jpg",
    description: "Matcha energy blend for sustained focus and power",
    protein: 26,
    carbs: 18,
    fats: 35,
    tag: "Energy",
    ingredients: [
      { name: "Coconut Milk", qty: "250ml" },
      { name: "Honey", qty: "5ml" },
      { name: "Protein Powder", qty: "25g" },
      { name: "Matcha", qty: "2g" },
      { name: "Nut Butter", qty: "50g" },
      { name: "Coconut Cream", qty: "20g" },
      { name: "Ice", qty: "100g" },
    ],
  },
  {
    id: 5,
    name: "Goji Berry Protein Shake",
    kcal: 340,
    price: 11.0,
    category: "Exotic Fruits",
    image: "/assets/generated/drink-goji-berry-protein.dim_400x400.jpg",
    description: "Immunity-boosting berry blend rich in antioxidants",
    protein: 25,
    carbs: 24,
    fats: 18,
    tag: "Immunity",
    ingredients: [
      { name: "Coconut Milk", qty: "150ml" },
      { name: "Protein Powder", qty: "25g" },
      { name: "Nut Butter", qty: "20g" },
      { name: "Mixed Berries", qty: "20g" },
      { name: "Goji Berries", qty: "30g" },
      { name: "Ice", qty: "100g" },
    ],
  },
  // ─── New Drinks (IDs 6–15) ────────────────────────────────────────────────
  {
    id: 6,
    name: "Chocolate Almond Power Shake",
    kcal: 480,
    price: 12.0,
    category: "Protein",
    image: "/assets/generated/drink-chocolate-almond-power.dim_400x400.jpg",
    description: "High protein muscle recovery",
    protein: 32,
    carbs: 38,
    fats: 18,
    tag: "Protein",
    ingredients: [
      { name: "Almond Milk", qty: "240ml" },
      { name: "Protein Powder", qty: "25g" },
      { name: "Nut Butter", qty: "30g" },
      { name: "Ice", qty: "100g" },
    ],
  },
  {
    id: 7,
    name: "Banana Cream Milkshake",
    kcal: 420,
    price: 11.0,
    category: "Milk Shakes",
    image: "/assets/generated/drink-banana-cream-milkshake.dim_400x400.jpg",
    description: "Energy rich and filling",
    protein: 22,
    carbs: 52,
    fats: 14,
    tag: "Milkshake",
    ingredients: [
      { name: "Coconut Milk", qty: "220ml" },
      { name: "Banana", qty: "80g" },
      { name: "Vanilla Flavor", qty: "5g" },
      { name: "Protein Powder", qty: "20g" },
      { name: "Ice", qty: "100g" },
    ],
  },
  {
    id: 8,
    name: "Berry Yogurt Milkshake",
    kcal: 290,
    price: 10.5,
    category: "Milk Shakes",
    image: "/assets/generated/drink-berry-yogurt-milkshake.dim_400x400.jpg",
    description: "Gut friendly & antioxidant rich",
    protein: 24,
    carbs: 38,
    fats: 4,
    tag: "Milkshake",
    ingredients: [
      { name: "Yogurt", qty: "200ml" },
      { name: "Mixed Berries", qty: "100g" },
      { name: "Protein Powder", qty: "20g" },
      { name: "Honey", qty: "15ml" },
      { name: "Ice", qty: "100g" },
    ],
  },
  {
    id: 9,
    name: "Coconut Vanilla Milkshake",
    kcal: 340,
    price: 11.0,
    category: "Milk Shakes",
    image: "/assets/generated/drink-coconut-vanilla-milkshake.dim_400x400.jpg",
    description: "Smooth energy boost",
    protein: 22,
    carbs: 18,
    fats: 20,
    tag: "Milkshake",
    ingredients: [
      { name: "Coconut Milk", qty: "250ml" },
      { name: "Coconut Cream", qty: "30g" },
      { name: "Vanilla Extract", qty: "5ml" },
      { name: "Protein Powder", qty: "20g" },
      { name: "Ice", qty: "100g" },
    ],
  },
  {
    id: 10,
    name: "Green Detox Protein",
    kcal: 195,
    price: 10.0,
    category: "Veggies",
    image: "/assets/generated/drink-green-detox-protein.dim_400x400.jpg",
    description: "Cleanse & refresh",
    protein: 27,
    carbs: 18,
    fats: 2,
    tag: "Detox",
    ingredients: [
      { name: "Green Apple", qty: "100g" },
      { name: "Spirulina", qty: "2g" },
      { name: "Protein Powder", qty: "25g" },
      { name: "Ice", qty: "100g" },
    ],
  },
  {
    id: 11,
    name: "Pomegranate Berry Boost",
    kcal: 260,
    price: 11.5,
    category: "Exotic Fruits",
    image: "/assets/generated/drink-pomegranate-berry-boost.dim_400x400.jpg",
    description: "Immunity support",
    protein: 22,
    carbs: 38,
    fats: 2,
    tag: "Wellness",
    ingredients: [
      { name: "Pomegranate Juice", qty: "220ml" },
      { name: "Mixed Berries", qty: "80g" },
      { name: "Goji Berries", qty: "30g" },
      { name: "Protein Powder", qty: "20g" },
      { name: "Ice", qty: "100g" },
    ],
  },
  {
    id: 12,
    name: "Peach Hydration Smoothie",
    kcal: 220,
    price: 9.5,
    category: "Exotic Fruits",
    image: "/assets/generated/drink-peach-hydration-smoothie.dim_400x400.jpg",
    description: "Light & refreshing",
    protein: 8,
    carbs: 42,
    fats: 3,
    tag: "Hydration",
    ingredients: [
      { name: "Yogurt", qty: "150ml" },
      { name: "Peach", qty: "140g" },
      { name: "Honey", qty: "15ml" },
      { name: "Ice", qty: "75g" },
    ],
  },
  {
    id: 13,
    name: "Matcha Energy Protein",
    kcal: 310,
    price: 11.5,
    category: "Veggies",
    image: "/assets/generated/drink-matcha-energy-protein.dim_400x400.jpg",
    description: "Calm sustained energy",
    protein: 27,
    carbs: 22,
    fats: 12,
    tag: "Energy",
    ingredients: [
      { name: "Coconut Milk", qty: "250ml" },
      { name: "Matcha Powder", qty: "3g" },
      { name: "Protein Powder", qty: "25g" },
      { name: "Honey", qty: "10ml" },
      { name: "Ice", qty: "100g" },
    ],
  },
  {
    id: 14,
    name: "Apple Almond Clean Shake",
    kcal: 360,
    price: 11.0,
    category: "Protein",
    image: "/assets/generated/drink-apple-almond-clean-shake.dim_400x400.jpg",
    description: "Clean nutrition",
    protein: 30,
    carbs: 26,
    fats: 14,
    tag: "Detox",
    ingredients: [
      { name: "Almond Milk", qty: "240ml" },
      { name: "Green Apple", qty: "80g" },
      { name: "Nut Butter", qty: "25g" },
      { name: "Protein Powder", qty: "25g" },
      { name: "Ice", qty: "100g" },
    ],
  },
  {
    id: 15,
    name: "Goji Glow Smoothie",
    kcal: 290,
    price: 11.0,
    category: "Exotic Fruits",
    image: "/assets/generated/drink-goji-glow-smoothie.dim_400x400.jpg",
    description: "Skin & antioxidant boost",
    protein: 22,
    carbs: 32,
    fats: 10,
    tag: "Wellness",
    ingredients: [
      { name: "Coconut Milk", qty: "220ml" },
      { name: "Goji Berries", qty: "40g" },
      { name: "Mixed Berries", qty: "80g" },
      { name: "Protein Powder", qty: "20g" },
      { name: "Ice", qty: "100g" },
    ],
  },
];
const CATEGORIES: Drink["category"][] = [
  "Protein",
  "Veggies",
  "Exotic Fruits",
  "Milk Shakes",
];
const SCOOP_PRICES: Record<0 | 1 | 2, number> = { 0: 0, 1: 5, 2: 10 };
const SCOOP_OPTIONS: { value: 0 | 1 | 2; label: string; cost: string }[] = [
  { value: 0, label: "No Extra Scoop", cost: "$0" },
  { value: 1, label: "1 Extra Scoop", cost: "+$5" },
  { value: 2, label: "2 Extra Scoops", cost: "+$10" },
];
// Builder-specific scoop constants (3 options)
const BUILDER_SCOOP_PRICES: Record<0 | 1 | 2, number> = {
  0: 0,
  1: 5,
  2: 10,
};
const BUILDER_SCOOP_OPTIONS: {
  value: 0 | 1 | 2;
  label: string;
  cost: string;
}[] = [
  { value: 0, label: "No Extra Scoop", cost: "+$0" },
  { value: 1, label: "1 Extra Scoop", cost: "+$5" },
  { value: 2, label: "2 Extra Scoops", cost: "+$10" },
];

// ─── Scheduling Utilities ─────────────────────────────────────────────────────
const LS_ORDERS_KEY = "ph_scheduled_orders";
const LS_REMINDER_PREFIX = "ph_reminder_";
const LS_PROXIMITY_PREFIX = "ph_proximity_triggered_";

function loadScheduledOrders(): ScheduledOrder[] {
  try {
    const raw = localStorage.getItem(LS_ORDERS_KEY);
    return raw ? (JSON.parse(raw) as ScheduledOrder[]) : [];
  } catch {
    return [];
  }
}

function saveScheduledOrders(orders: ScheduledOrder[]): void {
  localStorage.setItem(LS_ORDERS_KEY, JSON.stringify(orders));
}

function addScheduledOrder(order: ScheduledOrder): void {
  const orders = loadScheduledOrders();
  orders.push(order);
  saveScheduledOrders(orders);
}

function updateOrderStatus(id: string, status: ScheduledOrder["status"]): void {
  const orders = loadScheduledOrders();
  const idx = orders.findIndex((o) => o.id === id);
  if (idx >= 0) {
    orders[idx].status = status;
    saveScheduledOrders(orders);
  }
}

function updateOrderComplete(id: string): void {
  const orders = loadScheduledOrders();
  const idx = orders.findIndex((o) => o.id === id);
  if (idx >= 0) {
    orders[idx].status = "completed";
    orders[idx].completionTime = new Date().toISOString();
    saveScheduledOrders(orders);
  }
}

function updateOrderScheduledTime(id: string, iso: string): void {
  const orders = loadScheduledOrders();
  const idx = orders.findIndex((o) => o.id === id);
  if (idx >= 0) {
    orders[idx].scheduledTime = iso;
    saveScheduledOrders(orders);
  }
}

function generateOrderNumber(): string {
  const now = new Date();
  const yyyymmdd = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, "0")}${String(now.getDate()).padStart(2, "0")}`;
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `PH-${yyyymmdd}-${rand}`;
}

function formatScheduledTime(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
}

function getCountdown(iso: string): string {
  const diff = new Date(iso).getTime() - Date.now();
  if (diff <= 0) return "Now";
  const totalMins = Math.floor(diff / 60000);
  const hrs = Math.floor(totalMins / 60);
  const mins = totalMins % 60;
  if (hrs > 0) return `${hrs}h ${mins}m`;
  return `${mins}m`;
}

// ─── Haversine Distance ───────────────────────────────────────────────────────
function haversineDistance(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number,
): number {
  const R = 6371000; // metres
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.asin(Math.sqrt(a));
}

// ─── Calendar Picker Modal ────────────────────────────────────────────────────
function CalendarPickerModal({
  onConfirm,
  onCancel,
}: {
  onConfirm: (iso: string) => void;
  onCancel: () => void;
}) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const [viewYear, setViewYear] = useState(today.getFullYear());
  const [viewMonth, setViewMonth] = useState(today.getMonth());
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [selectedHour, setSelectedHour] = useState<number | null>(null);

  const TIME_SLOTS = Array.from({ length: 13 }, (_, i) => i + 8); // 8..20

  const firstDayOfMonth = new Date(viewYear, viewMonth, 1);
  const startDow = firstDayOfMonth.getDay(); // 0=Sun
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();

  const prevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const nextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const isToday = (d: Date) => d.toDateString() === new Date().toDateString();
  const isPast = (d: Date) => {
    const day = new Date(d);
    day.setHours(0, 0, 0, 0);
    return day < today;
  };
  const isSelected = (d: Date) =>
    selectedDate?.toDateString() === d.toDateString();

  const monthNames = [
    "January",
    "February",
    "March",
    "April",
    "May",
    "June",
    "July",
    "August",
    "September",
    "October",
    "November",
    "December",
  ];

  const formatHour = (h: number) => {
    if (h === 12) return "12:00 PM";
    return h < 12 ? `${h}:00 AM` : `${h - 12}:00 PM`;
  };

  const canConfirm = selectedDate !== null && selectedHour !== null;

  const handleConfirm = () => {
    if (!selectedDate || selectedHour === null) return;
    const dt = new Date(selectedDate);
    dt.setHours(selectedHour, 0, 0, 0);
    onConfirm(dt.toISOString());
  };

  // Build calendar grid cells (blanks + day numbers)
  const calCells: (number | null)[] = [
    ...Array(startDow).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];

  const selectedDateLabel =
    selectedDate && selectedHour !== null
      ? `${selectedDate.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" })} at ${formatHour(selectedHour)}`
      : selectedDate
        ? `${selectedDate.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" })} — pick a time`
        : "Select a date and time";

  return (
    <motion.div
      className="absolute inset-0 z-50 flex flex-col"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
    >
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/55"
        onClick={(e) => e.target === e.currentTarget && onCancel()}
        role="button"
        tabIndex={-1}
        aria-label="Close calendar"
        onKeyDown={(e) => e.key === "Escape" && onCancel()}
      />
      {/* Sheet — slides up from bottom, fills the phone screen */}
      <motion.div
        data-ocid="calendar.dialog"
        className="relative bg-white rounded-t-3xl w-full flex flex-col mt-auto"
        style={{ maxHeight: "100%", height: "100%" }}
        initial={{ y: "100%" }}
        animate={{ y: 0 }}
        exit={{ y: "100%" }}
        transition={{ type: "spring", damping: 28, stiffness: 300 }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Handle */}
        <div className="flex justify-center pt-3 pb-1 flex-shrink-0">
          <div className="w-10 h-1 bg-gray-200 rounded-full" />
        </div>

        {/* Fixed header */}
        <div className="flex-shrink-0 flex items-center justify-between px-4 pb-2">
          <h3 className="font-black text-base text-gray-900">
            Select Pickup Date &amp; Time
          </h3>
          <button
            type="button"
            data-ocid="calendar.close_button"
            onClick={onCancel}
            className="p-1 rounded-full bg-gray-100"
          >
            <X size={14} className="text-gray-500" />
          </button>
        </div>

        {/* Scrollable content — flex-1 so it fills remaining height */}
        <div className="flex-1 overflow-y-auto px-4 pb-32 scrollbar-hide">
          {/* Selected preview */}
          <div
            className="rounded-xl px-3 py-2 mb-4 flex items-center gap-2"
            style={{ background: "#F0FDF4", border: "1px solid #BBF7D0" }}
          >
            <CalendarDays size={14} className="text-[#3F8F57] flex-shrink-0" />
            <span className="text-xs font-semibold text-[#166534]">
              {selectedDateLabel}
            </span>
          </div>

          {/* Month nav */}
          <div className="flex items-center justify-between mb-3">
            <button
              type="button"
              data-ocid="calendar.prev_month_button"
              onClick={prevMonth}
              className="p-1.5 rounded-full bg-gray-100 active:scale-90 transition-transform"
            >
              <ChevronLeft size={14} className="text-gray-600" />
            </button>
            <span className="font-bold text-sm text-gray-900">
              {monthNames[viewMonth]} {viewYear}
            </span>
            <button
              type="button"
              data-ocid="calendar.next_month_button"
              onClick={nextMonth}
              className="p-1.5 rounded-full bg-gray-100 active:scale-90 transition-transform"
            >
              <ChevronRight size={14} className="text-gray-600" />
            </button>
          </div>

          {/* Day-of-week headers */}
          <div className="calendar-grid mb-1">
            {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
              <div
                key={d}
                className="h-7 flex items-center justify-center text-[9px] font-bold text-gray-400"
              >
                {d}
              </div>
            ))}
          </div>

          {/* Calendar grid */}
          <div className="calendar-grid mb-5">
            {calCells.map((day, idx) => {
              if (day === null) {
                const blankKey = `blank-col-${idx % 7}-wk-${Math.floor(idx / 7)}`;
                return (
                  <div key={blankKey} className="h-10" aria-hidden="true" />
                );
              }
              const date = new Date(viewYear, viewMonth, day);
              const past = isPast(date);
              const today_ = isToday(date);
              const sel = isSelected(date);
              return (
                <button
                  key={day}
                  type="button"
                  data-ocid={`calendar.day.${day}`}
                  disabled={past}
                  onClick={() => !past && setSelectedDate(date)}
                  className={`calendar-day ${
                    past
                      ? "calendar-day-disabled"
                      : sel
                        ? "calendar-day-selected"
                        : today_
                          ? "calendar-day-available ring-2 ring-[#3F8F57] ring-offset-1"
                          : "calendar-day-available"
                  }`}
                >
                  {day}
                </button>
              );
            })}
          </div>

          {/* Time slots */}
          <p className="text-xs font-bold text-gray-700 mb-2">
            <Clock size={12} className="inline mr-1 text-[#3F8F57]" />
            Pickup Time
          </p>
          <div className="grid grid-cols-3 gap-2 mb-6">
            {TIME_SLOTS.map((h) => (
              <button
                key={h}
                type="button"
                data-ocid={`calendar.time_slot.${h}`}
                onClick={() => setSelectedHour(h)}
                className={`time-slot ${
                  selectedHour === h
                    ? "time-slot-selected"
                    : "time-slot-available"
                }`}
              >
                {formatHour(h)}
              </button>
            ))}
          </div>

          {/* Action buttons — inside scroll area at bottom */}
          {!canConfirm && (
            <p className="text-center text-xs text-gray-400 mb-2">
              Please select a date and time to continue
            </p>
          )}
          <div className="flex gap-3 pb-4">
            <button
              type="button"
              data-ocid="calendar.cancel_button"
              onClick={onCancel}
              className="flex-1 py-3 rounded-2xl text-sm font-bold border-2 border-gray-200 text-gray-600 active:scale-95 transition-transform"
            >
              Cancel
            </button>
            <button
              type="button"
              data-ocid="calendar.confirm_button"
              disabled={!canConfirm}
              onClick={handleConfirm}
              className={`flex-1 py-3 rounded-2xl text-sm font-bold transition-all ${
                canConfirm
                  ? "bg-[#3F8F57] text-white active:scale-95"
                  : "bg-gray-100 text-gray-400 cursor-not-allowed"
              }`}
            >
              Confirm Schedule
            </button>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}

// ─── Reminder Banner ──────────────────────────────────────────────────────────
interface ReminderInfo {
  orderId: string;
  type: "1hr" | "15min" | "attime";
  order: ScheduledOrder;
}

function ReminderBanner({
  reminder,
  onDismiss,
  onCancel,
  onReschedule,
  onStartBlending,
}: {
  reminder: ReminderInfo;
  onDismiss: () => void;
  onCancel: () => void;
  onReschedule: () => void;
  onStartBlending: () => void;
}) {
  const { order, type } = reminder;
  const drinkNames = order.cart
    .map((ci) => {
      const d = drinks.find((x) => x.id === ci.drinkId);
      return d ? (ci.qty > 1 ? `${d.name} ×${ci.qty}` : d.name) : "";
    })
    .filter(Boolean)
    .join(", ");

  // Style per tier
  const tierStyle = (() => {
    if (type === "1hr")
      return {
        bg: "#FFFBEB",
        border: "#FDE68A",
        accent: "#D97706",
        iconBg: "#FEF3C7",
        iconColor: "text-amber-600",
        title: "text-amber-900",
        sub: "text-amber-700",
        time: "text-amber-600",
        icon: <Bell size={13} className="text-amber-600" />,
        headline: "⏰ Your scheduled drink is in 1 hour",
      };
    if (type === "15min")
      return {
        bg: "#FFF7ED",
        border: "#FED7AA",
        accent: "#EA580C",
        iconBg: "#FFEDD5",
        iconColor: "text-orange-600",
        title: "text-orange-900",
        sub: "text-orange-700",
        time: "text-orange-600",
        icon: <Clock size={13} className="text-orange-600" />,
        headline: "🚨 Your drink pickup is in 15 minutes!",
      };
    // attime
    return {
      bg: "#F0FDF4",
      border: "#86EFAC",
      accent: "#3F8F57",
      iconBg: "#DCFCE7",
      iconColor: "text-green-600",
      title: "text-green-900",
      sub: "text-green-700",
      time: "text-green-600",
      icon: <Blend size={13} className="text-green-600" />,
      headline: "✅ It's time for your scheduled drink!",
    };
  })();

  return (
    <motion.div
      data-ocid="reminder.banner"
      initial={{ y: -80, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      exit={{ y: -80, opacity: 0 }}
      transition={{ type: "spring", damping: 22, stiffness: 260 }}
      className="w-full"
    >
      <div
        className="mx-3 mt-2 rounded-2xl shadow-xl overflow-hidden"
        style={{
          background: tierStyle.bg,
          border: `1px solid ${tierStyle.border}`,
          borderLeft: `4px solid ${tierStyle.accent}`,
        }}
      >
        <div className="px-4 py-3">
          {/* Header row */}
          <div className="flex items-start gap-2 mb-2">
            <div
              className="w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5"
              style={{ background: tierStyle.iconBg }}
            >
              {tierStyle.icon}
            </div>
            <div className="flex-1 min-w-0">
              <p className={`text-xs font-black ${tierStyle.title}`}>
                {tierStyle.headline}
              </p>
              <p
                className={`text-[10px] font-semibold mt-0.5 truncate ${tierStyle.sub}`}
              >
                {order.memberName} · {drinkNames}
              </p>
              <p className={`text-[9px] mt-0.5 ${tierStyle.time}`}>
                Pickup: {formatScheduledTime(order.scheduledTime)}
              </p>
            </div>
            <button
              type="button"
              data-ocid="reminder.dismiss_button"
              onClick={onDismiss}
              className="p-1 rounded-full flex-shrink-0"
              style={{ background: tierStyle.iconBg }}
              aria-label="Dismiss reminder"
            >
              <X size={12} style={{ color: tierStyle.accent }} />
            </button>
          </div>

          {/* Action buttons */}
          <div className="flex gap-2 mt-1">
            {type === "attime" && (
              <button
                type="button"
                data-ocid="reminder.start_blending_button"
                onClick={onStartBlending}
                className="flex-1 py-2 rounded-xl text-[10px] font-bold text-white active:scale-95 transition-transform"
                style={{ background: "#3F8F57" }}
              >
                🥤 Start Blending
              </button>
            )}
            <button
              type="button"
              data-ocid="reminder.reschedule_button"
              onClick={onReschedule}
              className="flex-1 py-2 rounded-xl text-[10px] font-bold border-2 active:scale-95 transition-transform"
              style={{
                borderColor: tierStyle.border,
                color: tierStyle.accent,
                background: "white",
              }}
            >
              Reschedule
            </button>
            <button
              type="button"
              data-ocid="reminder.cancel_order_button"
              onClick={onCancel}
              className="flex-1 py-2 rounded-xl text-[10px] font-bold border-2 border-red-300 text-red-600 bg-red-50 active:scale-95 transition-transform"
            >
              Cancel
            </button>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

// ─── Proximity Banner ─────────────────────────────────────────────────────────
function ProximityBanner({
  kioskName,
  onClose,
}: {
  kioskName: string;
  onClose: () => void;
}) {
  return (
    <motion.div
      data-ocid="proximity.banner"
      initial={{ y: -80, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      exit={{ y: -80, opacity: 0 }}
      transition={{ type: "spring", damping: 22, stiffness: 260 }}
      className="w-full"
    >
      <div
        className="mx-3 mt-2 rounded-2xl shadow-xl overflow-hidden"
        style={{
          background: "#3F8F57",
          border: "1px solid #2d7043",
        }}
      >
        <div className="px-4 py-3">
          <div className="flex items-start gap-2">
            <div
              className="w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5"
              style={{ background: "rgba(255,255,255,0.2)" }}
            >
              <MapPin size={13} className="text-white" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-black text-white">
                📍 You're near {kioskName}!
              </p>
              <p className="text-[10px] text-green-100 font-medium mt-0.5">
                Your drink is being prepared automatically.
              </p>
            </div>
            <button
              type="button"
              data-ocid="proximity.close_button"
              onClick={onClose}
              className="p-1 rounded-full flex-shrink-0"
              style={{ background: "rgba(255,255,255,0.2)" }}
              aria-label="Close proximity notification"
            >
              <X size={12} className="text-white" />
            </button>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

// ─── Custom Builder Data Constants ───────────────────────────────────────────

// Protein Base options (Section 1)
const BUILDER_PROTEIN_BASE = [
  {
    key: "Whey Protein (Vanilla)",
    emoji: "🍦",
    name: "Whey Vanilla",
    subtitle: "Classic vanilla whey",
    kcal: 110,
    protein: 25,
    carbs: 4,
    fat: 2,
    isDairy: true,
  },
  {
    key: "Whey Protein (Chocolate)",
    emoji: "🍫",
    name: "Whey Chocolate",
    subtitle: "Rich chocolate whey",
    kcal: 120,
    protein: 25,
    carbs: 5,
    fat: 2,
    isDairy: true,
  },
  {
    key: "Plant Protein (Vanilla)",
    emoji: "🌿",
    name: "Plant Vanilla",
    subtitle: "Vegan vanilla protein",
    kcal: 110,
    protein: 25,
    carbs: 4,
    fat: 2,
    isDairy: false,
  },
  {
    key: "Plant Protein (Chocolate)",
    emoji: "🍃",
    name: "Plant Chocolate",
    subtitle: "Vegan chocolate protein",
    kcal: 115,
    protein: 25,
    carbs: 5,
    fat: 2,
    isDairy: false,
  },
];

// Add-on Powders options (Section 2) — max 2
const BUILDER_ADDON_POWDERS = [
  {
    key: "Strawberry Flavor Powder",
    emoji: "🍓",
    name: "Strawberry Flavor",
    subtitle: "Sweet strawberry boost",
    kcal: 20,
    protein: 0,
    carbs: 5,
    fat: 0,
    isGluten: false,
  },
  {
    key: "Matcha Powder",
    emoji: "🍵",
    name: "Matcha",
    subtitle: "Antioxidant green tea",
    kcal: 15,
    protein: 1,
    carbs: 2,
    fat: 0,
    isGluten: false,
  },
  {
    key: "Coffee / Mocha Powder",
    emoji: "☕",
    name: "Coffee / Mocha",
    subtitle: "Rich mocha energy",
    kcal: 10,
    protein: 0,
    carbs: 2,
    fat: 0,
    isGluten: false,
  },
  {
    key: "Spirulina Powder",
    emoji: "🌊",
    name: "Spirulina",
    subtitle: "Superfood detox blend",
    kcal: 15,
    protein: 2,
    carbs: 1,
    fat: 0,
    isGluten: false,
  },
  {
    key: "Peanut Butter Powder",
    emoji: "🥜",
    name: "Peanut Butter",
    subtitle: "Protein-rich nut powder",
    kcal: 45,
    protein: 5,
    carbs: 4,
    fat: 2,
    isGluten: false,
  },
  {
    key: "Cookies & Cream Flavor",
    emoji: "🍪",
    name: "Cookies & Cream",
    subtitle: "Indulgent dessert flavor",
    kcal: 30,
    protein: 0,
    carbs: 7,
    fat: 1,
    isGluten: true,
  },
  {
    key: "Cinnamon Powder",
    emoji: "🌰",
    name: "Cinnamon",
    subtitle: "Warm spice blend",
    kcal: 10,
    protein: 0,
    carbs: 2,
    fat: 0,
    isGluten: false,
  },
  {
    key: "Mango Flavor Powder",
    emoji: "🥭",
    name: "Mango Flavor",
    subtitle: "Tropical mango burst",
    kcal: 25,
    protein: 0,
    carbs: 6,
    fat: 0,
    isGluten: false,
  },
];

// Liquids options (Section 4) — max 2
const BUILDER_LIQUIDS_NEW = [
  {
    key: "Almond Milk",
    emoji: "🥛",
    name: "Almond Milk",
    subtitle: "Light plant-based milk",
    kcal: 30,
    protein: 1,
    carbs: 3,
    fat: 2,
    isDairy: false,
  },
  {
    key: "Coconut Milk",
    emoji: "🥥",
    name: "Coconut Milk",
    subtitle: "Creamy tropical milk",
    kcal: 50,
    protein: 1,
    carbs: 5,
    fat: 3,
    isDairy: false,
  },
  {
    key: "Yogurt",
    emoji: "🫙",
    name: "Yogurt",
    subtitle: "Probiotic-rich base",
    kcal: 60,
    protein: 4,
    carbs: 8,
    fat: 2,
    isDairy: true,
  },
  {
    key: "Pomegranate Juice",
    emoji: "🍷",
    name: "Pomegranate Juice",
    subtitle: "Antioxidant-rich juice",
    kcal: 70,
    protein: 0,
    carbs: 17,
    fat: 0,
    isDairy: false,
  },
  {
    key: "Honey",
    emoji: "🍯",
    name: "Honey",
    subtitle: "Natural sweet energy",
    kcal: 60,
    protein: 0,
    carbs: 16,
    fat: 0,
    isDairy: false,
  },
  {
    key: "Vanilla Extract",
    emoji: "🌿",
    name: "Vanilla Extract",
    subtitle: "Pure vanilla flavoring",
    kcal: 10,
    protein: 0,
    carbs: 2,
    fat: 0,
    isDairy: false,
  },
];

// Fruits options (Section 5) — max 3, Mixed Berries exclusive
const BUILDER_FRUITS_NEW = [
  {
    key: "Banana",
    emoji: "🍌",
    name: "Banana",
    subtitle: "Creamy naturally sweet",
    kcal: 90,
    protein: 1,
    carbs: 22,
    fat: 0,
  },
  {
    key: "Mixed Berries",
    emoji: "🫐",
    name: "Mixed Berries",
    subtitle: "Strawberry, Raspberry & Blackberry",
    kcal: 50,
    protein: 1,
    carbs: 12,
    fat: 0,
  },
  {
    key: "Green Apple",
    emoji: "🍏",
    name: "Green Apple",
    subtitle: "Crisp and refreshing",
    kcal: 55,
    protein: 0,
    carbs: 14,
    fat: 0,
  },
  {
    key: "Peach",
    emoji: "🍑",
    name: "Peach",
    subtitle: "Sweet and juicy",
    kcal: 60,
    protein: 1,
    carbs: 15,
    fat: 0,
  },
  {
    key: "Goji Berries",
    emoji: "🔴",
    name: "Goji Berries",
    subtitle: "Antioxidant superfood",
    kcal: 70,
    protein: 3,
    carbs: 14,
    fat: 0,
  },
  {
    key: "Coconut Cream",
    emoji: "🥥",
    name: "Coconut Cream",
    subtitle: "Rich and creamy coconut",
    kcal: 80,
    protein: 1,
    carbs: 6,
    fat: 6,
  },
  {
    key: "Nut Butters",
    emoji: "🥜",
    name: "Nut Butters",
    subtitle: "Cashew, Peanut or Almond butter",
    kcal: 95,
    protein: 3,
    carbs: 4,
    fat: 8,
  },
];

function buildCustomDrink(
  partial: Partial<CustomDrink> & {
    selAddons?: string[];
    selLiquids?: string[];
    selFruits?: string[];
    icePreference?: string;
    selScoopCount?: 0 | 1 | 2;
  },
): CustomDrink {
  const proteinBase = BUILDER_PROTEIN_BASE.find(
    (p) => p.key === partial.proteinFlavor,
  );

  const addons = (partial.selAddons ?? [])
    .map((k) => BUILDER_ADDON_POWDERS.find((a) => a.key === k))
    .filter(Boolean);
  const liquids = (partial.selLiquids ?? [])
    .map((k) => BUILDER_LIQUIDS_NEW.find((l) => l.key === k))
    .filter(Boolean);
  const fruits = (partial.selFruits ?? [])
    .map((k) => BUILDER_FRUITS_NEW.find((f) => f.key === k))
    .filter(Boolean);

  const baseProteinKcal = proteinBase?.kcal ?? 110;
  const baseProteinPro = proteinBase?.protein ?? 25;

  const addonKcal = addons.reduce((s, a) => s + (a?.kcal ?? 0), 0);
  const liquidKcal = liquids.reduce((s, l) => s + (l?.kcal ?? 0), 0);
  const fruitKcal = fruits.reduce((s, f) => s + (f?.kcal ?? 0), 0);

  const kcal = baseProteinKcal + addonKcal + liquidKcal + fruitKcal;
  const protein =
    baseProteinPro +
    addons.reduce((s, a) => s + (a?.protein ?? 0), 0) +
    liquids.reduce((s, l) => s + (l?.protein ?? 0), 0) +
    fruits.reduce((s, f) => s + (f?.protein ?? 0), 0);
  const carbs =
    (proteinBase?.carbs ?? 4) +
    addons.reduce((s, a) => s + (a?.carbs ?? 0), 0) +
    liquids.reduce((s, l) => s + (l?.carbs ?? 0), 0) +
    fruits.reduce((s, f) => s + (f?.carbs ?? 0), 0);
  const fat =
    (proteinBase?.fat ?? 2) +
    addons.reduce((s, a) => s + (a?.fat ?? 0), 0) +
    liquids.reduce((s, l) => s + (l?.fat ?? 0), 0) +
    fruits.reduce((s, f) => s + (f?.fat ?? 0), 0);

  // Pricing: base $10 + premiums (scoop charge handled separately at cart level)
  const isPlant = proteinBase ? !proteinBase.isDairy : false;
  const hasAlmondMilk = (partial.selLiquids ?? []).includes("Almond Milk");
  const EXOTIC_FRUITS = ["Peach", "Goji Berries", "Mixed Berries"];
  const exoticCount = (partial.selFruits ?? []).filter((f) =>
    EXOTIC_FRUITS.includes(f),
  ).length;

  const price = Number(
    (
      10 +
      (isPlant ? 3 : 0) +
      (hasAlmondMilk ? 2 : 0) +
      exoticCount * 2
    ).toFixed(2),
  );

  // Smart name generation
  const proteinShort = (partial.proteinFlavor ?? "Protein")
    .replace("Protein (", "")
    .replace(")", "")
    .split(" ")
    .slice(0, 2)
    .join(" ");
  const fruitShort = fruits[0]?.key.split(" ")[0] ?? "Custom";
  const addonShort = addons[0]?.key.split(" ")[0] ?? "";
  const nameParts = [proteinShort, fruitShort, addonShort].filter(Boolean);
  const name = `${nameParts.join(" ")} Shake`;

  const ingredientList: { name: string; qty: string }[] = [
    { name: partial.proteinFlavor ?? "Protein", qty: "25g" },
    ...liquids.map((l) => ({ name: l?.key ?? "", qty: "200ml" })),
    ...fruits.map((f) => ({ name: f?.key ?? "", qty: "80g" })),
    ...addons.map((a) => ({ name: a?.key ?? "", qty: "5g" })),
    ...(partial.icePreference === "Ice" ? [{ name: "Ice", qty: "100g" }] : []),
  ].filter((i) => i.name);

  const dominantLiquid = liquids[0]?.key ?? "";
  const dominantFruit = fruits[0]?.key ?? "";

  return {
    id: partial.id ?? `custom_${Date.now()}`,
    name,
    kcal,
    protein,
    carbs,
    fat,
    fats: fat,
    price,
    tag: "Custom ✨",
    image: CUSTOM_DRINK_IMAGE_URL,
    category: "Custom",
    goal: partial.goal ?? "",
    proteinFlavor: partial.proteinFlavor ?? "",
    proteinQty: 25,
    fruit: dominantFruit,
    liquid: dominantLiquid,
    description: `Custom blend with ${partial.proteinFlavor ?? "protein"}, ${dominantFruit || "fruits"}, and ${dominantLiquid || "liquid"}.`,
    ingredients: ingredientList,
  };
}

// ─── Custom Builder Screen (Single-Page Progressive) ─────────────────────────
function CustomBuilderScreen({
  customDrink,
  onUpdate,
  onNavigate,
  onAddCustomDrinkToCart,
}: {
  customDrink: Partial<CustomDrink>;
  onUpdate: (partial: Partial<CustomDrink>) => void;
  onNavigate: (s: Screen) => void;
  onAddCustomDrinkToCart: (
    drink: CustomDrink,
    scoopSelection: 0 | 1 | 2,
  ) => void;
}) {
  // Dietary filter chips
  const [filterPlantBased, setFilterPlantBased] = useState(false);
  const [filterDairyFree, setFilterDairyFree] = useState(false);
  const [filterGlutenFree, setFilterGlutenFree] = useState(false);

  // Filter removal toast
  const [filterToast, setFilterToast] = useState<string | null>(null);

  // Accordion: which section is open (null = none, section index 0–5)
  // Section indices: 0=ProteinBase, 1=ProteinScoop, 2=AddOnPowders, 3=Liquids, 4=Fruits, 5=Ice
  const [openSection, setOpenSection] = useState<number | null>(0);

  // Selection states
  const [selProteinBase, setSelProteinBase] = useState(
    customDrink.proteinFlavor ?? "",
  );
  const [selScoopCount, setSelScoopCount] = useState<0 | 1 | 2>(0);
  const [scoopSelected, setScoopSelected] = useState(false);
  const [selAddons, setSelAddons] = useState<string[]>([]);
  const [selLiquids, setSelLiquids] = useState<string[]>([]);
  const [selFruits, setSelFruits] = useState<string[]>([]);
  const [icePreference, setIcePreference] = useState<"Ice" | "No Ice">("Ice");

  const showToast = (msg: string) => {
    setFilterToast(msg);
    setTimeout(() => setFilterToast(null), 3000);
  };

  const toggleSection = (idx: number) => {
    setOpenSection((prev) => (prev === idx ? null : idx));
  };

  // Dairy-blocking logic
  const blockDairy = filterPlantBased || filterDairyFree;

  // Handle dietary filter toggle with auto-removal
  const toggleFilter = (filter: "plant" | "dairy" | "gluten") => {
    const removals: string[] = [];

    if (filter === "plant" || filter === "dairy") {
      const willBlock =
        filter === "plant" ? !filterPlantBased : !filterDairyFree;
      if (
        willBlock ||
        (filter === "plant" && filterDairyFree) ||
        (filter === "dairy" && filterPlantBased)
      ) {
        const newBlock =
          filter === "plant"
            ? !filterPlantBased || filterDairyFree
            : !filterDairyFree || filterPlantBased;
        if (newBlock) {
          // Remove dairy protein base
          const proteinBase = BUILDER_PROTEIN_BASE.find(
            (p) => p.key === selProteinBase,
          );
          if (proteinBase?.isDairy) {
            setSelProteinBase("");
            removals.push(proteinBase.name);
          }
          // Remove dairy liquids
          const dairyLiquids = selLiquids.filter((lk) => {
            const l = BUILDER_LIQUIDS_NEW.find((x) => x.key === lk);
            return l?.isDairy;
          });
          if (dairyLiquids.length > 0) {
            setSelLiquids((prev) =>
              prev.filter((lk) => {
                const l = BUILDER_LIQUIDS_NEW.find((x) => x.key === lk);
                return !l?.isDairy;
              }),
            );
            for (const lk of dairyLiquids) {
              const l = BUILDER_LIQUIDS_NEW.find((x) => x.key === lk);
              if (l) removals.push(l.name);
            }
          }
        }
      }
    }

    if (filter === "gluten") {
      const willBlock = !filterGlutenFree;
      if (willBlock) {
        const glutenAddons = selAddons.filter((ak) => {
          const a = BUILDER_ADDON_POWDERS.find((x) => x.key === ak);
          return a?.isGluten;
        });
        if (glutenAddons.length > 0) {
          setSelAddons((prev) =>
            prev.filter((ak) => {
              const a = BUILDER_ADDON_POWDERS.find((x) => x.key === ak);
              return !a?.isGluten;
            }),
          );
          for (const ak of glutenAddons) {
            const a = BUILDER_ADDON_POWDERS.find((x) => x.key === ak);
            if (a) removals.push(a.name);
          }
        }
      }
    }

    if (removals.length > 0) {
      showToast(
        `Removed: ${removals.join(", ")} — not compatible with selected filter`,
      );
    }

    if (filter === "plant") setFilterPlantBased((v) => !v);
    else if (filter === "dairy") setFilterDairyFree((v) => !v);
    else setFilterGlutenFree((v) => !v);
  };

  // Protein base selection
  const selectProteinBase = (key: string) => {
    setSelProteinBase(key);
  };

  // Protein scoop selection
  const selectScoop = (val: 0 | 1 | 2) => {
    setSelScoopCount(val);
    setScoopSelected(true);
  };

  // Add-on powders toggle (max 2)
  const toggleAddon = (key: string) => {
    setSelAddons((prev) => {
      if (prev.includes(key)) return prev.filter((k) => k !== key);
      if (prev.length >= 2) return prev;
      return [...prev, key];
    });
  };

  // Liquids toggle (max 2)
  const toggleLiquid = (key: string) => {
    setSelLiquids((prev) => {
      if (prev.includes(key)) return prev.filter((k) => k !== key);
      if (prev.length >= 2) return prev;
      return [...prev, key];
    });
  };

  // Fruits toggle (max 3, Mixed Berries exclusive)
  const toggleFruit = (key: string) => {
    setSelFruits((prev) => {
      if (prev.includes(key)) return prev.filter((k) => k !== key);
      if (key === "Mixed Berries") {
        if (prev.length > 0 && !prev.includes("Mixed Berries")) {
          showToast("Other fruits replaced by Mixed Berries");
        }
        return ["Mixed Berries"];
      }
      if (prev.includes("Mixed Berries")) return prev;
      if (prev.length >= 3) return prev;
      return [...prev, key];
    });
  };

  // ─── Live nutrition + pricing calc ───────────────────────────────────────────
  const EXOTIC_FRUITS = ["Peach", "Goji Berries", "Mixed Berries"];

  const proteinBaseData = BUILDER_PROTEIN_BASE.find(
    (p) => p.key === selProteinBase,
  );
  const baseKcal = proteinBaseData?.kcal ?? 0;
  const baseProtein = proteinBaseData?.protein ?? 0;
  const addonKcal = selAddons.reduce(
    (s, k) => s + (BUILDER_ADDON_POWDERS.find((a) => a.key === k)?.kcal ?? 0),
    0,
  );
  const liquidKcal = selLiquids.reduce(
    (s, k) => s + (BUILDER_LIQUIDS_NEW.find((l) => l.key === k)?.kcal ?? 0),
    0,
  );
  const fruitKcal = selFruits.reduce(
    (s, k) => s + (BUILDER_FRUITS_NEW.find((f) => f.key === k)?.kcal ?? 0),
    0,
  );
  const liveKcal = baseKcal + addonKcal + liquidKcal + fruitKcal;
  const liveProtein =
    baseProtein +
    selAddons.reduce(
      (s, k) =>
        s + (BUILDER_ADDON_POWDERS.find((a) => a.key === k)?.protein ?? 0),
      0,
    ) +
    selLiquids.reduce(
      (s, k) =>
        s + (BUILDER_LIQUIDS_NEW.find((l) => l.key === k)?.protein ?? 0),
      0,
    ) +
    selFruits.reduce(
      (s, k) => s + (BUILDER_FRUITS_NEW.find((f) => f.key === k)?.protein ?? 0),
      0,
    );
  const liveCarbs =
    (proteinBaseData?.carbs ?? 0) +
    selAddons.reduce(
      (s, k) =>
        s + (BUILDER_ADDON_POWDERS.find((a) => a.key === k)?.carbs ?? 0),
      0,
    ) +
    selLiquids.reduce(
      (s, k) => s + (BUILDER_LIQUIDS_NEW.find((l) => l.key === k)?.carbs ?? 0),
      0,
    ) +
    selFruits.reduce(
      (s, k) => s + (BUILDER_FRUITS_NEW.find((f) => f.key === k)?.carbs ?? 0),
      0,
    );
  const liveFat =
    (proteinBaseData?.fat ?? 0) +
    selAddons.reduce(
      (s, k) => s + (BUILDER_ADDON_POWDERS.find((a) => a.key === k)?.fat ?? 0),
      0,
    ) +
    selLiquids.reduce(
      (s, k) => s + (BUILDER_LIQUIDS_NEW.find((l) => l.key === k)?.fat ?? 0),
      0,
    ) +
    selFruits.reduce(
      (s, k) => s + (BUILDER_FRUITS_NEW.find((f) => f.key === k)?.fat ?? 0),
      0,
    );

  // Live pricing breakdown
  const isPlantProtein = proteinBaseData ? !proteinBaseData.isDairy : false;
  const hasAlmondMilk = selLiquids.includes("Almond Milk");
  const exoticFruits = selFruits.filter((f) => EXOTIC_FRUITS.includes(f));
  const basePrice = 10;
  const plantCharge = isPlantProtein ? 3 : 0;
  const almondCharge = hasAlmondMilk ? 2 : 0;
  const exoticCharge = exoticFruits.length * 2;
  const scoopCharge = BUILDER_SCOOP_PRICES[selScoopCount];
  const addonsCharge = plantCharge + almondCharge + exoticCharge;
  const livePrice = basePrice + addonsCharge + scoopCharge;

  // Required: protein base + at least 1 liquid
  const canAddToCart = !!selProteinBase && selLiquids.length > 0;

  // Chips for preview bar
  const previewChips: string[] = [
    selProteinBase
      ? (BUILDER_PROTEIN_BASE.find((p) => p.key === selProteinBase)?.name ?? "")
      : "",
    scoopSelected
      ? (BUILDER_SCOOP_OPTIONS.find((o) => o.value === selScoopCount)?.label ??
        "")
      : "",
    ...selAddons.map(
      (k) => BUILDER_ADDON_POWDERS.find((a) => a.key === k)?.name ?? "",
    ),
    ...selLiquids,
    ...selFruits,
    icePreference,
  ].filter(Boolean);

  const handleAddToCart = () => {
    if (!canAddToCart) return;
    const finalDrink = buildCustomDrink({
      ...customDrink,
      proteinFlavor: selProteinBase,
      selScoopCount,
      selAddons,
      selLiquids,
      selFruits,
      icePreference,
      liquid: selLiquids[0] ?? "",
      fruit: selFruits[0] ?? "",
      goal: "",
      id: `custom_${Date.now()}`,
    });
    onUpdate({
      proteinFlavor: selProteinBase,
      liquid: selLiquids[0] ?? "",
      fruit: selFruits[0] ?? "",
    });
    onAddCustomDrinkToCart(finalDrink, selScoopCount);
    onNavigate("menu");
  };

  // ─── Reusable option card ────────────────────────────────────────────────────
  const OptionCard = ({
    emoji,
    name,
    subtitle,
    isSelected,
    isDisabled,
    onPress,
    ocid,
    kcal: cardKcal,
  }: {
    emoji: string;
    name: string;
    subtitle: string;
    isSelected: boolean;
    isDisabled: boolean;
    onPress: () => void;
    ocid: string;
    kcal?: number;
  }) => (
    <button
      key={name}
      type="button"
      data-ocid={ocid}
      disabled={isDisabled}
      onClick={isDisabled ? undefined : onPress}
      className="relative rounded-xl p-2.5 text-left transition-all"
      style={{
        background: isDisabled ? "#F3F4F6" : isSelected ? "#F0FDF4" : "white",
        border: isDisabled
          ? "2px solid #E5E7EB"
          : isSelected
            ? "2px solid #3F8F57"
            : "2px solid #F3F4F6",
        boxShadow: isSelected
          ? "0 2px 12px rgba(63,143,87,0.15)"
          : "0 1px 4px rgba(0,0,0,0.05)",
        opacity: isDisabled ? 0.5 : 1,
        cursor: isDisabled ? "not-allowed" : "pointer",
      }}
    >
      {isSelected && (
        <div className="absolute top-1.5 right-1.5 w-4 h-4 rounded-full bg-[#3F8F57] flex items-center justify-center">
          <Check size={9} className="text-white" />
        </div>
      )}
      <span className="text-lg block mb-0.5">{emoji}</span>
      <p
        className="font-bold text-[10px] leading-tight"
        style={{ color: isDisabled ? "#9CA3AF" : "#111827" }}
      >
        {name}
      </p>
      <p
        className="text-[8.5px] mt-0.5 leading-tight"
        style={{ color: "#9CA3AF" }}
      >
        {subtitle}
      </p>
      {cardKcal !== undefined && !isDisabled && (
        <p
          className="text-[8px] font-bold mt-0.5"
          style={{ color: isSelected ? "#3F8F57" : "#D1D5DB" }}
        >
          {cardKcal} kcal
        </p>
      )}
    </button>
  );

  // ─── Accordion section wrapper ────────────────────────────────────────────────
  const AccordionSection = ({
    idx,
    emoji,
    title,
    summaryText,
    children,
    badge,
  }: {
    idx: number;
    emoji: string;
    title: string;
    summaryText?: string;
    children: React.ReactNode;
    badge?: string;
  }) => {
    const isOpen = openSection === idx;
    return (
      <div
        data-ocid={`custombuilder.section.${idx + 1}`}
        className="rounded-2xl overflow-hidden"
        style={{
          background: "white",
          boxShadow: "0 1px 6px rgba(0,0,0,0.06)",
          border: isOpen ? "1.5px solid #3F8F57" : "1.5px solid transparent",
        }}
      >
        {/* Accordion header — always visible, tappable */}
        <button
          type="button"
          data-ocid={`custombuilder.section.${idx + 1}.toggle`}
          onClick={() => toggleSection(idx)}
          className="w-full flex items-center gap-2.5 px-3 py-2.5 text-left"
          style={{ background: isOpen ? "#F0FDF4" : "white" }}
        >
          <span className="text-base flex-shrink-0">{emoji}</span>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-1.5">
              <p className="font-bold text-xs text-gray-900 leading-none">
                {title}
              </p>
              {badge && (
                <span
                  className="text-[8px] font-bold px-1.5 py-0.5 rounded-full"
                  style={{ background: "#DCFCE7", color: "#166534" }}
                >
                  {badge}
                </span>
              )}
            </div>
            {!isOpen && summaryText && (
              <p
                className="text-[9px] mt-0.5 truncate"
                style={{ color: "#3F8F57" }}
              >
                {summaryText}
              </p>
            )}
          </div>
          <ChevronRight
            size={13}
            className="flex-shrink-0 transition-transform duration-200"
            style={{
              color: isOpen ? "#3F8F57" : "#9CA3AF",
              transform: isOpen ? "rotate(90deg)" : "rotate(0deg)",
            }}
          />
        </button>

        {/* Collapsible content */}
        {isOpen && (
          <div className="px-3 pb-3 pt-1 border-t border-gray-50">
            {children}
          </div>
        )}
      </div>
    );
  };

  // ─── Build summary texts for collapsed headers ────────────────────────────
  const proteinBaseSummary = selProteinBase
    ? (BUILDER_PROTEIN_BASE.find((p) => p.key === selProteinBase)?.name ??
      selProteinBase)
    : undefined;

  const scoopSummary = scoopSelected
    ? (BUILDER_SCOOP_OPTIONS.find((o) => o.value === selScoopCount)?.label ??
      "")
    : undefined;

  const addonsSummary =
    selAddons.length > 0
      ? selAddons
          .map((k) => BUILDER_ADDON_POWDERS.find((a) => a.key === k)?.name ?? k)
          .join(", ")
      : undefined;

  const liquidsSummary =
    selLiquids.length > 0 ? selLiquids.join(", ") : undefined;

  const fruitsSummary = selFruits.length > 0 ? selFruits.join(", ") : undefined;

  const iceSummary = icePreference;

  return (
    <div
      className="w-full h-full flex flex-col"
      style={{ background: "#F5EDD8" }}
    >
      {/* Filter removal toast */}
      <AnimatePresence>
        {filterToast && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.25 }}
            className="absolute top-2 left-3 right-3 z-40 rounded-xl px-3 py-2 shadow-lg"
            style={{ background: "#1F3D2B", border: "1px solid #3F8F57" }}
          >
            <p className="text-[10px] text-green-200 font-semibold leading-snug">
              {filterToast}
            </p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Header */}
      <div
        className="flex-shrink-0 px-4 pt-3 pb-2"
        style={{ background: "#F5EDD8" }}
      >
        <button
          type="button"
          data-ocid="custombuilder.back_button"
          onClick={() => onNavigate("menu")}
          className="flex items-center gap-1 text-gray-500 text-xs mb-1.5"
        >
          <ChevronLeft size={14} /> Back
        </button>
        <h2 className="font-black text-base text-gray-900 leading-tight">
          Create Your Drink
        </h2>
        <p className="text-[10px] text-[#3F8F57] font-semibold mt-0.5">
          Tap a section to expand &amp; customise ✨
        </p>

        {/* Dietary filter chips */}
        <div className="flex gap-1.5 mt-2">
          {[
            {
              label: "🌱 Plant-Based",
              active: filterPlantBased,
              action: () => toggleFilter("plant"),
              ocid: "custombuilder.filter.plant_based",
            },
            {
              label: "🥛 Dairy-Free",
              active: filterDairyFree,
              action: () => toggleFilter("dairy"),
              ocid: "custombuilder.filter.dairy_free",
            },
            {
              label: "🌾 Gluten-Free",
              active: filterGlutenFree,
              action: () => toggleFilter("gluten"),
              ocid: "custombuilder.filter.gluten_free",
            },
          ].map((f) => (
            <button
              key={f.label}
              type="button"
              data-ocid={f.ocid}
              onClick={f.action}
              className="flex-1 py-1 rounded-full text-[8px] font-bold transition-all"
              style={{
                background: f.active ? "#3F8F57" : "white",
                color: f.active ? "white" : "#6B7280",
                border: f.active ? "2px solid #3F8F57" : "2px solid #E5E7EB",
                boxShadow: f.active ? "0 2px 8px rgba(63,143,87,0.3)" : "none",
              }}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Scrollable accordion sections */}
      <div className="flex-1 overflow-y-auto px-3 pb-3 scrollbar-hide space-y-2">
        {/* Section 0: Protein Base */}
        <AccordionSection
          idx={0}
          emoji="🥛"
          title="Protein Base"
          summaryText={proteinBaseSummary}
          badge={selProteinBase ? "1/1" : undefined}
        >
          <div className="grid grid-cols-2 gap-2">
            {BUILDER_PROTEIN_BASE.map((p, i) => {
              const isHidden = blockDairy && p.isDairy;
              if (isHidden) return null;
              const isExtra = !p.isDairy; // Plant protein
              return (
                <OptionCard
                  key={p.key}
                  emoji={p.emoji}
                  name={p.name}
                  subtitle={isExtra ? `${p.subtitle} (+$3)` : p.subtitle}
                  isSelected={selProteinBase === p.key}
                  isDisabled={false}
                  onPress={() => selectProteinBase(p.key)}
                  ocid={`custombuilder.protein_base.item.${i + 1}`}
                  kcal={p.kcal}
                />
              );
            })}
          </div>
        </AccordionSection>

        {/* Section 1: Protein Scoop */}
        <AccordionSection
          idx={1}
          emoji="🥄"
          title="Protein Scoop"
          summaryText={scoopSummary}
          badge={scoopSelected ? "✓" : undefined}
        >
          <div className="grid grid-cols-3 gap-2">
            {BUILDER_SCOOP_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                data-ocid={`custombuilder.scoop.item.${opt.value + 1}`}
                onClick={() => selectScoop(opt.value)}
                className="py-3 rounded-xl text-center border-2 transition-all"
                style={{
                  background:
                    selScoopCount === opt.value && scoopSelected
                      ? "#3F8F57"
                      : "white",
                  borderColor:
                    selScoopCount === opt.value && scoopSelected
                      ? "#3F8F57"
                      : "#E5E7EB",
                  color:
                    selScoopCount === opt.value && scoopSelected
                      ? "white"
                      : "#374151",
                }}
              >
                <div className="text-lg mb-0.5">🥄</div>
                <div className="text-[9px] font-bold leading-tight">
                  {opt.label}
                </div>
                <div
                  className="text-[9px] font-bold mt-1"
                  style={{
                    color:
                      selScoopCount === opt.value && scoopSelected
                        ? "#d1fae5"
                        : "#3F8F57",
                  }}
                >
                  {opt.cost}
                </div>
              </button>
            ))}
          </div>
        </AccordionSection>

        {/* Section 2: Add-On Powders (optional, max 2) */}
        <AccordionSection
          idx={2}
          emoji="✨"
          title="Add-On Powders"
          summaryText={addonsSummary}
          badge={`${selAddons.length}/2`}
        >
          <div className="grid grid-cols-2 gap-2">
            {BUILDER_ADDON_POWDERS.map((a, i) => {
              const isGlutenBlocked = filterGlutenFree && a.isGluten;
              const atLimit =
                selAddons.length >= 2 && !selAddons.includes(a.key);
              return (
                <OptionCard
                  key={a.key}
                  emoji={a.emoji}
                  name={a.name}
                  subtitle={isGlutenBlocked ? "Not GF" : a.subtitle}
                  isSelected={selAddons.includes(a.key)}
                  isDisabled={isGlutenBlocked || atLimit}
                  onPress={() => toggleAddon(a.key)}
                  ocid={`custombuilder.addon.item.${i + 1}`}
                  kcal={a.kcal}
                />
              );
            })}
          </div>
        </AccordionSection>

        {/* Section 3: Liquids (max 2) */}
        <AccordionSection
          idx={3}
          emoji="💧"
          title="Liquids"
          summaryText={liquidsSummary}
          badge={`${selLiquids.length}/2`}
        >
          <div className="grid grid-cols-2 gap-2">
            {BUILDER_LIQUIDS_NEW.map((l, i) => {
              const isDairyBlocked = blockDairy && l.isDairy;
              if (isDairyBlocked) return null;
              const atLimit =
                selLiquids.length >= 2 && !selLiquids.includes(l.key);
              return (
                <OptionCard
                  key={l.key}
                  emoji={l.emoji}
                  name={l.name}
                  subtitle={
                    l.key === "Almond Milk"
                      ? "Light plant-based +$2"
                      : l.subtitle
                  }
                  isSelected={selLiquids.includes(l.key)}
                  isDisabled={atLimit}
                  onPress={() => toggleLiquid(l.key)}
                  ocid={`custombuilder.liquid.item.${i + 1}`}
                  kcal={l.kcal}
                />
              );
            })}
          </div>
        </AccordionSection>

        {/* Section 4: Fruits / Solids (max 3, Mixed Berries exclusive) */}
        <AccordionSection
          idx={4}
          emoji="🍓"
          title="Fruits / Solids"
          summaryText={fruitsSummary}
          badge={`${selFruits.length}/3`}
        >
          <p className="text-[8px] text-gray-400 mb-2">
            Mixed Berries is exclusive — selecting it replaces other fruits
          </p>
          <div className="grid grid-cols-2 gap-2">
            {BUILDER_FRUITS_NEW.map((f, i) => {
              const mixedBerriesLock =
                selFruits.includes("Mixed Berries") &&
                f.key !== "Mixed Berries";
              const atLimit =
                selFruits.length >= 3 && !selFruits.includes(f.key);
              const isDisabled =
                mixedBerriesLock || (atLimit && !selFruits.includes(f.key));
              const isExotic = EXOTIC_FRUITS.includes(f.key);
              return (
                <OptionCard
                  key={f.key}
                  emoji={f.emoji}
                  name={f.name}
                  subtitle={isExotic ? `${f.subtitle} (+$2)` : f.subtitle}
                  isSelected={selFruits.includes(f.key)}
                  isDisabled={isDisabled}
                  onPress={() => toggleFruit(f.key)}
                  ocid={`custombuilder.fruit.item.${i + 1}`}
                  kcal={f.kcal}
                />
              );
            })}
          </div>
        </AccordionSection>

        {/* Section 5: Ice Preference */}
        <AccordionSection
          idx={5}
          emoji="🧊"
          title="Ice Preference"
          summaryText={iceSummary}
        >
          <div className="flex gap-2">
            {(["Ice", "No Ice"] as const).map((opt) => (
              <button
                key={opt}
                type="button"
                data-ocid={`custombuilder.ice.${opt.toLowerCase().replace(" ", "_")}_button`}
                onClick={() => setIcePreference(opt)}
                className="flex-1 py-3 rounded-2xl text-xs font-bold transition-all"
                style={{
                  background: icePreference === opt ? "#3F8F57" : "white",
                  color: icePreference === opt ? "white" : "#6B7280",
                  border:
                    icePreference === opt
                      ? "2px solid #3F8F57"
                      : "2px solid #E5E7EB",
                }}
              >
                {opt === "Ice" ? "🧊 Ice" : "🌡️ No Ice"}
              </button>
            ))}
          </div>
        </AccordionSection>

        <div className="h-1" />
      </div>

      {/* Fixed bottom summary bar */}
      <div
        data-ocid="custombuilder.preview_bar"
        className="flex-shrink-0 px-3 pt-2.5 pb-3"
        style={{
          background: "white",
          boxShadow: "0 -4px 20px rgba(0,0,0,0.1)",
        }}
      >
        {/* Selected items chips */}
        <div className="mb-1.5">
          <p
            className="text-[8px] font-semibold uppercase tracking-wide mb-1"
            style={{ color: "#9CA3AF" }}
          >
            Selected:
          </p>
          <div className="flex flex-wrap gap-1">
            {previewChips.length > 0 ? (
              previewChips.map((chip) => (
                <span
                  key={chip}
                  className="rounded-full px-2 py-0.5 text-[8px] font-semibold"
                  style={{
                    background: "rgba(63,143,87,0.12)",
                    color: "#3F8F57",
                  }}
                >
                  {chip}
                </span>
              ))
            ) : (
              <span className="text-[9px]" style={{ color: "#9CA3AF" }}>
                No items selected yet
              </span>
            )}
          </div>
        </div>

        {/* Nutrition line */}
        <p
          className="text-[9px] font-medium mb-1.5"
          style={{ color: "#6B7280" }}
        >
          {liveKcal > 0
            ? `${liveKcal} kcal | P ${liveProtein}g | C ${liveCarbs}g | F ${liveFat}g`
            : "Nutrition will appear as you select ingredients"}
        </p>

        {/* Pricing breakdown + Add to Cart */}
        <div className="flex items-center gap-2">
          <div className="flex-1">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-[9px] text-gray-400">Base: $10</span>
              {addonsCharge > 0 && (
                <span className="text-[9px]" style={{ color: "#3F8F57" }}>
                  + Add-ons: +${addonsCharge}
                </span>
              )}
              {scoopCharge > 0 && (
                <span className="text-[9px]" style={{ color: "#3F8F57" }}>
                  + Scoop: +${scoopCharge}
                </span>
              )}
            </div>
            <p
              className="font-black text-lg leading-none mt-0.5"
              style={{ color: "#1F3D2B" }}
            >
              Total: ${livePrice}
            </p>
          </div>
          <button
            type="button"
            data-ocid="custombuilder.add_to_cart_button"
            disabled={!canAddToCart}
            onClick={handleAddToCart}
            className="py-3 px-4 rounded-2xl font-bold text-sm transition-all flex-shrink-0"
            style={{
              background: canAddToCart ? "#3F8F57" : "#E5E7EB",
              color: canAddToCart ? "white" : "#9CA3AF",
              cursor: canAddToCart ? "pointer" : "not-allowed",
              minWidth: "110px",
            }}
          >
            {canAddToCart
              ? "✨ Add to Cart"
              : !selProteinBase
                ? "Pick protein"
                : selLiquids.length === 0
                  ? "Pick a liquid"
                  : "Complete blend"}
          </button>
        </div>
      </div>
    </div>
  );
}
// ─── Order Confirmed Screen ───────────────────────────────────────────────────
function OrderConfirmedScreen({
  order,
  onNavigate,
}: {
  order: ScheduledOrder;
  onNavigate: (s: Screen) => void;
}) {
  const drinkNames = order.cart
    .map((ci) => {
      const d = drinks.find((x) => x.id === ci.drinkId);
      return d ? (ci.qty > 1 ? `${d.name} ×${ci.qty}` : d.name) : null;
    })
    .filter(Boolean)
    .join(", ");

  return (
    <div
      className="w-full h-full flex flex-col items-center justify-center px-6"
      style={{ background: "#F5EDD8" }}
    >
      {/* Checkmark */}
      <motion.div
        initial={{ scale: 0, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: "spring", damping: 18, stiffness: 260 }}
        className="w-20 h-20 rounded-full flex items-center justify-center mb-5"
        style={{ background: "#3F8F57" }}
      >
        <Check size={40} className="text-white" />
      </motion.div>

      {/* Heading */}
      <motion.h2
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.15 }}
        className="font-black text-2xl text-gray-900 mb-1 text-center"
      >
        Order Confirmed!
      </motion.h2>

      {/* Order number */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.25 }}
        className="rounded-2xl px-4 py-3 mb-4 w-full text-center"
        style={{
          background: "white",
          boxShadow: "0 2px 12px rgba(0,0,0,0.07)",
        }}
      >
        <p className="text-[9px] font-semibold text-gray-400 uppercase tracking-wide mb-0.5">
          Order Number
        </p>
        <p
          className="font-black text-lg tracking-wide"
          style={{ color: "#3F8F57" }}
          data-ocid="orderconfirmed.order_number"
        >
          #{order.orderNumber ?? "—"}
        </p>
        <p className="text-[10px] text-gray-400 mt-1">
          Keep this for tracking &amp; proof of purchase
        </p>
      </motion.div>

      {/* Details card */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.35 }}
        className="rounded-2xl px-4 py-3 mb-5 w-full space-y-2"
        style={{
          background: "white",
          boxShadow: "0 2px 12px rgba(0,0,0,0.07)",
        }}
      >
        <div className="flex items-start gap-2">
          <CalendarDays
            size={13}
            className="text-[#3F8F57] flex-shrink-0 mt-0.5"
          />
          <div>
            <p className="text-[9px] font-semibold text-gray-400 uppercase tracking-wide">
              Pickup
            </p>
            <p className="text-[11px] font-bold text-gray-900">
              {formatScheduledTime(order.scheduledTime)}
            </p>
          </div>
        </div>
        <div className="border-t border-gray-50 pt-2 flex items-start gap-2">
          <span className="text-base flex-shrink-0">🥤</span>
          <div>
            <p className="text-[9px] font-semibold text-gray-400 uppercase tracking-wide">
              Your Order
            </p>
            <p className="text-[11px] font-semibold text-gray-900 leading-snug">
              {drinkNames}
            </p>
          </div>
        </div>
      </motion.div>

      {/* Confirm button */}
      <motion.button
        type="button"
        data-ocid="orderconfirmed.confirm_button"
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.45 }}
        onClick={() => onNavigate("menu")}
        className="w-full py-4 rounded-2xl font-bold text-sm text-white active:scale-95 transition-transform"
        style={{ background: "#3F8F57" }}
      >
        ✓ Confirm — Back to Menu
      </motion.button>

      <p className="text-[10px] text-gray-400 mt-3 text-center leading-relaxed">
        You'll receive reminders before your scheduled pickup time
      </p>
    </div>
  );
}

// ─── Blend Now Confirm Modal ──────────────────────────────────────────────────
function BlendNowConfirmModal({
  order,
  onConfirm,
  onCancel,
}: {
  order: ScheduledOrder;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const drinkNames = order.cart
    .map((ci) => {
      const d = drinks.find((x) => x.id === ci.drinkId);
      return d ? d.name : null;
    })
    .filter(Boolean)
    .join(", ");

  return (
    <motion.div
      className="absolute inset-0 z-50 flex items-center justify-center"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
    >
      <div
        className="absolute inset-0 bg-black/50"
        onClick={onCancel}
        role="button"
        tabIndex={-1}
        aria-label="Cancel"
        onKeyDown={(e) => e.key === "Escape" && onCancel()}
      />
      <motion.div
        data-ocid="scheduled.blenднow_confirm.dialog"
        className="relative bg-white rounded-3xl mx-4 p-5 w-full max-w-xs shadow-2xl"
        initial={{ scale: 0.9, opacity: 0, y: 16 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        exit={{ scale: 0.9, opacity: 0, y: 16 }}
        transition={{ type: "spring", damping: 22, stiffness: 280 }}
      >
        {/* Icon */}
        <div
          className="w-12 h-12 rounded-2xl flex items-center justify-center mx-auto mb-3"
          style={{ background: "#DCFCE7" }}
        >
          <Blend size={22} className="text-[#3F8F57]" />
        </div>
        <h3 className="font-black text-base text-gray-900 text-center mb-1">
          Start Blending Now?
        </h3>
        <p className="text-[11px] text-gray-500 text-center mb-1 leading-relaxed">
          {drinkNames}
        </p>
        {order.orderNumber && (
          <p
            className="text-[10px] font-semibold text-center mb-4"
            style={{ color: "#3F8F57" }}
          >
            #{order.orderNumber}
          </p>
        )}
        <div className="flex gap-2">
          <button
            type="button"
            data-ocid="scheduled.blenднow_confirm.cancel_button"
            onClick={onCancel}
            className="flex-1 py-3 rounded-2xl text-sm font-bold border-2 border-gray-200 text-gray-600 active:scale-95 transition-transform"
          >
            Cancel
          </button>
          <button
            type="button"
            data-ocid="scheduled.blenднow_confirm.start_button"
            onClick={onConfirm}
            className="flex-1 py-3 rounded-2xl text-sm font-bold text-white active:scale-95 transition-transform"
            style={{ background: "#3F8F57" }}
          >
            🥤 Start Blending
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}

// ─── Order History Screen ─────────────────────────────────────────────────────
function OrderHistoryScreen({
  onNavigate,
  currentUser,
}: {
  onNavigate: (s: Screen) => void;
  currentUser: CurrentUser | null;
}) {
  const [orders, setOrders] = useState<ScheduledOrder[]>([]);
  const [selectedOrder, setSelectedOrder] = useState<ScheduledOrder | null>(
    null,
  );

  useEffect(() => {
    const all = loadScheduledOrders();
    const completed = currentUser
      ? all.filter(
          (o) =>
            o.memberEmail === currentUser.email && o.status === "completed",
        )
      : [];
    setOrders(completed);
  }, [currentUser]);

  return (
    <div
      className="w-full h-full flex flex-col"
      style={{ background: "#F5EDD8" }}
    >
      <SettingsHeader title="ORDER HISTORY" onBack={() => onNavigate("menu")} />

      <div className="flex-1 overflow-y-auto px-3 py-3 scrollbar-hide">
        {orders.length === 0 ? (
          <div
            data-ocid="orderhistory.empty_state"
            className="flex flex-col items-center justify-center h-full text-center px-6 py-12"
          >
            <div
              className="w-14 h-14 rounded-2xl flex items-center justify-center mb-4"
              style={{ background: "#DCFCE7" }}
            >
              <span className="text-2xl">📋</span>
            </div>
            <p className="font-bold text-sm text-gray-800 mb-1">
              No order history yet
            </p>
            <p className="text-[11px] text-gray-400 leading-relaxed">
              Your completed orders will appear here
            </p>
            <button
              type="button"
              data-ocid="orderhistory.browse_menu_button"
              onClick={() => onNavigate("menu")}
              className="mt-5 px-6 py-2.5 rounded-2xl bg-[#3F8F57] text-white text-xs font-bold active:scale-95 transition-transform"
            >
              Browse Menu
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            <p className="text-[9px] text-gray-400 font-medium uppercase tracking-wide mb-1">
              Tap an order to view full details
            </p>
            {orders.map((order, idx) => {
              const drinkNames = order.cart
                .map((ci) => {
                  const d = drinks.find((x) => x.id === ci.drinkId);
                  return d
                    ? ci.qty > 1
                      ? `${d.name} ×${ci.qty}`
                      : d.name
                    : null;
                })
                .filter(Boolean)
                .join(", ");

              return (
                <button
                  key={order.id}
                  type="button"
                  data-ocid={`orderhistory.item.${idx + 1}`}
                  className="w-full bg-white rounded-2xl shadow-sm overflow-hidden text-left active:scale-[0.99] transition-transform"
                  onClick={() => setSelectedOrder(order)}
                >
                  <div className="px-3 py-3 flex items-center gap-2">
                    <div
                      className="w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0"
                      style={{ background: "#DCFCE7" }}
                    >
                      <Check size={14} className="text-[#3F8F57]" />
                    </div>
                    <div className="flex-1 min-w-0">
                      {order.orderNumber && (
                        <p
                          className="text-[8px] font-bold tracking-wide mb-0.5"
                          style={{ color: "#3F8F57" }}
                        >
                          #{order.orderNumber}
                        </p>
                      )}
                      <p className="text-[10px] font-bold text-gray-900 truncate">
                        {drinkNames}
                      </p>
                      <p className="text-[9px] text-gray-400 mt-0.5">
                        Scheduled for {formatScheduledTime(order.scheduledTime)}
                      </p>
                      {order.completionTime && (
                        <p className="text-[9px] text-[#3F8F57] mt-0.5">
                          Completed {formatScheduledTime(order.completionTime)}
                        </p>
                      )}
                    </div>
                    <span
                      className="text-[8px] font-bold px-2 py-0.5 rounded-full flex-shrink-0"
                      style={{ background: "#DCFCE7", color: "#166534" }}
                    >
                      Completed
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Order Detail Bottom Sheet */}
      <AnimatePresence>
        {selectedOrder && (
          <motion.div
            className="absolute inset-0 z-50 flex flex-col justify-end"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <div
              className="absolute inset-0 bg-black/50"
              onClick={() => setSelectedOrder(null)}
              role="button"
              tabIndex={-1}
              aria-label="Close"
              onKeyDown={(e) => e.key === "Escape" && setSelectedOrder(null)}
            />
            <motion.div
              data-ocid="orderhistory.detail.dialog"
              className="relative bg-white rounded-t-3xl overflow-hidden"
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", damping: 28, stiffness: 300 }}
            >
              <div className="flex justify-center pt-3 pb-1">
                <div className="w-10 h-1 bg-gray-200 rounded-full" />
              </div>
              <div className="overflow-y-auto max-h-[75vh] px-4 pb-6">
                {/* Header */}
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <h3 className="font-black text-base text-gray-900">
                      Order Detail
                    </h3>
                    {selectedOrder.orderNumber && (
                      <p
                        className="text-[11px] font-bold mt-0.5"
                        style={{ color: "#3F8F57" }}
                      >
                        #{selectedOrder.orderNumber}
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    data-ocid="orderhistory.detail.close_button"
                    onClick={() => setSelectedOrder(null)}
                    className="p-1.5 rounded-full bg-gray-100"
                  >
                    <X size={14} className="text-gray-500" />
                  </button>
                </div>

                {/* Completed badge */}
                <span
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full mb-4 text-[10px] font-bold"
                  style={{ background: "#DCFCE7", color: "#166534" }}
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-[#3F8F57] inline-block" />
                  Completed
                </span>

                {/* Time info */}
                <div className="space-y-2 mb-4">
                  <div className="bg-gray-50 rounded-xl p-2.5">
                    <p className="text-[9px] font-semibold text-gray-400 uppercase tracking-wide">
                      Scheduled for
                    </p>
                    <p className="text-[11px] font-bold text-gray-900">
                      {formatScheduledTime(selectedOrder.scheduledTime)}
                    </p>
                  </div>
                  {selectedOrder.completionTime && (
                    <div className="bg-green-50 rounded-xl p-2.5">
                      <p className="text-[9px] font-semibold text-green-600 uppercase tracking-wide">
                        Completed at
                      </p>
                      <p className="text-[11px] font-bold text-[#166534]">
                        {formatScheduledTime(selectedOrder.completionTime)}
                      </p>
                    </div>
                  )}
                </div>

                {/* Drinks */}
                <p className="text-[9px] text-gray-400 font-semibold uppercase tracking-wide mb-2">
                  Drinks
                </p>
                <div className="space-y-2">
                  {selectedOrder.cart.map((ci) => {
                    const d = drinks.find((x) => x.id === ci.drinkId);
                    if (!d) return null;
                    return (
                      <div
                        key={String(ci.drinkId)}
                        className="bg-gray-50 rounded-xl p-2.5"
                      >
                        <div className="flex items-center gap-3 mb-2">
                          <div className="w-10 h-10 rounded-lg overflow-hidden flex-shrink-0">
                            <DrinkImage
                              id={d.id}
                              alt={d.name}
                              className="w-full h-full"
                            />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="font-bold text-[10px] text-gray-900 truncate">
                              {d.name} ×{ci.qty}
                            </p>
                            <p className="text-[9px] text-gray-400">
                              {d.kcal} kcal ·{" "}
                              {ci.scoopSelection === 0
                                ? "No Extra Scoop"
                                : ci.scoopSelection === 1
                                  ? "+1 Scoop (+$5)"
                                  : "+2 Scoops (+$10)"}
                            </p>
                          </div>
                        </div>
                        {/* Ingredients */}
                        <div className="flex flex-wrap gap-1">
                          {d.ingredients.map((ing) => (
                            <span
                              key={ing.name}
                              className="text-[8px] bg-amber-50 text-amber-700 px-1.5 py-0.5 rounded-full"
                            >
                              {ing.name}
                            </span>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function ScheduledOrdersScreen({
  onNavigate,
  currentUser,
  onBlendNow,
  customDrinks,
}: {
  onNavigate: (s: Screen) => void;
  currentUser: CurrentUser | null;
  onBlendNow: (order: ScheduledOrder) => void;
  customDrinks: CustomDrink[];
}) {
  const [orders, setOrders] = useState<ScheduledOrder[]>(() => {
    const all = loadScheduledOrders();
    return currentUser
      ? all.filter(
          (o) =>
            o.memberEmail === currentUser.email &&
            (o.status === "scheduled" ||
              o.status === "scheduled_paid" ||
              o.status === "confirmed"),
        )
      : [];
  });
  const [now, setNow] = useState(Date.now());
  const [selectedOrder, setSelectedOrder] = useState<ScheduledOrder | null>(
    null,
  );
  const [showReschedule, setShowReschedule] = useState<ScheduledOrder | null>(
    null,
  );
  const [blendNowConfirmOrder, setBlendNowConfirmOrder] =
    useState<ScheduledOrder | null>(null);
  const [rescheduleToast, setRescheduleToast] = useState<string | null>(null);

  // Local dispensing state — shows SuccessPopup directly on this screen
  const [blendNowSuccessCart, setBlendNowSuccessCart] = useState<
    CartItem[] | null
  >(null);
  const [blendNowSuccessOrderId, setBlendNowSuccessOrderId] = useState<
    string | undefined
  >(undefined);

  const refreshOrders = () => {
    const all = loadScheduledOrders();
    const mine = currentUser
      ? all.filter(
          (o) =>
            o.memberEmail === currentUser.email &&
            (o.status === "scheduled" ||
              o.status === "scheduled_paid" ||
              o.status === "confirmed"),
        )
      : [];
    setOrders(mine);
  };

  useEffect(() => {
    const doRefresh = () => {
      const all = loadScheduledOrders();
      const mine = currentUser
        ? all.filter(
            (o) =>
              o.memberEmail === currentUser.email &&
              (o.status === "scheduled" ||
                o.status === "scheduled_paid" ||
                o.status === "confirmed"),
          )
        : [];
      setOrders(mine);
    };
    doRefresh();
    const t = setInterval(() => {
      setNow(Date.now());
      doRefresh();
    }, 10000);
    return () => clearInterval(t);
  }, [currentUser]);

  const handleCancel = (id: string) => {
    updateOrderStatus(id, "cancelled");
    setOrders((prev) => prev.filter((o) => o.id !== id));
    setSelectedOrder(null);
  };

  const handleBlendNowConfirm = () => {
    if (!blendNowConfirmOrder) return;
    const order = blendNowConfirmOrder;
    setBlendNowConfirmOrder(null);
    setSelectedOrder(null);

    if (order.status === "scheduled_paid" || order.status === "confirmed") {
      // Already paid — show dispensing animation directly on this screen
      updateOrderStatus(order.id, "confirmed");
      localStorage.removeItem(`${LS_REMINDER_PREFIX}1hr_${order.id}`);
      localStorage.removeItem(`${LS_REMINDER_PREFIX}15min_${order.id}`);
      localStorage.removeItem(`${LS_REMINDER_PREFIX}attime_${order.id}`);
      localStorage.removeItem(`${LS_PROXIMITY_PREFIX}${order.id}`);
      setBlendNowSuccessOrderId(order.id);
      setBlendNowSuccessCart(order.cart);
    } else {
      // Not yet paid — route through Checkout (Blend Now mode)
      onBlendNow(order);
    }
  };

  const handleReschedule = (iso: string) => {
    if (!showReschedule) return;
    updateOrderScheduledTime(showReschedule.id, iso);
    const newTime = formatScheduledTime(iso);
    setRescheduleToast(`Pickup time updated to ${newTime}`);
    setTimeout(() => setRescheduleToast(null), 3500);
    setShowReschedule(null);
    setSelectedOrder(null);
    refreshOrders();
  };

  return (
    <div
      className="w-full h-full flex flex-col"
      style={{ background: "#F5EDD8" }}
    >
      <SettingsHeader
        title="MY SCHEDULED ORDERS"
        onBack={() => onNavigate("menu")}
      />

      {/* Reschedule toast */}
      <AnimatePresence>
        {rescheduleToast && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="absolute top-16 left-3 right-3 z-50 rounded-xl px-3 py-2 shadow-lg"
            style={{ background: "#1F3D2B", border: "1px solid #3F8F57" }}
          >
            <p className="text-[10px] text-green-200 font-semibold leading-snug text-center">
              ✓ {rescheduleToast}
            </p>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="flex-1 overflow-y-auto px-3 py-3 scrollbar-hide">
        {orders.length === 0 ? (
          <div
            data-ocid="scheduled.empty_state"
            className="flex flex-col items-center justify-center h-full text-center px-6 py-12"
          >
            <div
              className="w-14 h-14 rounded-2xl flex items-center justify-center mb-4"
              style={{ background: "#DCFCE7" }}
            >
              <CalendarDays size={26} className="text-[#3F8F57]" />
            </div>
            <p className="font-bold text-sm text-gray-800 mb-1">
              No upcoming scheduled orders
            </p>
            <p className="text-[11px] text-gray-400 leading-relaxed">
              Schedule a drink at checkout to see it here
            </p>
            <button
              type="button"
              data-ocid="scheduled.go_to_menu_button"
              onClick={() => onNavigate("menu")}
              className="mt-5 px-6 py-2.5 rounded-2xl bg-[#3F8F57] text-white text-xs font-bold active:scale-95 transition-transform"
            >
              Browse Menu
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            <p className="text-[9px] text-gray-400 font-medium uppercase tracking-wide mb-1">
              Tap any order to view details &amp; start blending
            </p>
            {orders.map((order, idx) => {
              const drinksList = order.cart
                .map((ci) => {
                  const d = drinks.find((x) => x.id === ci.drinkId);
                  return d ? { name: d.name, qty: ci.qty } : null;
                })
                .filter(Boolean) as { name: string; qty: number }[];

              const countdown = getCountdown(order.scheduledTime);
              const msUntil = new Date(order.scheduledTime).getTime() - now;
              const isPast = msUntil < 0;
              const isProximityTriggered = !!localStorage.getItem(
                `${LS_PROXIMITY_PREFIX}${order.id}`,
              );

              return (
                <button
                  key={order.id}
                  type="button"
                  data-ocid={`scheduled.item.${idx + 1}`}
                  className="w-full bg-white rounded-2xl shadow-card overflow-hidden text-left active:scale-[0.99] transition-transform"
                  onClick={() => setSelectedOrder(order)}
                >
                  {/* Card header */}
                  <div className="px-3 py-2.5 flex items-center gap-2 border-b border-gray-50">
                    <div
                      className="w-7 h-7 rounded-xl flex items-center justify-center flex-shrink-0"
                      style={{ background: "#DCFCE7" }}
                    >
                      <CalendarDays size={13} className="text-[#3F8F57]" />
                    </div>
                    <div className="flex-1 min-w-0">
                      {order.orderNumber && (
                        <p
                          className="text-[8px] font-bold tracking-wide"
                          style={{ color: "#3F8F57" }}
                        >
                          #{order.orderNumber}
                        </p>
                      )}
                      <p className="text-[10px] font-black text-gray-900">
                        {formatScheduledTime(order.scheduledTime)}
                      </p>
                    </div>
                    <span
                      className="text-[8px] font-bold px-2 py-0.5 rounded-full flex-shrink-0"
                      style={{
                        background:
                          order.status === "confirmed"
                            ? "#DCFCE7"
                            : order.status === "scheduled_paid"
                              ? "#D1FAE5"
                              : "#FEF3C7",
                        color:
                          order.status === "confirmed"
                            ? "#166534"
                            : order.status === "scheduled_paid"
                              ? "#065F46"
                              : "#92400E",
                      }}
                    >
                      {order.status === "confirmed"
                        ? "Confirmed"
                        : order.status === "scheduled_paid"
                          ? "Scheduled & Paid"
                          : "Scheduled"}
                    </span>
                  </div>

                  {/* Proximity auto-start badge */}
                  {isProximityTriggered && (
                    <div className="px-3 pb-1 pt-0">
                      <span
                        data-ocid={`scheduled.proximity_badge.${idx + 1}`}
                        className="text-[8px] font-semibold italic px-2 py-0.5 rounded-full inline-flex items-center gap-1"
                        style={{ background: "#DCFCE7", color: "#166534" }}
                      >
                        📍 Auto-started via proximity
                      </span>
                    </div>
                  )}

                  {/* Drinks list */}
                  <div className="px-3 py-2 space-y-1.5">
                    {drinksList.map((item) => (
                      <div key={item.name} className="scheduled-item">
                        <span className="scheduled-item-name text-[10px]">
                          {item.name}
                        </span>
                        <span className="scheduled-item-qty text-[10px]">
                          ×{item.qty}
                        </span>
                      </div>
                    ))}
                  </div>

                  {/* Footer */}
                  <div className="px-3 pb-3">
                    {/* Countdown row */}
                    <div
                      className="flex items-center gap-1 px-2 py-1.5 rounded-xl mb-1.5"
                      style={{ background: isPast ? "#FEE2E2" : "#DCFCE7" }}
                    >
                      <Clock
                        size={10}
                        className={isPast ? "text-red-500" : "text-[#3F8F57]"}
                      />
                      <span
                        className="text-[9px] font-bold"
                        style={{ color: isPast ? "#DC2626" : "#166534" }}
                      >
                        {isPast ? "Overdue" : `In ${countdown}`}
                      </span>
                    </div>
                    {/* Quick action buttons */}
                    <div className="grid grid-cols-3 gap-1.5">
                      <div
                        className="py-1.5 rounded-xl text-[9px] font-bold text-center"
                        style={{ background: "#3F8F57", color: "white" }}
                      >
                        <Blend size={9} className="inline mr-0.5" />
                        Blend
                      </div>
                      <div
                        className="py-1.5 rounded-xl text-[9px] font-bold text-center border"
                        style={{
                          borderColor: "#FED7AA",
                          color: "#D97706",
                          background: "#FFF7ED",
                        }}
                      >
                        Reschedule
                      </div>
                      <div
                        className="py-1.5 rounded-xl text-[9px] font-bold text-center border"
                        style={{
                          borderColor: "#FECACA",
                          color: "#EF4444",
                          background: "#FEF2F2",
                        }}
                      >
                        Cancel
                      </div>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Order Detail Bottom Sheet */}
      <AnimatePresence>
        {selectedOrder && !showReschedule && !blendNowConfirmOrder && (
          <motion.div
            className="absolute inset-0 z-50 flex flex-col justify-end"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <div
              className="absolute inset-0 bg-black/50"
              onClick={() => setSelectedOrder(null)}
              role="button"
              tabIndex={-1}
              aria-label="Close"
              onKeyDown={(e) => e.key === "Escape" && setSelectedOrder(null)}
            />
            <motion.div
              data-ocid="scheduled.order_detail.dialog"
              className="relative bg-white rounded-t-3xl overflow-hidden"
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", damping: 28, stiffness: 300 }}
            >
              <div className="flex justify-center pt-3 pb-1">
                <div className="w-10 h-1 bg-gray-200 rounded-full" />
              </div>

              <div className="overflow-y-auto max-h-[70vh] px-4 pb-5">
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <h3 className="font-black text-base text-gray-900">
                      Order Details
                    </h3>
                    {selectedOrder.orderNumber && (
                      <p
                        className="text-[10px] font-bold mt-0.5"
                        style={{ color: "#3F8F57" }}
                      >
                        #{selectedOrder.orderNumber}
                      </p>
                    )}
                    <p className="text-[10px] text-gray-400">
                      {formatScheduledTime(selectedOrder.scheduledTime)}
                    </p>
                  </div>
                  <button
                    type="button"
                    data-ocid="scheduled.order_detail.close_button"
                    onClick={() => setSelectedOrder(null)}
                    className="p-1.5 rounded-full bg-gray-100"
                  >
                    <X size={14} className="text-gray-500" />
                  </button>
                </div>

                {/* Status badge */}
                <div
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full mb-4 text-[10px] font-bold"
                  style={{
                    background:
                      selectedOrder.status === "confirmed"
                        ? "#DCFCE7"
                        : selectedOrder.status === "scheduled_paid"
                          ? "#D1FAE5"
                          : "#FEF3C7",
                    color:
                      selectedOrder.status === "confirmed"
                        ? "#166534"
                        : selectedOrder.status === "scheduled_paid"
                          ? "#065F46"
                          : "#92400E",
                  }}
                >
                  <span
                    className="w-1.5 h-1.5 rounded-full inline-block"
                    style={{
                      background:
                        selectedOrder.status === "confirmed" ||
                        selectedOrder.status === "scheduled_paid"
                          ? "#3F8F57"
                          : "#D97706",
                    }}
                  />
                  {selectedOrder.status === "confirmed"
                    ? "Confirmed"
                    : selectedOrder.status === "scheduled_paid"
                      ? "Scheduled & Paid"
                      : "Scheduled"}
                </div>

                {/* Drinks */}
                <p className="text-[9px] text-gray-400 font-semibold uppercase tracking-wide mb-2">
                  Drinks
                </p>
                <div className="space-y-2 mb-4">
                  {selectedOrder.cart.map((ci) => {
                    const d = drinks.find((x) => x.id === ci.drinkId);
                    if (!d) return null;
                    return (
                      <div
                        key={String(ci.drinkId)}
                        className="flex items-center gap-3 bg-gray-50 rounded-xl p-2.5"
                      >
                        <div className="w-10 h-10 rounded-lg overflow-hidden flex-shrink-0">
                          <DrinkImage
                            id={d.id}
                            alt={d.name}
                            className="w-full h-full"
                          />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-bold text-[10px] text-gray-900 truncate">
                            {d.name}
                          </p>
                          <p className="text-[9px] text-gray-400">
                            {d.kcal} kcal · ×{ci.qty}
                          </p>
                        </div>
                        <span className="font-bold text-[11px] text-[#3F8F57]">
                          $
                          {(
                            (d.price + SCOOP_PRICES[ci.scoopSelection]) *
                            ci.qty
                          ).toFixed(2)}
                        </span>
                      </div>
                    );
                  })}
                </div>

                {/* Already paid note */}
                {selectedOrder.status === "scheduled_paid" && (
                  <div
                    className="rounded-xl px-3 py-2 flex gap-2 items-center mb-3"
                    style={{
                      background: "#D1FAE5",
                      border: "1px solid #6EE7B7",
                    }}
                  >
                    <Check size={12} className="text-[#065F46] flex-shrink-0" />
                    <p className="text-[9px] font-semibold text-[#065F46]">
                      Already paid · Blend Now goes directly to preparation
                    </p>
                  </div>
                )}

                {/* Actions */}
                <div className="space-y-2">
                  <button
                    type="button"
                    data-ocid="scheduled.order_detail.start_blending_button"
                    onClick={() => setBlendNowConfirmOrder(selectedOrder)}
                    className="w-full py-3 rounded-2xl font-bold text-sm text-white flex items-center justify-center gap-2 active:scale-95 transition-transform"
                    style={{ background: "#3F8F57" }}
                  >
                    <Blend size={15} />
                    {selectedOrder.status === "scheduled_paid"
                      ? "Blend Now"
                      : "Start Blending Now"}
                  </button>

                  <button
                    type="button"
                    data-ocid="scheduled.order_detail.reschedule_button"
                    onClick={() => setShowReschedule(selectedOrder)}
                    className="w-full py-3 rounded-2xl font-bold text-sm flex items-center justify-center gap-2 active:scale-95 transition-transform border-2"
                    style={{
                      borderColor: "#FED7AA",
                      color: "#D97706",
                      background: "#FFF7ED",
                    }}
                  >
                    <CalendarDays size={15} />
                    Reschedule — Free
                  </button>

                  <button
                    type="button"
                    data-ocid="scheduled.order_detail.cancel_button"
                    onClick={() => handleCancel(selectedOrder.id)}
                    className="w-full py-3 rounded-2xl font-bold text-sm border-2 border-red-200 text-red-500 active:scale-95 transition-transform bg-red-50"
                  >
                    Cancel Order
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Blend Now Confirmation Modal */}
      <AnimatePresence>
        {blendNowConfirmOrder && (
          <BlendNowConfirmModal
            order={blendNowConfirmOrder}
            onConfirm={handleBlendNowConfirm}
            onCancel={() => setBlendNowConfirmOrder(null)}
          />
        )}
      </AnimatePresence>

      {/* Reschedule Calendar */}
      <AnimatePresence>
        {showReschedule && (
          <CalendarPickerModal
            onConfirm={handleReschedule}
            onCancel={() => setShowReschedule(null)}
          />
        )}
      </AnimatePresence>

      {/* Dispensing animation — shown directly on this screen (inside phone frame) */}
      <AnimatePresence>
        {blendNowSuccessCart && (
          <SuccessPopup
            cart={blendNowSuccessCart}
            customDrinks={customDrinks}
            guestMode={false}
            scheduledOrderId={blendNowSuccessOrderId}
            onDone={() => {
              setBlendNowSuccessCart(null);
              setBlendNowSuccessOrderId(undefined);
              refreshOrders();
              onNavigate("menu");
            }}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

// ─── Shared Components ────────────────────────────────────────────────────────
function FruitBanner() {
  return (
    <div className="w-full h-28 overflow-hidden flex-shrink-0">
      <img
        src="/assets/generated/fruit-banner.dim_800x200.png"
        alt="Fruit banner"
        className="w-full h-full object-cover"
      />
    </div>
  );
}

function DrinkBottomSheet({
  drink,
  onClose,
  cart,
  onAddToCart,
}: {
  drink: Drink;
  onClose: () => void;
  cart: CartItem[];
  onAddToCart: (
    drinkId: number,
    scoopSelection: 0 | 1 | 2,
    qty: number,
  ) => void;
}) {
  const [scoop, setScoop] = useState<0 | 1 | 2>(0); // predefined drinks use 3-option scale
  const [qty, setQty] = useState(1);

  const totalInCart = cart.reduce((s, c) => s + c.qty, 0);
  const existing = cart.find(
    (c) => c.drinkId === drink.id && c.scoopSelection === scoop,
  );
  const remaining = 3 - totalInCart;
  const maxQty = Math.max(1, remaining + (existing?.qty ?? 0));
  const canAdd = remaining > 0 || !!existing;
  const scoopCharge = SCOOP_PRICES[scoop];
  const itemTotal = (drink.price + scoopCharge) * qty;

  return (
    <motion.div
      className="absolute inset-0 z-50 flex flex-col justify-end"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
    >
      <div
        className="absolute inset-0 bg-black/50"
        onClick={onClose}
        onKeyDown={(e) => e.key === "Escape" && onClose()}
        role="button"
        tabIndex={-1}
        aria-label="Close"
      />
      <motion.div
        className="relative bg-white rounded-t-3xl overflow-hidden"
        initial={{ y: "100%" }}
        animate={{ y: 0 }}
        exit={{ y: "100%" }}
        transition={{ type: "spring", damping: 28, stiffness: 300 }}
      >
        {/* Drag handle */}
        <div className="flex justify-center pt-3 pb-1">
          <div className="w-10 h-1 bg-gray-200 rounded-full" />
        </div>
        <div className="overflow-y-auto max-h-[520px] px-4 pb-4">
          {/* Drink image */}
          <div className="w-full h-36 rounded-2xl overflow-hidden mb-3">
            <DrinkImage
              id={drink.id}
              alt={drink.name}
              className="w-full h-full"
              isCustom={typeof drink.id === "string"}
            />
          </div>
          {/* Name + category */}
          <div className="flex items-center gap-2 mb-1">
            <h3 className="font-bold text-base text-gray-900 flex-1">
              {drink.name}
            </h3>
            <span className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded-full font-medium">
              {drink.category}
            </span>
          </div>
          <p className="text-xs text-gray-500 mb-3 leading-relaxed">
            {drink.description}
          </p>
          {/* Macros row */}
          <div className="grid grid-cols-4 gap-1 mb-3">
            {[
              { label: "Kcal", val: drink.kcal, unit: "" },
              { label: "Protein", val: drink.protein, unit: "g" },
              { label: "Carbs", val: drink.carbs, unit: "g" },
              { label: "Fats", val: drink.fats, unit: "g" },
            ].map((m) => (
              <div
                key={m.label}
                className="bg-gray-50 rounded-xl p-2 text-center"
              >
                <div className="font-bold text-sm text-gray-900">
                  {m.val}
                  {m.unit}
                </div>
                <div className="text-xs text-gray-400">{m.label}</div>
              </div>
            ))}
          </div>
          {/* Ingredients */}
          <div className="mb-3">
            <p className="text-xs font-semibold text-gray-700 mb-1">
              Ingredients
            </p>
            <div className="flex flex-wrap gap-1">
              {drink.ingredients.map((ing) => (
                <span
                  key={ing.name}
                  className="text-xs bg-amber-50 text-amber-700 px-2 py-0.5 rounded-full border border-amber-100"
                >
                  {ing.name} <span className="opacity-60">{ing.qty}</span>
                </span>
              ))}
            </div>
          </div>
          {/* Protein Scoop */}
          <div className="mb-3">
            <div className="flex items-center justify-between mb-2">
              <div>
                <p className="text-xs font-semibold text-gray-700">
                  Protein Scoop
                </p>
                <p className="text-[9px] text-gray-400">Extra protein boost</p>
              </div>
              <span className="text-xs font-bold text-[#3F8F57]">
                Total: ${itemTotal.toFixed(2)}
              </span>
            </div>
            <div className="flex gap-1.5">
              {SCOOP_OPTIONS.map((opt) => (
                <button
                  type="button"
                  key={opt.value}
                  data-ocid={`menu.scoop_${opt.value}`}
                  onClick={() => setScoop(opt.value)}
                  className={`flex-1 py-2 rounded-xl text-center border-2 transition-all ${
                    scoop === opt.value
                      ? "bg-[#3F8F57] border-[#3F8F57] text-white"
                      : "bg-white border-gray-200 text-gray-700"
                  }`}
                >
                  <div className="text-base mb-0.5">🥄</div>
                  <div className="text-[9px] font-bold leading-tight">
                    {opt.label}
                  </div>
                  <div
                    className={`text-[9px] font-semibold mt-0.5 ${
                      scoop === opt.value ? "text-green-100" : "text-[#3F8F57]"
                    }`}
                  >
                    {opt.cost}
                  </div>
                </button>
              ))}
            </div>
          </div>
          {/* Quantity selector */}
          <div className="mb-4">
            <p className="text-xs font-semibold text-gray-700 mb-2">Quantity</p>
            <div className="flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => setQty((q) => Math.max(1, q - 1))}
                className="w-8 h-8 rounded-full bg-[#3F8F57] text-white font-bold text-lg flex items-center justify-center active:scale-90 transition-transform"
              >
                −
              </button>
              <span className="w-10 h-8 bg-gray-50 rounded-lg flex items-center justify-center font-bold text-sm text-gray-900">
                {qty}
              </span>
              <button
                type="button"
                onClick={() => setQty((q) => Math.min(maxQty, q + 1))}
                className="w-8 h-8 rounded-full bg-[#3F8F57] text-white font-bold text-lg flex items-center justify-center active:scale-90 transition-transform"
              >
                +
              </button>
            </div>
            {totalInCart >= 3 && !existing && (
              <p className="text-center text-[10px] text-red-400 mt-1">
                Cart full (max 3 total)
              </p>
            )}
          </div>
          {/* Add to cart */}
          <button
            type="button"
            data-ocid="menu.add_to_cart_button"
            onClick={() => {
              if (canAdd) {
                onAddToCart(drink.id, scoop, qty);
                onClose();
              }
            }}
            disabled={!canAdd}
            className={`w-full py-3 rounded-2xl font-bold text-sm transition-all ${
              !canAdd
                ? "bg-gray-100 text-gray-400 cursor-not-allowed"
                : "bg-[#3F8F57] text-white active:scale-95"
            }`}
          >
            ADD TO CART
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}

// ─── Screen 1: Home (Sign In) ─────────────────────────────────────────────────
function HomeScreen({
  onNavigate,
  registeredUsers,
  onLogin,
  onGuest,
}: {
  onNavigate: (s: Screen) => void;
  registeredUsers: RegisteredUser[];
  onLogin: (user: CurrentUser) => void;
  onGuest: () => void;
}) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  const handleSignIn = () => {
    setError("");
    const user = registeredUsers.find(
      (u) =>
        u.email.toLowerCase() === email.toLowerCase() &&
        u.password === password,
    );
    if (user) {
      onLogin({ fullName: user.fullName, email: user.email });
      onNavigate("menu");
    } else {
      setError("Invalid email or password");
    }
  };

  return (
    <div
      className="relative w-full h-full flex flex-col"
      style={{ background: "#F5EDD8" }}
    >
      {/* Fruit decoration bg */}
      <img
        src="/assets/generated/fruits-decoration-transparent.dim_800x800.png"
        alt=""
        className="absolute inset-0 w-full h-full object-cover opacity-80"
      />
      {/* Status bar */}
      <div className="absolute top-4 left-0 right-0 flex justify-between px-5 text-xs text-gray-600 font-medium z-10">
        <span>9:41</span>
        <span>▲ ◉ 🔋</span>
      </div>
      {/* Content */}
      <div className="relative z-10 flex flex-col items-center justify-center flex-1 px-6 pt-10">
        {/* Branding */}
        <div className="text-center mb-6">
          <div className="font-black text-[42px] leading-none text-gray-900 tracking-tight">
            PROTEIN
          </div>
          <div
            className="font-black text-[56px] leading-none text-[#3F8F57] tracking-tight"
            style={{ textShadow: "0 2px 12px rgba(63,143,87,0.25)" }}
          >
            HULK
          </div>
        </div>

        {/* Sign-in card */}
        <div className="w-full bg-white/80 backdrop-blur-sm rounded-3xl p-5 shadow-lg">
          {/* Email input */}
          <div className="mb-3">
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Email / Username"
              data-ocid="home.email_input"
              className="w-full bg-white border border-gray-200 rounded-2xl px-4 py-3 text-sm text-gray-900 placeholder-gray-400 outline-none focus:border-[#3F8F57] transition-colors"
            />
          </div>
          {/* Password input */}
          <div className="mb-4">
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Password"
              data-ocid="home.password_input"
              onKeyDown={(e) => e.key === "Enter" && handleSignIn()}
              className="w-full bg-white border border-gray-200 rounded-2xl px-4 py-3 text-sm text-gray-900 placeholder-gray-400 outline-none focus:border-[#3F8F57] transition-colors"
            />
          </div>

          {/* Error */}
          {error && (
            <div className="bg-red-50 border border-red-100 rounded-xl px-3 py-2 mb-3">
              <p
                className="text-xs text-red-500 font-medium"
                data-ocid="home.error_state"
              >
                {error}
              </p>
            </div>
          )}

          {/* Sign In button */}
          <button
            type="button"
            data-ocid="home.signin_button"
            onClick={handleSignIn}
            className="w-full bg-[#3F8F57] text-white font-bold text-sm py-3.5 rounded-2xl active:scale-95 transition-transform shadow-md mb-3"
          >
            SIGN IN
          </button>

          {/* Forgot | Register links */}
          <div className="flex items-center justify-center gap-3 mb-4">
            <button
              type="button"
              data-ocid="home.forgot_password_link"
              onClick={() => onNavigate("forgotpassword")}
              className="text-xs text-[#3F8F57] font-semibold"
            >
              Forgot Password
            </button>
            <span className="text-gray-300 text-xs">|</span>
            <button
              type="button"
              data-ocid="home.register_link"
              onClick={() => onNavigate("register")}
              className="text-xs text-[#3F8F57] font-semibold"
            >
              Register
            </button>
          </div>

          {/* Divider */}
          <div className="border-t border-gray-200 my-3" />

          {/* Continue as Guest */}
          <button
            type="button"
            data-ocid="home.guest_button"
            onClick={onGuest}
            className="w-full border border-gray-300 bg-white text-gray-600 font-semibold text-sm py-3 rounded-2xl active:scale-95 transition-transform"
          >
            Continue as Guest
          </button>
        </div>

        {/* Demo hint */}
        <div className="mt-3 bg-amber-50/80 border border-amber-200 rounded-xl px-3 py-1.5 w-full">
          <p className="text-[10px] text-amber-700 font-medium text-center">
            Demo: demo@protein.com / 1234
          </p>
        </div>
      </div>
    </div>
  );
}

// ─── Cart Bottom Sheet ────────────────────────────────────────────────────────
function CartSheet({
  cart,
  customDrinks,
  onClose,
  onUpdateQty,
  onRemoveItem,
  onClearCart,
  onNavigate,
}: {
  cart: CartItem[];
  customDrinks: CustomDrink[];
  onClose: () => void;
  onUpdateQty: (drinkId: number | string, newQty: number) => void;
  onRemoveItem: (drinkId: number | string) => void;
  onClearCart: () => void;
  onNavigate: (s: Screen) => void;
}) {
  const [confirmClear, setConfirmClear] = useState(false);
  const totalItems = cart.reduce((s, c) => s + c.qty, 0);

  const lookupDrink = (id: number | string) => {
    if (typeof id === "string")
      return customDrinks.find((d) => d.id === id) ?? null;
    return drinks.find((d) => d.id === id) ?? null;
  };

  const totalPrice = cart.reduce((s, ci) => {
    const d = lookupDrink(ci.drinkId);
    return s + (d ? (d.price + SCOOP_PRICES[ci.scoopSelection]) * ci.qty : 0);
  }, 0);

  return (
    <motion.div
      className="absolute inset-0 z-50 flex flex-col justify-end"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
    >
      <div
        className="absolute inset-0 bg-black/50"
        onClick={onClose}
        role="button"
        tabIndex={-1}
        aria-label="Close cart"
        onKeyDown={(e) => e.key === "Escape" && onClose()}
      />
      <motion.div
        className="relative bg-white rounded-t-3xl overflow-hidden"
        initial={{ y: "100%" }}
        animate={{ y: 0 }}
        exit={{ y: "100%" }}
        transition={{ type: "spring", damping: 28, stiffness: 300 }}
      >
        {/* Handle */}
        <div className="flex justify-center pt-3 pb-1">
          <div className="w-10 h-1 bg-gray-200 rounded-full" />
        </div>
        {/* Header */}
        <div className="flex items-center justify-between px-4 pb-2">
          <h3 className="font-black text-base text-gray-900">MY CART</h3>
          <div className="flex items-center gap-2">
            <span className="text-[10px] bg-green-100 text-[#3F8F57] font-bold px-2 py-0.5 rounded-full">
              {totalItems}/3 items
            </span>
            <button
              type="button"
              onClick={onClose}
              className="p-1 rounded-full bg-gray-100"
            >
              <X size={14} className="text-gray-500" />
            </button>
          </div>
        </div>

        {/* Items */}
        <div className="overflow-y-auto max-h-[320px] px-4 pb-2 space-y-2">
          {cart.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-sm text-gray-400">Your cart is empty</p>
            </div>
          ) : (
            cart.map((ci) => {
              const d = lookupDrink(ci.drinkId);
              if (!d) return null;
              const totalInCart = cart.reduce((s, c) => s + c.qty, 0);
              const canIncrease = totalInCart < 3;
              return (
                <div
                  key={String(ci.drinkId)}
                  className="bg-gray-50 rounded-2xl p-2.5 flex items-center gap-2.5"
                >
                  <div className="w-12 h-12 rounded-xl overflow-hidden flex-shrink-0">
                    <DrinkImage
                      id={d.id}
                      alt={d.name}
                      className="w-full h-full"
                      isCustom={typeof d.id === "string"}
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-bold text-[11px] text-gray-900 truncate">
                      {d.name}
                    </p>
                    <p className="text-[9px] text-gray-400">
                      {d.kcal} kcal ·{" "}
                      {ci.scoopSelection === 0
                        ? "No Extra Scoop"
                        : ci.scoopSelection === 1
                          ? "+1 Scoop"
                          : "+2 Scoops"}
                    </p>
                    <p className="text-[10px] font-bold text-[#3F8F57]">
                      $
                      {(
                        (d.price + SCOOP_PRICES[ci.scoopSelection]) *
                        ci.qty
                      ).toFixed(2)}
                    </p>
                  </div>
                  <div className="flex items-center gap-1 flex-shrink-0">
                    <button
                      type="button"
                      onClick={() => onUpdateQty(ci.drinkId, ci.qty - 1)}
                      className="w-6 h-6 rounded-full bg-gray-200 flex items-center justify-center text-xs font-bold text-gray-700 active:scale-90 transition-transform"
                    >
                      -
                    </button>
                    <span className="text-xs font-bold text-gray-800 w-4 text-center">
                      {ci.qty}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        if (canIncrease) onUpdateQty(ci.drinkId, ci.qty + 1);
                      }}
                      disabled={!canIncrease}
                      className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold transition-transform active:scale-90 ${canIncrease ? "bg-[#3F8F57] text-white" : "bg-gray-200 text-gray-400 cursor-not-allowed"}`}
                    >
                      +
                    </button>
                    <button
                      type="button"
                      onClick={() => onRemoveItem(ci.drinkId)}
                      className="w-6 h-6 rounded-full bg-red-50 flex items-center justify-center ml-1 active:scale-90 transition-transform"
                    >
                      <Trash2 size={10} className="text-red-400" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Total */}
        {cart.length > 0 && (
          <div className="px-4 pb-2">
            <div className="flex justify-between items-center py-2 border-t border-gray-100">
              <span className="text-xs font-semibold text-gray-600">Total</span>
              <span className="text-sm font-black text-gray-900">
                ${totalPrice.toFixed(2)}
              </span>
            </div>
          </div>
        )}

        {/* Clear confirm */}
        {confirmClear && (
          <div className="px-4 pb-2">
            <div className="bg-red-50 border border-red-100 rounded-xl p-2.5 flex items-center justify-between">
              <p className="text-xs text-red-600 font-medium">
                Clear all items?
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmClear(false)}
                  className="text-xs text-gray-500 font-medium px-2 py-1 rounded-lg bg-gray-100"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onClearCart();
                    setConfirmClear(false);
                    onClose();
                  }}
                  className="text-xs text-white font-medium px-2 py-1 rounded-lg bg-red-500"
                >
                  Yes, Clear
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Actions */}
        <div className="px-4 pb-5 pt-1 flex gap-2">
          <button
            type="button"
            onClick={() => {
              onClose();
              onNavigate("menu");
            }}
            className="flex-1 py-2.5 rounded-xl text-xs font-bold border-2 border-[#3F8F57] text-[#3F8F57] active:scale-95 transition-transform"
          >
            ← Menu
          </button>
          {cart.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setConfirmClear(false);
                onClose();
                onNavigate("checkout");
              }}
              className="flex-1 py-2.5 rounded-xl text-xs font-bold bg-[#3F8F57] text-white active:scale-95 transition-transform"
            >
              Checkout →
            </button>
          )}
          {cart.length > 0 && (
            <button
              type="button"
              onClick={() => setConfirmClear(true)}
              className="w-10 py-2.5 rounded-xl text-xs font-bold bg-red-50 text-red-400 active:scale-95 transition-transform flex items-center justify-center"
            >
              <Trash2 size={13} />
            </button>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
}

// ─── Settings Screens ─────────────────────────────────────────────────────────
function SettingsHeader({
  title,
  onBack,
}: { title: string; onBack: () => void }) {
  return (
    <div className="flex items-center gap-2 px-4 pt-10 pb-4 bg-white border-b border-gray-100">
      <button
        type="button"
        onClick={onBack}
        className="p-1.5 rounded-full bg-gray-100 active:scale-90 transition-transform"
      >
        <ChevronLeft size={16} className="text-gray-600" />
      </button>
      <h2 className="font-black text-base text-gray-900 flex-1 text-center pr-7">
        {title}
      </h2>
    </div>
  );
}

function AppInput({
  label,
  type = "text",
  value,
  onChange,
  placeholder,
}: {
  label?: string;
  type?: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
}) {
  return (
    <div className="mb-3">
      {label && (
        <label
          htmlFor="app-input-field"
          className="block text-xs font-semibold text-gray-700 mb-1.5"
        >
          {label}
        </label>
      )}
      <input
        id="app-input-field"
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full bg-white border border-gray-200 rounded-2xl px-4 py-3 text-sm text-gray-900 placeholder-gray-400 outline-none focus:border-[#3F8F57] transition-colors"
      />
    </div>
  );
}

function SettingsScreen({
  onNavigate,
  currentUser,
}: { onNavigate: (s: Screen) => void; currentUser: CurrentUser | null }) {
  const memberItems: { label: string; screen: Screen }[] = currentUser
    ? [{ label: "Order History", screen: "orderhistory" }]
    : [];
  const menuItems: { label: string; screen: Screen }[] = [
    ...memberItems,
    { label: "About Us", screen: "aboutus" },
    { label: "Report a Bug", screen: "reportbug" },
    { label: "Review & Rating", screen: "reviewrating" },
  ];
  return (
    <div
      className="w-full h-full flex flex-col"
      style={{ background: "#F5EDD8" }}
    >
      <SettingsHeader title="SETTINGS" onBack={() => onNavigate("menu")} />
      {currentUser && (
        <div className="px-4 py-3 bg-[#3F8F57]/10 border-b border-[#3F8F57]/20">
          <p className="text-xs font-semibold text-[#3F8F57]">
            Signed in as {currentUser.fullName}
          </p>
          <p className="text-[10px] text-gray-500">{currentUser.email}</p>
        </div>
      )}
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-2">
        {menuItems.map((item) => (
          <button
            key={item.screen}
            type="button"
            onClick={() => onNavigate(item.screen)}
            className="w-full bg-white rounded-2xl px-4 py-3.5 flex items-center justify-between shadow-sm active:scale-98 transition-transform"
          >
            <span className="text-sm font-semibold text-gray-800">
              {item.label}
            </span>
            <ChevronRight size={16} className="text-gray-400" />
          </button>
        ))}
      </div>
    </div>
  );
}

function ForgotPasswordScreen({
  onNavigate,
}: { onNavigate: (s: Screen) => void }) {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  return (
    <div
      className="w-full h-full flex flex-col"
      style={{ background: "#F5EDD8" }}
    >
      <SettingsHeader
        title="FORGOT PASSWORD"
        onBack={() => onNavigate("home")}
      />
      <div className="flex-1 overflow-y-auto px-4 py-6">
        <p className="text-sm text-gray-600 mb-5 leading-relaxed">
          Enter your email address to reset your password
        </p>
        <AppInput
          label="Email Address"
          type="email"
          value={email}
          onChange={setEmail}
          placeholder="Enter your email"
        />
        {sent ? (
          <div className="bg-green-50 border border-green-200 rounded-xl px-4 py-3 mt-2">
            <p className="text-xs text-green-700 font-medium leading-relaxed">
              A password reset email has been sent to your registered email
              address
            </p>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setSent(true)}
            className="w-full bg-[#3F8F57] text-white font-bold text-sm py-3.5 rounded-2xl active:scale-95 transition-transform mt-2"
          >
            SEND RESET EMAIL
          </button>
        )}
      </div>
    </div>
  );
}

function RegisterScreen({
  onNavigate,
  onRegister,
}: {
  onNavigate: (s: Screen) => void;
  onRegister: (user: RegisteredUser) => void;
}) {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  const handleRegister = () => {
    setError("");
    if (!fullName || !email || !password) {
      setError("Please fill in all fields");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match");
      return;
    }
    onRegister({ fullName, email, password });
    setSuccess(true);
    setTimeout(() => onNavigate("menu"), 2000);
  };

  return (
    <div
      className="w-full h-full flex flex-col"
      style={{ background: "#F5EDD8" }}
    >
      <SettingsHeader title="REGISTER" onBack={() => onNavigate("home")} />
      <div className="flex-1 overflow-y-auto px-4 py-6">
        {success ? (
          <div className="flex flex-col items-center justify-center h-full text-center px-4">
            <div className="w-16 h-16 rounded-full bg-green-100 flex items-center justify-center mb-4">
              <Check size={28} className="text-[#3F8F57]" />
            </div>
            <p className="text-sm font-semibold text-gray-800 leading-relaxed">
              You have successfully registered on the PROTEIN HULK app
            </p>
            <p className="text-xs text-gray-400 mt-2">Redirecting to menu...</p>
          </div>
        ) : (
          <>
            <AppInput
              label="Full Name"
              value={fullName}
              onChange={setFullName}
              placeholder="Enter your full name"
            />
            <AppInput
              label="Username (Email)"
              type="email"
              value={email}
              onChange={setEmail}
              placeholder="Enter your email"
            />
            <AppInput
              label="Password"
              type="password"
              value={password}
              onChange={setPassword}
              placeholder="Create a password"
            />
            <AppInput
              label="Confirm Password"
              type="password"
              value={confirmPassword}
              onChange={setConfirmPassword}
              placeholder="Confirm your password"
            />
            {error && (
              <div className="bg-red-50 border border-red-100 rounded-xl px-3 py-2 mb-3">
                <p className="text-xs text-red-500 font-medium">{error}</p>
              </div>
            )}
            <button
              type="button"
              onClick={handleRegister}
              className="w-full bg-[#3F8F57] text-white font-bold text-sm py-3.5 rounded-2xl active:scale-95 transition-transform"
            >
              REGISTER
            </button>
          </>
        )}
      </div>
    </div>
  );
}

function AboutUsScreen({ onNavigate }: { onNavigate: (s: Screen) => void }) {
  return (
    <div
      className="w-full h-full flex flex-col"
      style={{ background: "#F5EDD8" }}
    >
      <SettingsHeader title="ABOUT US" onBack={() => onNavigate("settings")} />
      <div className="flex-1 overflow-y-auto px-4 py-6">
        <div className="bg-white rounded-2xl p-4 shadow-sm">
          <div className="flex items-center gap-2 mb-3">
            <span className="font-black text-base text-gray-900">PROTEIN </span>
            <span className="font-black text-base text-[#3F8F57]">HULK</span>
          </div>
          <p className="text-sm text-gray-600 leading-relaxed mb-4">
            Protein Hulk is a smart drink vending kiosk app designed to help you
            achieve your nutrition goals. We provide personalized healthy drinks
            tailored to your unique fitness journey — whether you want to bulk,
            cut, maintain, or simply boost your daily energy.
          </p>
          <p className="text-sm text-gray-600 leading-relaxed mb-4">
            Our intelligent recommendation system analyzes your target calories,
            protein, carbs, and fats to suggest the perfect drink from our
            premium menu of 23+ freshly prepared options.
          </p>
          <p className="text-sm text-gray-600 leading-relaxed">
            Find your nearest Protein Hulk kiosk, customize your drink with the
            perfect sugar level, and fuel your body the smart way.
          </p>
        </div>
      </div>
    </div>
  );
}

function ReportBugScreen({ onNavigate }: { onNavigate: (s: Screen) => void }) {
  const [subject, setSubject] = useState("");
  const [description, setDescription] = useState("");
  const [submitted, setSubmitted] = useState(false);
  return (
    <div
      className="w-full h-full flex flex-col"
      style={{ background: "#F5EDD8" }}
    >
      <SettingsHeader
        title="REPORT A BUG"
        onBack={() => onNavigate("settings")}
      />
      <div className="flex-1 overflow-y-auto px-4 py-6">
        <p className="text-xs text-gray-500 mb-4">
          Tell us what went wrong and we will fix it
        </p>
        {submitted ? (
          <div className="bg-green-50 border border-green-200 rounded-xl px-4 py-3">
            <p className="text-sm font-semibold text-green-700">
              Thank you! Your report has been submitted.
            </p>
          </div>
        ) : (
          <>
            <AppInput
              label="Subject"
              value={subject}
              onChange={setSubject}
              placeholder="Brief description of the issue"
            />
            <div className="mb-4">
              <label
                htmlFor="bug-description"
                className="block text-xs font-semibold text-gray-700 mb-1.5"
              >
                Description
              </label>
              <textarea
                id="bug-description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe the bug in detail..."
                rows={5}
                className="w-full bg-white border border-gray-200 rounded-2xl px-4 py-3 text-sm text-gray-900 placeholder-gray-400 outline-none focus:border-[#3F8F57] transition-colors resize-none"
              />
            </div>
            <button
              type="button"
              onClick={() => {
                if (subject || description) setSubmitted(true);
              }}
              className="w-full bg-[#3F8F57] text-white font-bold text-sm py-3.5 rounded-2xl active:scale-95 transition-transform"
            >
              SUBMIT
            </button>
          </>
        )}
      </div>
    </div>
  );
}

function ReviewRatingScreen({
  onNavigate,
}: { onNavigate: (s: Screen) => void }) {
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [submitted, setSubmitted] = useState(false);
  return (
    <div
      className="w-full h-full flex flex-col"
      style={{ background: "#F5EDD8" }}
    >
      <SettingsHeader
        title="REVIEW & RATING"
        onBack={() => onNavigate("settings")}
      />
      <div className="flex-1 overflow-y-auto px-4 py-6">
        {submitted ? (
          <div className="bg-green-50 border border-green-200 rounded-xl px-4 py-3">
            <p className="text-sm font-semibold text-green-700">
              Thank you for your review!
            </p>
          </div>
        ) : (
          <>
            <div className="bg-white rounded-2xl p-4 shadow-sm mb-4">
              <p className="text-xs font-semibold text-gray-700 mb-3">
                Rate your experience
              </p>
              <div className="flex gap-2 justify-center">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRating(star)}
                    className="active:scale-90 transition-transform"
                  >
                    <Star
                      size={28}
                      className={
                        star <= rating
                          ? "text-yellow-400 fill-yellow-400"
                          : "text-gray-300"
                      }
                    />
                  </button>
                ))}
              </div>
              {rating > 0 && (
                <p className="text-xs text-center text-gray-500 mt-2">
                  {
                    ["", "Poor", "Fair", "Good", "Very Good", "Excellent"][
                      rating
                    ]
                  }
                </p>
              )}
            </div>
            <div className="mb-4">
              <label
                htmlFor="review-comment"
                className="block text-xs font-semibold text-gray-700 mb-1.5"
              >
                Comment (optional)
              </label>
              <textarea
                id="review-comment"
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Share your experience..."
                rows={4}
                className="w-full bg-white border border-gray-200 rounded-2xl px-4 py-3 text-sm text-gray-900 placeholder-gray-400 outline-none focus:border-[#3F8F57] transition-colors resize-none"
              />
            </div>
            <button
              type="button"
              onClick={() => {
                if (rating > 0) setSubmitted(true);
              }}
              disabled={rating === 0}
              className={`w-full font-bold text-sm py-3.5 rounded-2xl transition-all ${rating > 0 ? "bg-[#3F8F57] text-white active:scale-95" : "bg-gray-200 text-gray-400 cursor-not-allowed"}`}
            >
              SUBMIT REVIEW
            </button>
          </>
        )}
      </div>
    </div>
  );
}

// ─── Screen 2: Menu ───────────────────────────────────────────────────────────
function MenuScreen({
  cart,
  customDrinks,
  onAddToCart,
  onNavigate,
  currentUser,
  guestMode,
  onUpdateCartQty,
  onRemoveCartItem,
  onClearCart,
  onResetCustomDrink,
}: {
  cart: CartItem[];
  customDrinks: CustomDrink[];
  onAddToCart: (
    drinkId: number | string,
    scoopSelection: 0 | 1 | 2,
    qty: number,
  ) => void;
  onNavigate: (s: Screen) => void;
  currentUser: CurrentUser | null;
  guestMode: boolean;
  onUpdateCartQty: (drinkId: number | string, newQty: number) => void;
  onRemoveCartItem: (drinkId: number | string) => void;
  onClearCart: () => void;
  onResetCustomDrink: () => void;
}) {
  const [activeCategory, setActiveCategory] =
    useState<Drink["category"]>("Protein");
  const [selectedDrink, setSelectedDrink] = useState<Drink | null>(null);
  const [cartOpen, setCartOpen] = useState(false);

  const lookupDrink = (id: number | string) => {
    if (typeof id === "string")
      return customDrinks.find((d) => d.id === id) ?? null;
    return drinks.find((d) => d.id === id) ?? null;
  };

  const filteredDrinks = drinks.filter((d) => d.category === activeCategory);
  const cartTotal = cart.reduce((sum, ci) => {
    const d = lookupDrink(ci.drinkId);
    return sum + (d ? (d.price + SCOOP_PRICES[ci.scoopSelection]) * ci.qty : 0);
  }, 0);

  return (
    <div
      className="relative w-full h-full flex flex-col"
      style={{ background: "#F5EDD8" }}
    >
      {/* Fruit Banner */}
      <FruitBanner />

      {/* Header row */}
      <div className="flex items-center px-3 py-2 bg-white">
        {!guestMode && (
          <button
            type="button"
            data-ocid="menu.find_kiosk_button"
            className="p-1.5 rounded-full bg-gray-50"
            onClick={() => onNavigate("map")}
          >
            <MapPin size={14} className="text-[#3F8F57]" />
          </button>
        )}
        {guestMode && <div className="w-7" />}
        <div className="flex-1 text-center">
          <span className="font-black text-sm text-gray-900">PROTEIN </span>
          <span className="font-black text-sm text-[#3F8F57]">HULK</span>
        </div>
        <div className="flex items-center gap-1">
          {/* Scheduled orders icon — members only */}
          {!guestMode && currentUser && (
            <button
              type="button"
              data-ocid="menu.scheduled_orders_button"
              className="p-1.5 rounded-full bg-gray-50"
              onClick={() => onNavigate("scheduledorders")}
              aria-label="My Scheduled Orders"
            >
              <CalendarDays size={14} className="text-[#3F8F57]" />
            </button>
          )}
          <button
            type="button"
            onClick={() => onNavigate("settings")}
            className="p-1.5 rounded-full bg-gray-50"
          >
            <Settings size={14} className="text-gray-500" />
          </button>
        </div>
      </div>

      {/* Welcome message */}
      {(currentUser || guestMode) && (
        <div className="px-3 pt-1.5 pb-0 bg-white">
          <p className="text-[11px] font-semibold text-[#3F8F57]">
            {currentUser
              ? `Welcome, ${currentUser.fullName.split(" ")[0]} 👋`
              : "Welcome, Guest 👋"}
          </p>
        </div>
      )}

      {/* CTA buttons — hidden for guests */}
      {!guestMode && (
        <div className="px-3 pt-2 pb-1 bg-white space-y-1.5">
          <button
            type="button"
            data-ocid="menu.create_drink_button"
            onClick={() => {
              onResetCustomDrink();
              onNavigate("custombuilder");
            }}
            className="w-full bg-[#3F8F57] text-white font-bold text-xs py-3 rounded-2xl active:scale-95 transition-transform"
          >
            ✨ CREATE YOUR OWN DRINK
          </button>
        </div>
      )}

      {/* Category tabs — 4 always visible */}
      <div className="grid grid-cols-4 gap-1 px-3 py-2 bg-white border-b border-gray-100">
        {CATEGORIES.map((cat) => (
          <button
            type="button"
            key={cat}
            data-ocid={`menu.${cat.toLowerCase().replace(/ /g, "_")}.tab`}
            onClick={() => setActiveCategory(cat)}
            className={`py-1.5 rounded-xl text-[9px] font-semibold transition-all ${
              activeCategory === cat
                ? "bg-[#3F8F57] text-white shadow-sm"
                : "bg-gray-100 text-gray-500"
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Drink grid — scrollable */}
      <div className="flex-1 overflow-y-auto px-3 py-2 pb-24 scrollbar-hide">
        {filteredDrinks.length === 0 ? (
          <div
            data-ocid="menu.empty_state"
            className="flex flex-col items-center justify-center py-16 text-center px-6"
          >
            <div
              className="w-14 h-14 rounded-2xl flex items-center justify-center mb-3"
              style={{ background: "#DCFCE7" }}
            >
              <span className="text-2xl">🥤</span>
            </div>
            <p className="font-bold text-sm text-gray-700 mb-1">Coming Soon</p>
            <p className="text-[11px] text-gray-400 leading-relaxed">
              New drinks are being added to this category
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2.5">
            {filteredDrinks.map((drink, idx) => {
              const tagColors: Record<string, { bg: string; text: string }> = {
                Detox: { bg: "#DCFCE7", text: "#166534" },
                Skin: { bg: "#FCE7F3", text: "#9D174D" },
                Protein: { bg: "#FEF3C7", text: "#92400E" },
                Energy: { bg: "#CCFBF1", text: "#134E4A" },
                Immunity: { bg: "#EDE9FE", text: "#4C1D95" },
                Milkshake: { bg: "#FDE8D8", text: "#9A3412" },
                Wellness: { bg: "#E0F2FE", text: "#075985" },
                Hydration: { bg: "#ECFDF5", text: "#065F46" },
              };
              const tagColor = drink.tag
                ? (tagColors[drink.tag] ?? { bg: "#F3F4F6", text: "#374151" })
                : null;
              return (
                <motion.button
                  type="button"
                  key={drink.id}
                  data-ocid={`menu.drink.item.${idx + 1}`}
                  onClick={() => setSelectedDrink(drink)}
                  className="bg-white rounded-2xl overflow-hidden text-left active:scale-95 transition-transform"
                  style={{
                    boxShadow: "0 2px 12px rgba(0,0,0,0.08)",
                  }}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.06 }}
                >
                  {/* Drink image */}
                  <div className="aspect-square overflow-hidden relative">
                    <DrinkImage
                      id={drink.id}
                      alt={drink.name}
                      className="w-full h-full"
                      isCustom={typeof drink.id === "string"}
                    />
                    {/* Category tag badge — top right overlay */}
                    {drink.tag && tagColor && (
                      <span
                        className="absolute top-2 right-2 text-[8px] font-bold px-2 py-0.5 rounded-full leading-none"
                        style={{
                          background: tagColor.bg,
                          color: tagColor.text,
                          boxShadow: "0 1px 4px rgba(0,0,0,0.12)",
                        }}
                      >
                        {drink.tag}
                      </span>
                    )}
                  </div>
                  {/* Card body */}
                  <div className="p-2.5">
                    <p className="font-bold text-[10px] text-gray-900 leading-tight line-clamp-2 mb-1">
                      {drink.name}
                    </p>
                    {/* Benefit description */}
                    <p className="text-[8.5px] text-gray-400 leading-tight mb-1.5 line-clamp-1">
                      {drink.description}
                    </p>
                    {/* Kcal + Price row */}
                    <div className="flex items-center justify-between">
                      <span
                        className="text-[9px] font-bold px-1.5 py-0.5 rounded-lg"
                        style={{
                          background: "#DCFCE7",
                          color: "#166534",
                        }}
                      >
                        {drink.kcal} kcal
                      </span>
                      <span className="text-[11px] font-black text-[#3F8F57]">
                        ${drink.price.toFixed(2)}
                      </span>
                    </div>
                  </div>
                </motion.button>
              );
            })}
          </div>
        )}
      </div>

      {/* Bottom bar — tappable to open cart */}
      <button
        type="button"
        className="absolute bottom-0 left-0 right-0 bg-[#1F3D2B] px-3 py-2 cursor-pointer active:brightness-90 transition-all text-left"
        onClick={() => setCartOpen(true)}
      >
        <div className="mb-1 space-y-0.5">
          {cart.length === 0 ? (
            <p className="text-[9px] text-green-300 opacity-60">
              Tap to view cart · $0.00
            </p>
          ) : (
            cart.map((ci) => {
              const d = lookupDrink(ci.drinkId);
              return d ? (
                <p
                  key={String(ci.drinkId)}
                  className="text-[9px] text-green-200 truncate"
                >
                  {d.name} ×{ci.qty} — {d.kcal} kcal —{" "}
                  {ci.scoopSelection === 0
                    ? "No Scoop"
                    : ci.scoopSelection === 1
                      ? "+1 Scoop"
                      : "+2 Scoops"}
                </p>
              ) : null;
            })
          )}
        </div>
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1">
            <ShoppingCart size={12} className="text-green-300" />
            <span className="text-xs font-bold text-white">
              Total: ${cartTotal.toFixed(2)}
            </span>
          </div>
          <button
            type="button"
            data-ocid="menu.order_button"
            onClick={(e) => {
              e.stopPropagation();
              if (cart.length > 0) onNavigate("checkout");
            }}
            disabled={cart.length === 0}
            className={`px-4 py-1.5 rounded-xl text-xs font-bold transition-all ${
              cart.length === 0
                ? "bg-gray-600 text-gray-400 cursor-not-allowed"
                : "bg-[#3F8F57] text-white active:scale-95"
            }`}
          >
            ORDER
          </button>
        </div>
      </button>

      {/* Bottom sheet + Cart */}
      <AnimatePresence>
        {selectedDrink && (
          <DrinkBottomSheet
            drink={selectedDrink}
            onClose={() => setSelectedDrink(null)}
            cart={cart}
            onAddToCart={onAddToCart}
          />
        )}
        {cartOpen && (
          <CartSheet
            cart={cart}
            customDrinks={customDrinks}
            onClose={() => setCartOpen(false)}
            onUpdateQty={onUpdateCartQty}
            onRemoveItem={onRemoveCartItem}
            onClearCart={onClearCart}
            onNavigate={onNavigate}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

// ─── Screen 6: Checkout ───────────────────────────────────────────────────────
function SuccessPopup({
  onDone,
  cart,
  customDrinks,
  guestMode,
  guestName,
  scheduledOrderId,
  orderNumber,
}: {
  onDone: () => void;
  cart: CartItem[];
  customDrinks: CustomDrink[];
  guestMode: boolean;
  guestName?: string;
  scheduledOrderId?: string;
  orderNumber?: string;
}) {
  const lookupDrink = (id: number | string) => {
    if (typeof id === "string")
      return customDrinks.find((d) => d.id === id) ?? null;
    return drinks.find((d) => d.id === id) ?? null;
  };

  // Expand cart items by qty into individual serving slots, max 3
  const slots = cart
    .flatMap((ci) => Array(ci.qty).fill(ci.drinkId) as (number | string)[])
    .slice(0, 3);

  const assignedCount = slots.length;

  // stationFill[i] = 0..100, stationStatus[i] = idle|filling|complete
  const [stationFill, setStationFill] = useState<[number, number, number]>([
    0, 0, 0,
  ]);
  const [stationStatus, setStationStatus] = useState<
    [
      "idle" | "filling" | "complete",
      "idle" | "filling" | "complete",
      "idle" | "filling" | "complete",
    ]
  >(["idle", "idle", "idle"]);
  const [currentStation, setCurrentStation] = useState(-1);
  const [allDone, setAllDone] = useState(false);
  const scheduledOrderIdRef = useRef(scheduledOrderId);
  const [showMobilePrompt, setShowMobilePrompt] = useState(false);
  const [mobileNumber, setMobileNumber] = useState("");

  // Drive filling animation for currentStation
  useEffect(() => {
    if (currentStation < 0 || currentStation >= assignedCount) return;
    setStationStatus((prev) => {
      const next = [...prev] as typeof prev;
      next[currentStation] = "filling";
      return next;
    });

    const FILL_DURATION = 2500; // ms to go from 0 to 100
    const TICK = 30; // ms per frame
    const step = (100 / FILL_DURATION) * TICK;
    let fill = 0;

    const interval = setInterval(() => {
      fill = Math.min(100, fill + step);
      setStationFill((prev) => {
        const next = [...prev] as typeof prev;
        next[currentStation] = fill;
        return next;
      });
      if (fill >= 100) {
        clearInterval(interval);
        // Mark complete, pause, then advance
        setStationStatus((prev) => {
          const next = [...prev] as typeof prev;
          next[currentStation] = "complete";
          return next;
        });
        setTimeout(() => {
          const nextStation = currentStation + 1;
          if (nextStation < assignedCount) {
            setCurrentStation(nextStation);
          } else {
            // Mark scheduled order as completed when all stations done
            if (scheduledOrderIdRef.current) {
              updateOrderComplete(scheduledOrderIdRef.current);
            }
            setAllDone(true);
          }
        }, 400);
      }
    }, TICK);

    return () => clearInterval(interval);
    // scheduledOrderId is stable (passed from parent, doesn't change during animation)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentStation, assignedCount]);

  // Start sequence after mount delay
  useEffect(() => {
    const t = setTimeout(() => {
      if (assignedCount > 0) {
        setCurrentStation(0);
      } else {
        setAllDone(true);
      }
    }, 600);
    return () => clearTimeout(t);
  }, [assignedCount]);

  // Status text
  const statusText = (() => {
    if (allDone) return "All drinks ready. Thank you!";
    if (currentStation >= 0 && currentStation < assignedCount) {
      const drinkName = lookupDrink(slots[currentStation])?.name ?? "Drink";
      const stationLabel = `S#${currentStation + 1}`;
      const verb =
        stationStatus[currentStation] === "filling"
          ? "Dispensing"
          : "Preparing";
      return `${verb} ${drinkName} at ${stationLabel}`;
    }
    return "Processing your order...";
  })();

  // Cup SVG for each station
  const CupSVG = ({
    stationIdx,
    fillPct,
    status,
  }: {
    stationIdx: number;
    fillPct: number;
    status: "idle" | "filling" | "complete";
  }) => {
    const clipId = `glassClip-${stationIdx}`;
    const gradId = `liquidGrad-${stationIdx}`;
    const isActive = status !== "idle";
    const strokeColor =
      status === "complete" ? "#3F8F57" : isActive ? "#3F8F57" : "#CBD5E1";
    // Cup dimensions
    const W = 52;
    const H = 64;
    const topInset = 8;
    const bottomInset = 4;
    const cupTop = 6;
    const cupBottom = H - 4;
    const liquidH = ((cupBottom - cupTop - 4) * fillPct) / 100;

    return (
      <div
        style={{
          filter:
            status === "complete"
              ? "drop-shadow(0 0 6px rgba(63,143,87,0.55))"
              : status === "filling"
                ? "drop-shadow(0 0 4px rgba(63,143,87,0.3))"
                : "none",
          transition: "filter 0.5s ease",
          position: "relative",
          display: "inline-block",
        }}
      >
        <svg
          width={W}
          height={H}
          viewBox={`0 0 ${W} ${H}`}
          fill="none"
          role="img"
          aria-labelledby={`cup-title-${stationIdx}`}
        >
          <title
            id={`cup-title-${stationIdx}`}
          >{`Station ${stationIdx + 1} cup`}</title>
          <defs>
            <clipPath id={clipId}>
              <path
                d={`M${topInset} ${cupTop} L${bottomInset} ${cupBottom} L${W - bottomInset} ${cupBottom} L${W - topInset} ${cupTop} Z`}
              />
            </clipPath>
            <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#5ab87a" />
              <stop offset="100%" stopColor="#2d7a45" />
            </linearGradient>
          </defs>
          {/* Cup outline */}
          <path
            d={`M${topInset} ${cupTop} L${bottomInset} ${cupBottom} L${W - bottomInset} ${cupBottom} L${W - topInset} ${cupTop} Z`}
            stroke={strokeColor}
            strokeWidth="2.5"
            fill={status === "idle" ? "#F1F5F9" : "white"}
            strokeLinejoin="round"
            style={{ transition: "stroke 0.4s ease, fill 0.4s ease" }}
          />
          {/* Liquid fill */}
          {fillPct > 0 && (
            <g clipPath={`url(#${clipId})`}>
              <rect
                x="0"
                y={cupBottom - liquidH}
                width={W}
                height={liquidH}
                fill={`url(#${gradId})`}
                style={{ transition: "y 0.05s linear, height 0.05s linear" }}
              />
            </g>
          )}
          {/* Straw — only when active or complete */}
          {status !== "idle" && (
            <rect
              x={W * 0.62}
              y={0}
              width={3}
              height={H * 0.5}
              rx="1.5"
              fill="#3F8F57"
              opacity="0.55"
            />
          )}
        </svg>
        {/* Complete badge */}
        {status === "complete" && (
          <div
            style={{
              position: "absolute",
              top: -6,
              right: -6,
              width: 18,
              height: 18,
              borderRadius: "50%",
              background: "#3F8F57",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 10,
              color: "white",
              fontWeight: 900,
              boxShadow: "0 1px 4px rgba(0,0,0,0.18)",
            }}
            aria-label="Ready"
          >
            ✓
          </div>
        )}
      </div>
    );
  };

  return (
    <motion.div
      className="absolute inset-0 z-50 flex items-center justify-center"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
    >
      <div className="absolute inset-0 bg-black/60" />
      <motion.div
        data-ocid="checkout.success_state"
        className="relative bg-white rounded-3xl mx-4 p-5 text-center shadow-2xl w-full max-w-xs"
        initial={{ scale: 0.85, opacity: 0, y: 20 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        transition={{ type: "spring", damping: 22, stiffness: 280 }}
      >
        <h3 className="font-black text-xl text-[#3F8F57] mb-0.5">
          ORDER SUCCESS
        </h3>
        <p className="text-xs font-semibold text-gray-500 mb-4">
          {orderNumber ? `Order #${orderNumber}` : "Order #00000001"}
        </p>

        {/* 3 Dispensing Stations */}
        <div className="flex justify-around items-end gap-1 mb-3 px-1">
          {([0, 1, 2] as const).map((i) => {
            const isAssigned = i < assignedCount;
            const drinkName = isAssigned
              ? (lookupDrink(slots[i])?.name ?? "—")
              : "—";
            const status = stationStatus[i];

            return (
              <div
                key={i}
                data-ocid={`checkout.station.${i + 1}`}
                className="flex flex-col items-center gap-1"
                style={{ flex: "1 1 0", minWidth: 0 }}
              >
                {/* Station label */}
                <span
                  className="font-black text-xs"
                  style={{ color: isAssigned ? "#3F8F57" : "#94A3B8" }}
                >
                  S#{i + 1}
                </span>

                {/* Cup */}
                <CupSVG
                  stationIdx={i}
                  fillPct={stationFill[i]}
                  status={isAssigned ? status : "idle"}
                />

                {/* Drink name */}
                <span
                  className="text-[9px] font-semibold leading-tight text-center"
                  style={{
                    color: isAssigned ? "#374151" : "#CBD5E1",
                    maxWidth: 72,
                    overflow: "hidden",
                    display: "-webkit-box",
                    WebkitLineClamp: 2,
                    WebkitBoxOrient: "vertical",
                  }}
                  title={drinkName}
                >
                  {drinkName}
                </span>

                {/* Ready badge text */}
                {status === "complete" && isAssigned && (
                  <span className="text-[8px] font-bold text-[#3F8F57]">
                    Ready
                  </span>
                )}
                {/* Per-station live status label */}
                {isAssigned && status !== "idle" && (
                  <span
                    className="text-[8px] font-semibold leading-tight text-center mt-0.5"
                    style={{
                      color: status === "complete" ? "#3F8F57" : "#B45309",
                      maxWidth: 72,
                    }}
                  >
                    {status === "complete"
                      ? `Ready at S#${i + 1}`
                      : "Being Prepped"}
                  </span>
                )}
                {/* Guest order name — shown only on the active/filling station */}
                {guestMode && guestName && status === "filling" && (
                  <span
                    className="text-[8px] font-medium leading-tight text-center mt-0.5"
                    style={{ color: "#6B7280", maxWidth: 72 }}
                  >
                    Order for{" "}
                    <span style={{ color: "#3F8F57", fontWeight: 700 }}>
                      {guestName}
                    </span>
                  </span>
                )}
              </div>
            );
          })}
        </div>

        {/* Dynamic status text */}
        <motion.p
          key={statusText}
          className="text-xs font-semibold text-gray-600 mb-3 min-h-[1.25rem]"
          initial={{ opacity: 0, y: 3 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
        >
          {statusText}
        </motion.p>

        {/* Guest QR code — shown after all drinks ready, guest mode only */}
        <AnimatePresence>
          {allDone && guestMode && (
            <motion.div
              data-ocid="checkout.guest_qr_section"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.15 }}
              className="mb-3 rounded-2xl bg-white px-3 py-3 text-center"
              style={{
                border: "1px solid #E5E7EB",
                boxShadow: "0 1px 6px rgba(0,0,0,0.06)",
              }}
            >
              <p className="text-[10px] font-black text-[#1F3D2B] mb-0.5 tracking-wide uppercase">
                Download our app
              </p>
              <p className="text-[8px] text-gray-500 mb-2 leading-relaxed">
                Scan to get rewards, track your orders &amp; more
              </p>
              <div className="flex justify-center">
                <img
                  src="https://api.qrserver.com/v1/create-qr-code/?size=96x96&data=https%3A%2F%2Fcaffeine.ai&bgcolor=ffffff&color=1F3D2B&qzone=1&format=png"
                  alt="Scan to download the Protein Hulk app"
                  width={96}
                  height={96}
                  style={{ borderRadius: 8, display: "block" }}
                  loading="lazy"
                />
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Done button — always visible, active once all done */}
        <AnimatePresence>
          {allDone ? (
            <motion.button
              type="button"
              data-ocid="checkout.done_button"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              onClick={() => {
                if (guestMode) {
                  setShowMobilePrompt(true);
                } else {
                  onDone();
                }
              }}
              className="w-full bg-[#3F8F57] text-white py-3 rounded-2xl font-bold text-sm active:scale-95 transition-transform"
            >
              Done
            </motion.button>
          ) : (
            <motion.button
              type="button"
              data-ocid="checkout.done_button"
              disabled
              className="w-full bg-gray-200 text-gray-400 py-3 rounded-2xl font-bold text-sm cursor-not-allowed"
              aria-label="Preparing drinks, please wait"
            >
              Preparing…
            </motion.button>
          )}
        </AnimatePresence>

        {/* Guest Mobile Prompt Overlay */}
        <AnimatePresence>
          {showMobilePrompt && guestMode && (
            <motion.div
              className="absolute inset-0 flex flex-col justify-end"
              style={{ background: "rgba(0,0,0,0.55)" }}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              <motion.div
                className="bg-white rounded-t-3xl px-5 pt-6 pb-8"
                initial={{ y: 80 }}
                animate={{ y: 0 }}
                exit={{ y: 80 }}
                transition={{ type: "spring", stiffness: 320, damping: 30 }}
              >
                {/* Handle bar */}
                <div className="w-10 h-1 bg-gray-200 rounded-full mx-auto mb-5" />

                {/* Trophy / reward icon */}
                <div
                  className="w-12 h-12 rounded-2xl flex items-center justify-center mx-auto mb-4"
                  style={{ background: "#DCFCE7" }}
                >
                  <span className="text-2xl">🎁</span>
                </div>

                <h3
                  className="text-base font-black text-center mb-1.5"
                  style={{ color: "#1F3D2B" }}
                >
                  Want to earn rewards?
                </h3>
                <p className="text-[10px] text-center text-gray-500 mb-5 leading-relaxed px-2">
                  Enter your mobile number to receive loyalty points, download
                  the app, and access exclusive subscription offers.
                </p>

                {guestName && (
                  <p className="text-[10px] text-center font-medium text-gray-600 mb-3">
                    Thanks,{" "}
                    <span style={{ color: "#3F8F57" }}>{guestName}</span>! 👋
                  </p>
                )}

                <input
                  type="tel"
                  data-ocid="checkout.guest_mobile_input"
                  value={mobileNumber}
                  onChange={(e) => setMobileNumber(e.target.value)}
                  placeholder="Your mobile number (optional)"
                  className="w-full text-sm rounded-2xl border border-gray-200 px-4 py-3 outline-none focus:border-[#3F8F57] bg-gray-50 text-gray-800 placeholder:text-gray-400 transition-colors mb-3"
                />

                <motion.button
                  type="button"
                  data-ocid="checkout.get_rewards_button"
                  whileTap={{ scale: 0.97 }}
                  onClick={onDone}
                  className="w-full py-3.5 rounded-2xl font-bold text-sm text-white mb-3"
                  style={{ background: "#3F8F57" }}
                >
                  Get Rewards
                </motion.button>

                <button
                  type="button"
                  data-ocid="checkout.skip_rewards_button"
                  onClick={onDone}
                  className="w-full text-xs text-gray-400 font-medium py-1.5 hover:text-gray-600 transition-colors"
                >
                  No thanks, skip
                </button>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </motion.div>
  );
}

function CheckoutScreen({
  cart,
  customDrinks,
  onNavigate,
  onClearCart,
  guestMode,
  currentUser,
  blendNowOrder,
  onBlendNowPaymentSuccess,
  onSchedulePaymentSuccess,
}: {
  cart: CartItem[];
  customDrinks: CustomDrink[];
  onNavigate: (s: Screen) => void;
  onClearCart: () => void;
  guestMode: boolean;
  currentUser: CurrentUser | null;
  blendNowOrder?: ScheduledOrder | null;
  onBlendNowPaymentSuccess?: (orderId: string, cart: CartItem[]) => void;
  onSchedulePaymentSuccess?: (order: ScheduledOrder) => void;
}) {
  const [showSuccess, setShowSuccess] = useState(false);
  const [guestName, setGuestName] = useState("");
  const [showCalendar, setShowCalendar] = useState(false);
  // Pending schedule payment — set after calendar selection, cleared on pay/cancel
  const [pendingScheduleIso, setPendingScheduleIso] = useState<string | null>(
    null,
  );

  // In Blend Now mode we show the scheduled order's cart, not the live cart
  const isBlendNow = !!blendNowOrder;
  const activeCart = isBlendNow ? blendNowOrder.cart : cart;

  const isMember = !guestMode && currentUser !== null;

  const lookupDrink = (id: number | string) => {
    if (typeof id === "string")
      return customDrinks.find((d) => d.id === id) ?? null;
    return drinks.find((d) => d.id === id) ?? null;
  };
  const subtotal = activeCart.reduce((sum, ci) => {
    const d = lookupDrink(ci.drinkId);
    return sum + (d ? (d.price + SCOOP_PRICES[ci.scoopSelection]) * ci.qty : 0);
  }, 0);
  const tax = subtotal * 0.08;
  const total = subtotal + tax;

  const handleScheduleConfirm = (iso: string) => {
    if (!currentUser) return;
    // Instead of immediately saving the order, show the payment step
    setShowCalendar(false);
    setPendingScheduleIso(iso);
  };

  const handleSchedulePaymentConfirm = () => {
    if (!currentUser || !pendingScheduleIso) return;
    const order: ScheduledOrder = {
      id: `order_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      memberEmail: currentUser.email,
      memberName: currentUser.fullName,
      cart: [...cart],
      scheduledTime: pendingScheduleIso,
      status: "scheduled_paid",
      orderNumber: generateOrderNumber(),
    };
    addScheduledOrder(order);
    setPendingScheduleIso(null);
    // Clear cart and navigate to order confirmed screen
    onClearCart();
    if (onSchedulePaymentSuccess) {
      onSchedulePaymentSuccess(order);
    }
  };

  const handleSchedulePaymentCancel = () => {
    // User cancelled — do not create order, return to checkout
    setPendingScheduleIso(null);
  };

  return (
    <div
      className="relative w-full h-full flex flex-col"
      style={{ background: "#F5EDD8" }}
    >
      {/* Blend Now banner — shown only in blend-now mode */}
      {isBlendNow && (
        <div
          className="flex-shrink-0 px-4 py-2.5 flex items-center gap-2"
          style={{ background: "#3F8F57" }}
        >
          <Blend size={14} className="text-white flex-shrink-0" />
          <div className="flex-1 min-w-0">
            <p className="text-white font-black text-[11px] leading-tight">
              Ready to Blend!
            </p>
            <p className="text-green-100 text-[9px] leading-tight">
              Complete payment to start preparation
            </p>
          </div>
        </div>
      )}

      {/* Header */}
      <div className="bg-white px-4 pt-10 pb-3 flex items-center gap-2 shadow-xs">
        <button
          type="button"
          onClick={() =>
            isBlendNow ? onNavigate("scheduledorders") : onNavigate("menu")
          }
          className="p-1.5 rounded-full bg-gray-50"
        >
          <ChevronLeft size={16} className="text-gray-600" />
        </button>
        <h2 className="font-black text-lg text-gray-900 flex-1">
          {isBlendNow ? "Blend Now — Pay to Start" : "Checkout"}
        </h2>
      </div>

      {/* Scheduled order info — shown in blend-now mode */}
      {isBlendNow && blendNowOrder && (
        <div className="px-3 pt-3">
          <div
            className="rounded-2xl px-3 py-2.5 flex gap-2 items-center"
            style={{ background: "#DCFCE7", border: "1px solid #86EFAC" }}
          >
            <CalendarDays size={13} className="text-[#3F8F57] flex-shrink-0" />
            <div className="flex-1 min-w-0">
              <p className="text-[9px] font-semibold text-[#166534] truncate">
                Scheduled for {formatScheduledTime(blendNowOrder.scheduledTime)}
              </p>
              <p className="text-[8px] text-green-600">
                Payment required to override scheduled time and start now
              </p>
            </div>
          </div>
        </div>
      )}

      <div className="flex-1 overflow-y-auto px-3 py-3 pb-4 scrollbar-hide space-y-3">
        {/* Info rows */}
        <div className="bg-white rounded-2xl shadow-card overflow-hidden">
          {[
            { label: "Machine ID", value: "#H2024" },
            { label: "Payment", value: "💳 Card" },
            { label: "Promos", value: "None" },
          ].map((row, i) => (
            <div
              key={row.label}
              className={`flex items-center justify-between px-4 py-2.5 ${
                i < 2 ? "border-b border-gray-50" : ""
              }`}
            >
              <span className="text-xs text-gray-500">{row.label}</span>
              <span className="text-xs font-semibold text-gray-900">
                {row.value}
              </span>
            </div>
          ))}
        </div>

        {/* Items */}
        <div>
          <p className="text-xs font-bold text-gray-700 mb-2">Your Order</p>
          {activeCart.length === 0 ? (
            <div
              className="bg-white rounded-2xl p-4 text-center"
              data-ocid="checkout.empty_state"
            >
              <p className="text-sm text-gray-400">No items in cart</p>
            </div>
          ) : (
            <div className="space-y-2">
              {activeCart.map((ci, idx) => {
                const d = lookupDrink(ci.drinkId);
                if (!d) return null;
                return (
                  <div
                    key={String(ci.drinkId)}
                    data-ocid={`checkout.item.${idx + 1}`}
                    className="bg-white rounded-2xl p-3 shadow-card flex gap-3"
                  >
                    <div className="w-12 h-12 rounded-xl overflow-hidden flex-shrink-0">
                      <DrinkImage
                        id={d.id}
                        alt={d.name}
                        className="w-full h-full"
                        isCustom={typeof d.id === "string"}
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex justify-between items-start">
                        <div>
                          <p className="font-bold text-xs text-gray-900">
                            {d.name} ×{ci.qty}
                          </p>
                          <p className="text-[9px] text-gray-500 mt-0.5">
                            {d.kcal} kcal ·{" "}
                            {ci.scoopSelection === 0
                              ? "No Extra Scoop"
                              : ci.scoopSelection === 1
                                ? "+1 Scoop (+$5)"
                                : "+2 Scoops (+$10)"}
                          </p>
                          <div className="flex gap-1.5 mt-0.5 text-[8px] text-gray-400">
                            <span>P:{d.protein}g</span>
                            <span>C:{d.carbs}g</span>
                            <span>F:{d.fats}g</span>
                          </div>
                        </div>
                        <span className="font-bold text-xs text-[#3F8F57] flex-shrink-0">
                          $
                          {(
                            (d.price + SCOOP_PRICES[ci.scoopSelection]) *
                            ci.qty
                          ).toFixed(2)}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Totals */}
        <div className="bg-white rounded-2xl p-3 shadow-card space-y-2">
          {[
            { label: "Subtotal", val: `$${subtotal.toFixed(2)}`, bold: false },
            { label: "Taxes (8%)", val: `$${tax.toFixed(2)}`, bold: false },
            { label: "Total", val: `$${total.toFixed(2)}`, bold: true },
          ].map((row) => (
            <div key={row.label} className="flex justify-between">
              <span
                className={`text-xs ${
                  row.bold ? "font-black text-gray-900" : "text-gray-500"
                }`}
              >
                {row.label}
              </span>
              <span
                className={`text-xs ${
                  row.bold ? "font-black text-[#3F8F57]" : "text-gray-700"
                }`}
              >
                {row.val}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Bottom action area */}
      <div className="flex-shrink-0 p-4 bg-[#F5EDD8]">
        {/* Guest Name Field — optional, only for guests */}
        {guestMode && (
          <div className="bg-white rounded-2xl px-3 py-2.5 mb-3 shadow-card">
            <div className="flex items-center gap-2 mb-1.5">
              <span className="text-[10px] font-semibold text-gray-700">
                Guest Name?
              </span>
              <span
                className="text-[8px] font-bold px-1.5 py-0.5 rounded-full"
                style={{ background: "#DCFCE7", color: "#166634" }}
              >
                Recommended
              </span>
            </div>
            <input
              type="text"
              data-ocid="checkout.guest_name_input"
              value={guestName}
              onChange={(e) => setGuestName(e.target.value)}
              placeholder="Enter your name (optional)"
              className="w-full text-xs rounded-xl border border-gray-200 px-3 py-2 outline-none focus:border-[#3F8F57] bg-gray-50 text-gray-800 placeholder:text-gray-400 transition-colors"
            />
            <p className="text-[9px] text-gray-400 mt-1 ml-0.5">
              Helps avoid mixing up your drink
            </p>
          </div>
        )}

        {/* Normal payment buttons */}
        <div className="space-y-2">
          {/* Schedule for Later — members only, NOT shown in Blend Now mode */}
          {isMember && !isBlendNow && (
            <button
              type="button"
              data-ocid="checkout.schedule_later_button"
              onClick={() => setShowCalendar(true)}
              className="w-full flex items-center justify-center gap-2 border-2 border-[#3F8F57] text-[#3F8F57] py-3 rounded-2xl font-bold text-sm active:scale-95 transition-transform bg-white"
            >
              <CalendarDays size={15} />
              Schedule for Later
            </button>
          )}
          {isMember && !isBlendNow && (
            <p className="text-center text-[9px] text-gray-400">
              Choose a different pickup time
            </p>
          )}
          <button
            type="button"
            data-ocid="checkout.make_payment_button"
            onClick={() => {
              if (isBlendNow && blendNowOrder && onBlendNowPaymentSuccess) {
                onBlendNowPaymentSuccess(blendNowOrder.id, blendNowOrder.cart);
              } else {
                setShowSuccess(true);
              }
            }}
            className="w-full py-4 rounded-2xl font-bold text-sm active:scale-95 transition-transform shadow-lg text-white"
            style={{ background: isBlendNow ? "#3F8F57" : "#111827" }}
          >
            {isBlendNow ? "💳 Pay & Start Blending" : "Make Payment"}
          </button>
        </div>
      </div>

      {/* Calendar picker modal */}
      <AnimatePresence>
        {showCalendar && (
          <CalendarPickerModal
            onConfirm={handleScheduleConfirm}
            onCancel={() => setShowCalendar(false)}
          />
        )}
      </AnimatePresence>

      {/* Schedule Payment Overlay — shown after calendar selection, before order is created */}
      <AnimatePresence>
        {pendingScheduleIso && (
          <motion.div
            data-ocid="schedule_payment.dialog"
            className="absolute inset-0 z-50 flex flex-col"
            style={{ background: "#F5EDD8" }}
            initial={{ opacity: 0, x: 30 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 30 }}
            transition={{ type: "spring", damping: 28, stiffness: 300 }}
          >
            {/* Header */}
            <div className="bg-white px-4 pt-10 pb-3 flex items-center gap-2 shadow-sm flex-shrink-0">
              <button
                type="button"
                data-ocid="schedule_payment.back_button"
                onClick={handleSchedulePaymentCancel}
                className="p-1.5 rounded-full bg-gray-50"
                aria-label="Back"
              >
                <ChevronLeft size={16} className="text-gray-600" />
              </button>
              <div className="flex-1 min-w-0">
                <h2 className="font-black text-base text-gray-900">
                  Confirm &amp; Pay
                </h2>
                <p className="text-[10px] text-gray-400">
                  Pay now to confirm your scheduled order
                </p>
              </div>
            </div>

            {/* Scheduled date banner */}
            <div className="flex-shrink-0 px-4 pt-3">
              <div
                className="rounded-2xl px-3 py-2.5 flex items-center gap-2"
                style={{ background: "#DCFCE7", border: "1px solid #86EFAC" }}
              >
                <CalendarDays
                  size={14}
                  className="text-[#3F8F57] flex-shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <p className="text-[9px] text-[#166534] font-semibold">
                    Scheduled Pickup
                  </p>
                  <p className="text-[11px] font-black text-[#166534]">
                    {formatScheduledTime(pendingScheduleIso)}
                  </p>
                </div>
              </div>
            </div>

            {/* Order items */}
            <div className="flex-1 overflow-y-auto px-4 py-3 space-y-2 scrollbar-hide">
              <p className="text-[10px] font-bold text-gray-600 uppercase tracking-wide">
                Your Order
              </p>
              {cart.map((ci, idx) => {
                const d = lookupDrink(ci.drinkId);
                if (!d) return null;
                return (
                  <div
                    key={String(ci.drinkId)}
                    data-ocid={`schedule_payment.item.${idx + 1}`}
                    className="bg-white rounded-2xl p-3 shadow-sm flex gap-3 items-center"
                  >
                    <div className="w-12 h-12 rounded-xl overflow-hidden flex-shrink-0">
                      <DrinkImage
                        id={d.id}
                        alt={d.name}
                        className="w-full h-full"
                        isCustom={typeof d.id === "string"}
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-bold text-xs text-gray-900 leading-tight truncate">
                        {d.name}
                      </p>
                      <p className="text-[9px] text-gray-400 mt-0.5">
                        {d.kcal} kcal ·{" "}
                        {ci.scoopSelection === 0
                          ? "No Extra Scoop"
                          : ci.scoopSelection === 1
                            ? "+1 Scoop (+$5)"
                            : "+2 Scoops (+$10)"}
                      </p>
                      <p className="text-[9px] text-gray-400">
                        P:{d.protein}g · C:{d.carbs}g · F:{d.fats}g
                      </p>
                    </div>
                    <div className="flex-shrink-0 text-right">
                      <p className="font-bold text-xs text-[#3F8F57]">
                        ${(d.price * ci.qty).toFixed(2)}
                      </p>
                      <p className="text-[9px] text-gray-400">×{ci.qty}</p>
                    </div>
                  </div>
                );
              })}

              {/* Totals */}
              <div className="bg-white rounded-2xl p-3 shadow-sm space-y-1.5">
                {[
                  {
                    label: "Subtotal",
                    val: `$${subtotal.toFixed(2)}`,
                    bold: false,
                  },
                  {
                    label: "Taxes (8%)",
                    val: `$${tax.toFixed(2)}`,
                    bold: false,
                  },
                  { label: "Total", val: `$${total.toFixed(2)}`, bold: true },
                ].map((row) => (
                  <div key={row.label} className="flex justify-between">
                    <span
                      className={`text-xs ${row.bold ? "font-black text-gray-900" : "text-gray-500"}`}
                    >
                      {row.label}
                    </span>
                    <span
                      className={`text-xs ${row.bold ? "font-black text-[#3F8F57]" : "text-gray-700"}`}
                    >
                      {row.val}
                    </span>
                  </div>
                ))}
              </div>

              {/* What happens next */}
              <div
                className="rounded-2xl px-3 py-2.5 flex gap-2 items-start"
                style={{ background: "#FFFBEB", border: "1px solid #FDE68A" }}
              >
                <Bell
                  size={12}
                  className="text-amber-600 flex-shrink-0 mt-0.5"
                />
                <p className="text-[9px] text-amber-800 leading-relaxed">
                  You&apos;ll receive reminders 1 hour before, 15 minutes
                  before, and at your scheduled pickup time. Tap{" "}
                  <strong>Blend Now</strong> when ready to start preparation.
                </p>
              </div>
            </div>

            {/* Bottom action */}
            <div
              className="flex-shrink-0 p-4 space-y-2"
              style={{ background: "#F5EDD8" }}
            >
              <button
                type="button"
                data-ocid="schedule_payment.confirm_button"
                onClick={handleSchedulePaymentConfirm}
                className="w-full py-4 rounded-2xl font-bold text-sm text-white active:scale-95 transition-transform shadow-lg flex items-center justify-center gap-2"
                style={{ background: "#3F8F57" }}
              >
                <Check size={16} />
                Confirm &amp; Pay ${total.toFixed(2)}
              </button>
              <button
                type="button"
                data-ocid="schedule_payment.cancel_button"
                onClick={handleSchedulePaymentCancel}
                className="w-full py-3 rounded-2xl font-bold text-sm border-2 border-gray-200 text-gray-600 active:scale-95 transition-transform bg-white"
              >
                Cancel
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Success overlay */}
      <AnimatePresence>
        {showSuccess && (
          <SuccessPopup
            cart={activeCart}
            customDrinks={customDrinks}
            guestMode={guestMode}
            guestName={guestName}
            onDone={() => {
              setShowSuccess(false);
              onClearCart();
              onNavigate("menu");
            }}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

// ─── Screen 7: Map ────────────────────────────────────────────────────────────
const kiosks = [
  {
    id: 1,
    name: "Hulk Kiosk - Downtown",
    hours: "8am–10pm",
    distance: "0.3 km",
    top: "30%",
    left: "45%",
    connected: true,
  },
  {
    id: 2,
    name: "Hulk Kiosk - Mall",
    hours: "9am–11pm",
    distance: "0.8 km",
    top: "55%",
    left: "65%",
    connected: false,
  },
  {
    id: 3,
    name: "Hulk Kiosk - Park",
    hours: "7am–9pm",
    distance: "1.2 km",
    top: "20%",
    left: "25%",
    connected: false,
  },
  {
    id: 4,
    name: "Hulk Kiosk - Station",
    hours: "6am–12am",
    distance: "1.5 km",
    top: "70%",
    left: "30%",
    connected: false,
  },
  {
    id: 5,
    name: "Hulk Kiosk - Beach",
    hours: "8am–8pm",
    distance: "2.1 km",
    top: "45%",
    left: "80%",
    connected: false,
  },
];

const kioskCoords: Record<number, { lat: number; lng: number }> = {
  1: { lat: 25.2048, lng: 55.2708 }, // Downtown
  2: { lat: 25.1972, lng: 55.2796 }, // Mall
  3: { lat: 25.2197, lng: 55.253 }, // Park
  4: { lat: 25.1865, lng: 55.274 }, // Station
  5: { lat: 25.2285, lng: 55.2905 }, // Beach
};

function MapScreen({ onNavigate }: { onNavigate: (s: Screen) => void }) {
  const [zoom, setZoom] = useState(1);
  const [search, setSearch] = useState("");
  const [selectedKioskId, setSelectedKioskId] = useState<number | null>(null);
  const [directionsKioskId, setDirectionsKioskId] = useState<number | null>(
    null,
  );

  const filteredKiosks = kiosks.filter((k) =>
    k.name.toLowerCase().includes(search.toLowerCase()),
  );

  const selectedKiosk = kiosks.find((k) => k.id === selectedKioskId) ?? null;
  const directionsKiosk =
    kiosks.find((k) => k.id === directionsKioskId) ?? null;

  // Convert "XX%" string to number (0–100)
  const pct = (val: string) => Number.parseFloat(val);

  const handleKioskRowClick = (id: number) => {
    setSelectedKioskId((prev) => (prev === id ? null : id));
  };

  return (
    <div
      className="w-full h-full flex flex-col"
      style={{ background: "#F5EDD8" }}
    >
      <style>{`
        @keyframes userPing {
          0%, 100% { transform: scale(1); opacity: 1; }
          50% { transform: scale(1.6); opacity: 0.3; }
        }
        @keyframes pinPulse {
          0%, 100% { box-shadow: 0 0 0 0 rgba(63,143,87,0.5); }
          50% { box-shadow: 0 0 0 6px rgba(63,143,87,0); }
        }
      `}</style>

      <FruitBanner />

      {/* Header */}
      <div className="flex items-center px-3 py-2 bg-white shadow-sm flex-shrink-0">
        <button
          type="button"
          data-ocid="map.back_button"
          onClick={() => onNavigate("menu")}
          className="p-1.5 rounded-full bg-gray-50 mr-2"
        >
          <ChevronLeft size={14} className="text-gray-600" />
        </button>
        <h2 className="font-black text-sm text-gray-900 flex-1">
          FIND A KIOSK
        </h2>
        <div className="flex items-center gap-0.5 text-[9px] text-green-600 bg-green-50 px-2 py-1 rounded-full">
          <span className="w-1.5 h-1.5 rounded-full bg-green-500 inline-block mr-0.5" />
          Auto-detected
        </div>
      </div>

      {/* Search */}
      <div className="px-3 py-2 bg-white border-b border-gray-100 flex-shrink-0">
        <div className="flex items-center gap-2 bg-gray-50 rounded-xl px-3 py-1.5">
          <Navigation size={12} className="text-gray-400" />
          <input
            type="text"
            placeholder="Search kiosks..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            data-ocid="map.search_input"
            className="flex-1 bg-transparent text-xs outline-none text-gray-700 placeholder-gray-400"
          />
        </div>
      </div>

      {/* Map */}
      <div
        className="relative flex-shrink-0 overflow-hidden"
        style={{ height: "220px" }}
      >
        {/* Map background grid */}
        <div
          className="absolute inset-0"
          style={{
            backgroundColor: "#e8f0e8",
            backgroundImage:
              "linear-gradient(#c8d8c8 1px, transparent 1px), linear-gradient(90deg, #c8d8c8 1px, transparent 1px)",
            backgroundSize: "20px 20px",
          }}
        />
        {/* Scalable inner map */}
        <div
          className="absolute inset-0"
          style={{
            transform: `scale(${zoom})`,
            transformOrigin: "center center",
            transition: "transform 0.25s ease",
          }}
        >
          {/* Road overlays */}
          <div
            className="absolute"
            style={{
              top: "48%",
              left: 0,
              right: 0,
              height: "6px",
              background: "rgba(180,200,180,0.7)",
            }}
          />
          <div
            className="absolute"
            style={{
              left: "48%",
              top: 0,
              bottom: 0,
              width: "6px",
              background: "rgba(180,200,180,0.7)",
            }}
          />
          <div
            className="absolute"
            style={{
              top: "25%",
              left: 0,
              right: 0,
              height: "4px",
              background: "rgba(180,200,180,0.5)",
              transform: "rotate(-3deg)",
            }}
          />
          <div
            className="absolute"
            style={{
              left: "70%",
              top: 0,
              bottom: 0,
              width: "4px",
              background: "rgba(180,200,180,0.5)",
              transform: "rotate(4deg)",
            }}
          />

          {/* Direction SVG overlay — sits above roads, below pins */}
          <svg
            aria-hidden="true"
            style={{
              position: "absolute",
              inset: 0,
              width: "100%",
              height: "100%",
              pointerEvents: "none",
              overflow: "visible",
            }}
          >
            {selectedKiosk &&
              (() => {
                const x1 = 50;
                const y1 = 50;
                const x2 = pct(selectedKiosk.left);
                const y2 = pct(selectedKiosk.top);
                return (
                  <line
                    x1={`${x1}%`}
                    y1={`${y1}%`}
                    x2={`${x2}%`}
                    y2={`${y2}%`}
                    stroke="#3F8F57"
                    strokeWidth="2"
                    strokeDasharray="5,4"
                    strokeLinecap="round"
                    opacity="0.85"
                  />
                );
              })()}
          </svg>

          {/* User location pin */}
          <div
            className="absolute"
            style={{
              top: "50%",
              left: "50%",
              transform: "translate(-50%,-50%)",
              zIndex: 10,
            }}
          >
            <div className="relative" style={{ width: 16, height: 16 }}>
              <div
                className="absolute inset-0 rounded-full bg-blue-400 opacity-40"
                style={{ animation: "userPing 1.4s ease-in-out infinite" }}
              />
              <div className="absolute inset-1 rounded-full bg-blue-600 border-2 border-white" />
            </div>
          </div>

          {/* Kiosk pins */}
          {kiosks.map((k) => {
            const isSelected = k.id === selectedKioskId;
            return (
              <div
                key={k.id}
                className="absolute flex flex-col items-center"
                style={{
                  top: k.top,
                  left: k.left,
                  transform: "translate(-50%, -100%)",
                  zIndex: isSelected ? 20 : 5,
                  transition: "z-index 0s",
                }}
              >
                <div
                  className={`rounded-full shadow-md transition-all duration-200 ${
                    isSelected
                      ? "p-1.5 bg-[#3F8F57] ring-2 ring-[#3F8F57] ring-offset-1"
                      : k.connected
                        ? "p-1 bg-[#3F8F57]"
                        : "p-1 bg-white border-2 border-[#3F8F57]"
                  }`}
                  style={
                    isSelected
                      ? { animation: "pinPulse 1.2s ease-in-out infinite" }
                      : undefined
                  }
                >
                  <MapPin
                    size={isSelected ? 14 : 12}
                    className={
                      isSelected || k.connected
                        ? "text-white"
                        : "text-[#3F8F57]"
                    }
                  />
                </div>
                <div
                  className={`text-[7px] font-bold whitespace-nowrap mt-0.5 px-1 py-0.5 rounded shadow-sm ${
                    isSelected
                      ? "bg-[#3F8F57] text-white"
                      : "bg-white/80 text-gray-700"
                  }`}
                >
                  {k.name.replace("Hulk Kiosk - ", "")}
                </div>
              </div>
            );
          })}
        </div>

        {/* Zoom controls */}
        <div className="absolute top-2 right-2 flex flex-col gap-1 z-10">
          <button
            type="button"
            data-ocid="map.zoom_in_button"
            onClick={() => setZoom((z) => Math.min(2, z + 0.2))}
            className="w-7 h-7 bg-white rounded-lg shadow flex items-center justify-center active:scale-90 transition-transform"
          >
            <ZoomIn size={12} className="text-gray-600" />
          </button>
          <button
            type="button"
            data-ocid="map.zoom_out_button"
            onClick={() => setZoom((z) => Math.max(0.8, z - 0.2))}
            className="w-7 h-7 bg-white rounded-lg shadow flex items-center justify-center active:scale-90 transition-transform"
          >
            <ZoomOut size={12} className="text-gray-600" />
          </button>
        </div>

        {/* Connected badge */}
        <div className="absolute bottom-2 left-2 bg-[#3F8F57] text-white text-[9px] font-bold px-2 py-1 rounded-full shadow">
          ✓ Connected: Downtown
        </div>

        {/* Direction hint badge — appears when a kiosk is selected */}
        {selectedKiosk && (
          <div className="absolute bottom-2 right-2 bg-white/90 text-[#3F8F57] text-[8px] font-bold px-2 py-1 rounded-full shadow border border-green-200 flex items-center gap-1">
            <Navigation size={8} />
            {selectedKiosk.name.replace("Hulk Kiosk - ", "")}
          </div>
        )}
      </div>

      {/* Kiosk list */}
      <div className="flex-1 overflow-y-auto px-3 py-2 scrollbar-hide">
        <p className="text-[9px] text-gray-400 mb-1.5 font-medium">
          NEARBY KIOSKS
        </p>
        <div className="space-y-1.5">
          {filteredKiosks.map((k, idx) => {
            const isSelected = k.id === selectedKioskId;
            return (
              <button
                key={k.id}
                type="button"
                data-ocid={`map.kiosk.item.${idx + 1}`}
                onClick={() => handleKioskRowClick(k.id)}
                className={`w-full bg-white rounded-xl px-3 py-2 flex items-center gap-2 shadow-sm cursor-pointer transition-all duration-150 text-left ${
                  isSelected
                    ? "border-2 border-[#3F8F57] bg-green-50/40"
                    : k.connected
                      ? "border border-green-200"
                      : "border border-transparent"
                }`}
              >
                <div
                  className={`w-2 h-2 rounded-full flex-shrink-0 ${
                    isSelected
                      ? "bg-[#3F8F57]"
                      : k.connected
                        ? "bg-[#3F8F57]"
                        : "bg-gray-300"
                  }`}
                />
                <div className="flex-1 min-w-0">
                  <p className="text-[10px] font-bold text-gray-900 truncate">
                    {k.name}
                    {k.connected && (
                      <span className="ml-1 text-[8px] bg-green-100 text-green-700 px-1 py-0.5 rounded-full">
                        Connected
                      </span>
                    )}
                  </p>
                  <p className="text-[9px] text-gray-400">{k.hours}</p>
                </div>
                <div className="text-right flex-shrink-0">
                  <p className="text-[10px] font-bold text-[#3F8F57]">
                    {k.distance}
                  </p>
                  <button
                    type="button"
                    data-ocid={`map.kiosk.directions_button.${idx + 1}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedKioskId(k.id);
                      setDirectionsKioskId(k.id);
                    }}
                    className="text-[8px] text-blue-500 font-medium hover:text-blue-700 transition-colors"
                  >
                    Directions ›
                  </button>
                </div>
              </button>
            );
          })}
          {filteredKiosks.length === 0 && (
            <div className="text-center py-4" data-ocid="map.kiosk.empty_state">
              <p className="text-xs text-gray-400">No kiosks found</p>
            </div>
          )}
        </div>
      </div>

      {/* Google Maps Directions Popup */}
      {directionsKiosk && (
        <div
          className="absolute inset-0 flex items-end justify-center z-50"
          style={{ background: "rgba(0,0,0,0.45)" }}
          data-ocid="map.directions.dialog"
          onClick={() => setDirectionsKioskId(null)}
          onKeyDown={(e) => e.key === "Escape" && setDirectionsKioskId(null)}
        >
          <div
            className="w-full rounded-t-2xl shadow-2xl p-5 pb-7"
            style={{ background: "#F5EDD8" }}
            onClick={(e) => e.stopPropagation()}
            onKeyDown={(e) => e.stopPropagation()}
          >
            {/* Handle bar */}
            <div className="w-10 h-1 rounded-full bg-gray-300 mx-auto mb-4" />

            {/* Icon + title */}
            <div className="flex items-center gap-2 mb-1">
              <div className="w-8 h-8 rounded-full bg-[#3F8F57] flex items-center justify-center flex-shrink-0">
                <Navigation size={14} className="text-white" />
              </div>
              <div>
                <p className="text-[11px] font-black text-[#1F3D2B] leading-tight">
                  {directionsKiosk.name}
                </p>
                <p className="text-[9px] text-gray-500">
                  {directionsKiosk.hours} · {directionsKiosk.distance} away
                </p>
              </div>
            </div>

            <p className="text-[10px] text-gray-600 mt-3 mb-4 leading-relaxed">
              Get turn-by-turn directions to this kiosk in Google Maps.
            </p>

            {/* Open in Google Maps CTA */}
            <a
              href={`https://www.google.com/maps/dir/?api=1&destination=${kioskCoords[directionsKiosk.id].lat},${kioskCoords[directionsKiosk.id].lng}`}
              target="_blank"
              rel="noopener noreferrer"
              data-ocid="map.directions.open_maps_button"
              className="flex items-center justify-center gap-2 w-full py-3 rounded-xl font-bold text-white text-[11px] shadow-md active:scale-95 transition-transform"
              style={{ background: "#3F8F57" }}
            >
              <Navigation size={13} />
              Open in Google Maps
            </a>

            {/* Cancel */}
            <button
              type="button"
              data-ocid="map.directions.cancel_button"
              onClick={() => setDirectionsKioskId(null)}
              className="mt-2 w-full py-2.5 rounded-xl text-[11px] font-semibold text-gray-600 bg-white/70 border border-gray-200 active:scale-95 transition-transform"
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Phone Frame ──────────────────────────────────────────────────────────────
function PhoneFrame({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div
      className="relative overflow-hidden flex-shrink-0"
      style={{
        width: 290,
        height: 628,
        borderRadius: 44,
        background: "#1a1a1a",
        boxShadow:
          "0 30px 80px rgba(0,0,0,0.55), 0 0 0 3px #3F8F57, 0 0 30px rgba(63,143,87,0.35)",
        padding: "12px",
      }}
    >
      {/* Inner screen */}
      <div
        className="w-full h-full overflow-hidden relative"
        style={{ borderRadius: 34, background: "#F5EDD8" }}
      >
        {children}
      </div>
      {/* Dynamic island */}
      <div
        className="absolute top-5 left-1/2 -translate-x-1/2 bg-black rounded-full"
        style={{ width: 90, height: 26 }}
      />
    </div>
  );
}

// ─── App Root ─────────────────────────────────────────────────────────────────
export default function App() {
  // Single screen state — replaces phoneScreens array
  const [currentScreen, setCurrentScreen] = useState<Screen>("home");

  const navigate = (s: Screen) => setCurrentScreen(s);

  // Shared app state
  const [cart, setCart] = useState<CartItem[]>([]);
  const [currentUser, setCurrentUser] = useState<CurrentUser | null>(null);
  const [guestMode, setGuestMode] = useState(false);
  const [registeredUsers, setRegisteredUsers] = useState<RegisteredUser[]>([
    { fullName: "Demo User", email: "demo@protein.com", password: "1234" },
  ]);

  // Custom drink builder state
  const [customDrink, setCustomDrink] = useState<Partial<CustomDrink>>({});
  const [customDrinks, setCustomDrinks] = useState<CustomDrink[]>([]);

  const resetCustomDrink = () => setCustomDrink({});
  const updateCustomDrink = (partial: Partial<CustomDrink>) =>
    setCustomDrink((prev) => ({ ...prev, ...partial }));

  // Reminder state
  const [activeReminder, setActiveReminder] = useState<ReminderInfo | null>(
    null,
  );
  const [reminderSuccessCart, setReminderSuccessCart] = useState<
    CartItem[] | null
  >(null);
  const reminderCheckRef = useRef(false);

  // Blend Now order — set when Blend Now is triggered from any source;
  // renders CheckoutScreen in blend-now mode before dispatching to preparation
  const [blendNowOrder, setBlendNowOrder] = useState<ScheduledOrder | null>(
    null,
  );

  // Order Confirmed Screen — shown after successful schedule payment
  const [confirmedOrder, setConfirmedOrder] = useState<ScheduledOrder | null>(
    null,
  );

  // Active scheduled order ID for tracking completion in SuccessPopup
  const [activeScheduledOrderId, setActiveScheduledOrderId] = useState<
    string | undefined
  >(undefined);

  // Proximity banner state
  const [proximityBanner, setProximityBanner] = useState<{
    show: boolean;
    kioskName: string;
  } | null>(null);

  // ── Reminder polling — checks every 30 seconds ──────────────────────────────
  useEffect(() => {
    const checkReminders = () => {
      if (!currentUser) return;
      const orders = loadScheduledOrders();
      const now = Date.now();

      for (const order of orders) {
        if (
          order.status !== "scheduled" &&
          order.status !== "scheduled_paid" &&
          order.status !== "confirmed"
        )
          continue;
        if (order.memberEmail !== currentUser.email) continue;
        const pickup = new Date(order.scheduledTime).getTime();
        const diffMs = pickup - now;
        const diffMins = diffMs / 60000;

        // AT SCHEDULED TIME: within 2 minutes past or 2 minutes before
        const keyAtTime = `${LS_REMINDER_PREFIX}attime_${order.id}`;
        if (
          diffMins >= -2 &&
          diffMins <= 2 &&
          !localStorage.getItem(keyAtTime)
        ) {
          localStorage.setItem(keyAtTime, "1");
          setActiveReminder({ orderId: order.id, type: "attime", order });
          return;
        }

        // 15-min reminder: 13–17 min before
        const key15min = `${LS_REMINDER_PREFIX}15min_${order.id}`;
        if (
          diffMins >= 13 &&
          diffMins <= 17 &&
          !localStorage.getItem(key15min)
        ) {
          localStorage.setItem(key15min, "1");
          setActiveReminder({ orderId: order.id, type: "15min", order });
          return;
        }

        // 1-hour reminder window: 57–63 min before
        const key1hr = `${LS_REMINDER_PREFIX}1hr_${order.id}`;
        if (diffMins >= 57 && diffMins <= 63 && !localStorage.getItem(key1hr)) {
          localStorage.setItem(key1hr, "1");
          setActiveReminder({ orderId: order.id, type: "1hr", order });
          return;
        }
      }
    };

    // Run immediately, then every 30 seconds
    if (!reminderCheckRef.current) {
      reminderCheckRef.current = true;
      checkReminders();
    }
    const interval = setInterval(checkReminders, 30000);
    return () => clearInterval(interval);
  }, [currentUser]);

  // ── Proximity-based auto-trigger — polls GPS every 30 seconds for members ──
  useEffect(() => {
    // Only run for authenticated members, never for guests
    if (!currentUser || !navigator.geolocation) return;

    const checkProximity = () => {
      const orders = loadScheduledOrders();
      const now = Date.now();

      // Filter to this member's scheduled (not yet confirmed/cancelled) orders within 30-min window
      const eligibleOrders = orders.filter((o) => {
        if (o.memberEmail !== currentUser.email) return false;
        if (o.status !== "scheduled" && o.status !== "scheduled_paid")
          return false;
        const msUntil = new Date(o.scheduledTime).getTime() - now;
        const minsUntil = msUntil / 60000;
        return minsUntil <= 30 && minsUntil > 0;
      });

      if (eligibleOrders.length === 0) return;

      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const { latitude, longitude } = pos.coords;

          for (const order of eligibleOrders) {
            // Skip if already proximity-triggered
            const flag = `${LS_PROXIMITY_PREFIX}${order.id}`;
            if (localStorage.getItem(flag)) continue;

            // Check distance to all 5 kiosks
            const kioskEntries = Object.entries(kioskCoords) as [
              string,
              { lat: number; lng: number },
            ][];
            for (const [kioskIdStr, coords] of kioskEntries) {
              const dist = haversineDistance(
                latitude,
                longitude,
                coords.lat,
                coords.lng,
              );
              if (dist <= 150) {
                // Within 150 metres — route through Checkout (Blend Now flow) or direct to dispensing if already paid
                localStorage.setItem(flag, "1");

                // Find kiosk name for the banner
                const kioskId = Number.parseInt(kioskIdStr, 10);
                const kiosk = kiosks.find((k) => k.id === kioskId);
                const kioskName = kiosk ? kiosk.name : "the kiosk";

                setProximityBanner({ show: true, kioskName });
                // Auto-dismiss banner after 5 seconds
                setTimeout(() => setProximityBanner(null), 5000);

                if (order.status === "scheduled_paid") {
                  // Already paid — go directly to dispensing
                  updateOrderStatus(order.id, "confirmed");
                  localStorage.removeItem(
                    `${LS_REMINDER_PREFIX}1hr_${order.id}`,
                  );
                  localStorage.removeItem(
                    `${LS_REMINDER_PREFIX}15min_${order.id}`,
                  );
                  localStorage.removeItem(
                    `${LS_REMINDER_PREFIX}attime_${order.id}`,
                  );
                  setReminderSuccessCart(order.cart);
                } else {
                  // Not yet paid — redirect to Blend Now Checkout
                  setBlendNowOrder(order);
                }
                break; // Only trigger once per order
              }
            }
          }
        },
        () => {
          // Silently ignore geolocation errors / permission denied
        },
        { enableHighAccuracy: true, timeout: 10000 },
      );
    };

    // Run immediately, then every 30 seconds
    checkProximity();
    const interval = setInterval(checkProximity, 30000);
    return () => clearInterval(interval);
  }, [currentUser]);

  const handleReminderDismiss = () => setActiveReminder(null);

  const handleReminderCancel = () => {
    if (activeReminder) {
      updateOrderStatus(activeReminder.orderId, "cancelled");
    }
    setActiveReminder(null);
  };

  // Reschedule from reminder — navigate to scheduled orders to use the calendar
  const [reminderRescheduleOrder, setReminderRescheduleOrder] =
    useState<ScheduledOrder | null>(null);

  const handleReminderReschedule = () => {
    if (activeReminder) {
      setReminderRescheduleOrder(activeReminder.order);
    }
    setActiveReminder(null);
  };

  const handleReminderRescheduleConfirm = (iso: string) => {
    if (!reminderRescheduleOrder) return;
    const orders = loadScheduledOrders();
    const idx = orders.findIndex((o) => o.id === reminderRescheduleOrder.id);
    if (idx >= 0) {
      orders[idx].scheduledTime = iso;
      // Preserve paid status on reschedule
      orders[idx].status =
        orders[idx].status === "scheduled_paid"
          ? "scheduled_paid"
          : "scheduled";
      saveScheduledOrders(orders);
    }
    setReminderRescheduleOrder(null);
  };

  const handleReminderStartBlending = () => {
    if (activeReminder) {
      const order = activeReminder.order;
      if (order.status === "scheduled_paid") {
        // Already paid — go directly to dispensing, no checkout needed
        updateOrderStatus(order.id, "confirmed");
        localStorage.removeItem(`${LS_REMINDER_PREFIX}1hr_${order.id}`);
        localStorage.removeItem(`${LS_REMINDER_PREFIX}15min_${order.id}`);
        localStorage.removeItem(`${LS_REMINDER_PREFIX}attime_${order.id}`);
        localStorage.removeItem(`${LS_PROXIMITY_PREFIX}${order.id}`);
        setReminderSuccessCart(order.cart);
      } else {
        // Not paid — route through Checkout
        setBlendNowOrder(order);
      }
    }
    setActiveReminder(null);
  };

  // Called when user completes payment in Blend Now checkout mode
  const handleBlendNowPaymentSuccess = (
    orderId: string,
    orderCart: CartItem[],
  ) => {
    // 1. Update order status to 'confirmed' (preparation started)
    updateOrderStatus(orderId, "confirmed");

    // 2. Clear all reminder localStorage keys for this order
    localStorage.removeItem(`${LS_REMINDER_PREFIX}1hr_${orderId}`);
    localStorage.removeItem(`${LS_REMINDER_PREFIX}15min_${orderId}`);
    localStorage.removeItem(`${LS_REMINDER_PREFIX}attime_${orderId}`);
    localStorage.removeItem(`${LS_PROXIMITY_PREFIX}${orderId}`);

    // 3. Dismiss any active reminder banner for this order
    if (activeReminder && activeReminder.orderId === orderId) {
      setActiveReminder(null);
    }

    // 4. Clear blendNowOrder state
    setBlendNowOrder(null);

    // 5. Track order ID for completion marking
    setActiveScheduledOrderId(orderId);

    // 6. Set reminderSuccessCart to trigger SuccessPopup (3-station animation)
    setReminderSuccessCart(orderCart);
  };

  const handleSchedulePaymentSuccess = (order: ScheduledOrder) => {
    setConfirmedOrder(order);
    navigate("orderconfirmed");
  };

  // When blendNowOrder is set from reminder or proximity trigger, auto-navigate to checkout
  useEffect(() => {
    if (blendNowOrder) {
      setCurrentScreen("checkout");
    }
  }, [blendNowOrder]);

  const addToCart = (
    drinkId: number | string,
    scoopSelection: 0 | 1 | 2 = 0,
    qty = 1,
  ) => {
    setCart((prev) => {
      const totalItems = prev.reduce((s, c) => s + c.qty, 0);
      const remaining = 3 - totalItems;
      if (remaining <= 0) return prev;
      const addQty = Math.min(qty, remaining);
      const existing = prev.find(
        (c) => c.drinkId === drinkId && c.scoopSelection === scoopSelection,
      );
      if (existing) {
        return prev.map((c) =>
          c.drinkId === drinkId && c.scoopSelection === scoopSelection
            ? { ...c, qty: c.qty + addQty }
            : c,
        );
      }
      return [...prev, { drinkId, scoopSelection, qty: addQty }];
    });
  };

  const addCustomDrinkToCart = (
    drink: CustomDrink,
    scoopSelection: 0 | 1 | 2,
  ) => {
    setCustomDrinks((prev) => {
      const exists = prev.find((d) => d.id === drink.id);
      if (exists) return prev;
      return [...prev, drink];
    });
    addToCart(drink.id, scoopSelection, 1);
  };

  const clearCart = () => setCart([]);

  const updateCartQty = (drinkId: number | string, newQty: number) => {
    if (newQty <= 0) {
      setCart((prev) => prev.filter((c) => c.drinkId !== drinkId));
    } else {
      setCart((prev) => {
        const others = prev.filter((c) => c.drinkId !== drinkId);
        const othersTotal = others.reduce((s, c) => s + c.qty, 0);
        const maxForThis = 3 - othersTotal;
        const clampedQty = Math.min(newQty, maxForThis);
        return prev.map((c) =>
          c.drinkId === drinkId ? { ...c, qty: clampedQty } : c,
        );
      });
    }
  };

  const removeCartItem = (drinkId: number | string) => {
    setCart((prev) => prev.filter((c) => c.drinkId !== drinkId));
  };

  const handleLogin = (user: CurrentUser) => {
    setCurrentUser(user);
    setGuestMode(false);
  };

  const handleRegister = (user: RegisteredUser) => {
    setRegisteredUsers((prev) => [...prev, user]);
    setCurrentUser({ fullName: user.fullName, email: user.email });
    setGuestMode(false);
  };

  const handleGuest = () => {
    setCurrentUser(null);
    setGuestMode(true);
    setCurrentScreen("menu");
  };

  const renderScreen = (screen: Screen) => {
    switch (screen) {
      case "home":
        return (
          <HomeScreen
            onNavigate={navigate}
            registeredUsers={registeredUsers}
            onLogin={handleLogin}
            onGuest={handleGuest}
          />
        );
      case "menu":
        return (
          <MenuScreen
            cart={cart}
            customDrinks={customDrinks}
            onAddToCart={addToCart}
            onNavigate={navigate}
            currentUser={currentUser}
            guestMode={guestMode}
            onUpdateCartQty={updateCartQty}
            onRemoveCartItem={removeCartItem}
            onClearCart={clearCart}
            onResetCustomDrink={resetCustomDrink}
          />
        );
      case "checkout":
      case "success":
        return (
          <CheckoutScreen
            cart={cart}
            customDrinks={customDrinks}
            onNavigate={navigate}
            onClearCart={clearCart}
            guestMode={guestMode}
            currentUser={currentUser}
            blendNowOrder={blendNowOrder}
            onBlendNowPaymentSuccess={handleBlendNowPaymentSuccess}
            onSchedulePaymentSuccess={handleSchedulePaymentSuccess}
          />
        );
      case "map":
        return <MapScreen onNavigate={navigate} />;
      case "settings":
        return (
          <SettingsScreen onNavigate={navigate} currentUser={currentUser} />
        );
      case "forgotpassword":
        return <ForgotPasswordScreen onNavigate={navigate} />;
      case "register":
        return (
          <RegisterScreen onNavigate={navigate} onRegister={handleRegister} />
        );
      case "aboutus":
        return <AboutUsScreen onNavigate={navigate} />;
      case "reportbug":
        return <ReportBugScreen onNavigate={navigate} />;
      case "reviewrating":
        return <ReviewRatingScreen onNavigate={navigate} />;
      case "scheduledorders":
        return (
          <ScheduledOrdersScreen
            onNavigate={navigate}
            currentUser={currentUser}
            customDrinks={customDrinks}
            onBlendNow={(order) => {
              // Only called for unpaid orders — route through Checkout (Blend Now mode)
              setBlendNowOrder(order);
              setCurrentScreen("checkout");
            }}
          />
        );
      case "custombuilder":
        return (
          <CustomBuilderScreen
            customDrink={customDrink}
            onUpdate={updateCustomDrink}
            onNavigate={navigate}
            onAddCustomDrinkToCart={addCustomDrinkToCart}
          />
        );
      case "orderhistory":
        return (
          <OrderHistoryScreen onNavigate={navigate} currentUser={currentUser} />
        );
      case "orderconfirmed":
        return confirmedOrder ? (
          <OrderConfirmedScreen
            order={confirmedOrder}
            onNavigate={(s) => {
              setConfirmedOrder(null);
              navigate(s);
            }}
          />
        ) : (
          <HomeScreen
            onNavigate={navigate}
            registeredUsers={registeredUsers}
            onLogin={handleLogin}
            onGuest={handleGuest}
          />
        );
      default:
        return (
          <HomeScreen
            onNavigate={navigate}
            registeredUsers={registeredUsers}
            onLogin={handleLogin}
            onGuest={handleGuest}
          />
        );
    }
  };

  return (
    <div
      className="min-h-screen font-poppins flex flex-col items-center justify-center py-10"
      style={{
        background:
          "linear-gradient(135deg, #1F3D2B 0%, #2D5A3D 50%, #1F3D2B 100%)",
      }}
    >
      {/* Presentation heading — outside the phone frame */}
      <div className="text-center mb-8">
        <h1
          className="text-3xl font-bold tracking-wide"
          style={{ color: "#FFFFFF", letterSpacing: "0.04em" }}
        >
          Protein Hulk User Application Interface
        </h1>
        <div className="mt-3 flex items-center justify-center gap-3">
          <div
            className="h-px w-16 rounded-full"
            style={{ background: "rgba(255,255,255,0.3)" }}
          />
          <span
            className="text-sm font-medium"
            style={{ color: "rgba(255,255,255,0.55)", letterSpacing: "0.15em" }}
          >
            PRESENTATION DEMO
          </span>
          <div
            className="h-px w-16 rounded-full"
            style={{ background: "rgba(255,255,255,0.3)" }}
          />
        </div>
      </div>

      {/* Single centered phone frame */}
      <PhoneFrame>
        {/* Reminder banner — inside phone frame, absolute top */}
        <AnimatePresence>
          {activeReminder && (
            <div className="absolute top-0 left-0 right-0 z-[100]">
              <ReminderBanner
                reminder={activeReminder}
                onDismiss={handleReminderDismiss}
                onCancel={handleReminderCancel}
                onReschedule={handleReminderReschedule}
                onStartBlending={handleReminderStartBlending}
              />
            </div>
          )}
        </AnimatePresence>

        {/* Proximity banner — inside phone frame, absolute top */}
        <AnimatePresence>
          {proximityBanner?.show && (
            <div className="absolute top-0 left-0 right-0 z-[110]">
              <ProximityBanner
                kioskName={proximityBanner.kioskName}
                onClose={() => setProximityBanner(null)}
              />
            </div>
          )}
        </AnimatePresence>

        {/* Reminder reschedule calendar overlay — inside phone frame */}
        <AnimatePresence>
          {reminderRescheduleOrder && (
            <div className="absolute inset-0 z-[150]">
              <CalendarPickerModal
                onConfirm={handleReminderRescheduleConfirm}
                onCancel={() => setReminderRescheduleOrder(null)}
              />
            </div>
          )}
        </AnimatePresence>

        {/* Reminder-triggered dispensing animation — inside phone frame */}
        <AnimatePresence>
          {reminderSuccessCart && (
            <SuccessPopup
              cart={reminderSuccessCart}
              customDrinks={customDrinks}
              guestMode={false}
              scheduledOrderId={activeScheduledOrderId}
              onDone={() => {
                setReminderSuccessCart(null);
                setActiveScheduledOrderId(undefined);
              }}
            />
          )}
        </AnimatePresence>

        {/* Screen content */}
        <AnimatePresence mode="wait">
          <motion.div
            key={currentScreen}
            className="w-full h-full"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.18 }}
          >
            {renderScreen(currentScreen)}
          </motion.div>
        </AnimatePresence>
      </PhoneFrame>

      {/* Footer */}
      <footer className="text-center py-4 text-xs text-gray-500">
        © {new Date().getFullYear()}. Built with ❤️ using{" "}
        <a
          href={`https://caffeine.ai?utm_source=caffeine-footer&utm_medium=referral&utm_content=${encodeURIComponent(window.location.hostname)}`}
          target="_blank"
          rel="noopener noreferrer"
          className="font-medium hover:underline"
          style={{ color: "#3F8F57" }}
        >
          caffeine.ai
        </a>
      </footer>
    </div>
  );
}
