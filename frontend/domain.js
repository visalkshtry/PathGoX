export const DINING_URL =
  "https://www.uwgb.edu/dining/green-bay/uwgb-dining-app/";
export const LOCATIONS = [
  {
    id: "union",
    name: "University Union",
    detail: "Main entrance · proposed handoff",
  },
  {
    id: "library",
    name: "Cofrin Library",
    detail: "Main entrance · proposed handoff",
  },
  {
    id: "housing",
    name: "Housing Community Center",
    detail: "Main entrance · proposed handoff",
  },
  {
    id: "kress",
    name: "Kress Events Center",
    detail: "Main entrance · proposed handoff",
  },
  {
    id: "mac",
    name: "Mary Ann Cofrin Hall",
    detail: "Main entrance · proposed handoff",
  },
];
export const PICKUP_LOCATIONS = [
  { id: "phoenix-club", name: "Phoenix Club" },
  { id: "social-house", name: "Social House" },
  { id: "einstein-bros-bagels", name: "Einstein Bros. Bagels" },
  { id: "char-and-co", name: "Char & Co." },
  { id: "sushi-do", name: "Sushi DO" },
  { id: "garden-cafe", name: "Garden Café" },
  { id: "wood-hall-market", name: "Wood Hall Market" },
  ...LOCATIONS,
];
export const MENU = [
  // Transcribed from the supplied Phoenix Club screenshots (IMG_9238–IMG_9244).
  // null means the screenshot did not show a price, rather than a free item.
  {
    id: "pc-combo-meals",
    name: "PC Combo Meals",
    category: "Combo Meals",
    price: null,
  },
  {
    id: "walking-tacos",
    name: "Walking Tacos",
    category: "Eats",
    price: 6.5,
  },
  {
    id: "pull-apart-cinnamon-roll",
    name: "Pull Apart Cinnamon Roll",
    category: "Eats",
    price: 2.5,
  },
  {
    id: "chicken-wings",
    name: "Chicken Wings",
    category: "Eats",
    price: 6,
  },
  {
    id: "mac-n-cheese",
    name: "Mac N Cheese",
    category: "Eats",
    price: 4.5,
  },
  {
    id: "tailgate-trio",
    name: "Tailgate Trio",
    category: "Eats",
    price: 3,
  },
  {
    id: "mini-corn-dogs",
    name: "Mini Corn Dogs",
    category: "Eats",
    price: 6,
  },
  {
    id: "mozzarella-egg-rolls",
    name: "Mozzarella Egg Rolls",
    category: "Eats",
    price: 6,
  },
  {
    id: "cheese-half",
    name: "Cheese Half",
    category: "Pizza",
    price: 6,
  },
  {
    id: "phoenix-stix",
    name: "Phoenix Stix",
    category: "Pizza",
    price: 7.25,
  },
  {
    id: "pepperoni-half",
    name: "Pepperoni Half",
    category: "Pizza",
    price: 6,
  },
  {
    id: "sausage-half",
    name: "Sausage Half",
    category: "Pizza",
    price: 6,
  },
  {
    id: "cheese-whole",
    name: "Cheese Whole",
    category: "Pizza",
    price: 10,
  },
  {
    id: "pepperoni-whole",
    name: "Pepperoni Whole",
    category: "Pizza",
    price: 10,
  },
  {
    id: "sausage-whole",
    name: "Sausage Whole",
    category: "Pizza",
    price: 10,
  },
  {
    id: "three-cookies",
    name: "3 Cookies",
    category: "Sweets",
    price: 5,
  },
  {
    id: "peanut-butter-bar",
    name: "Peanut Butter Bar",
    category: "Sweets",
    price: 2,
  },
  {
    id: "cookie-single",
    name: "Cookie Single",
    category: "Sweets",
    price: 2,
  },
  {
    id: "fruit-cup",
    name: "Fruit Cup",
    category: "Snacks",
    price: 2,
  },
  {
    id: "nachos",
    name: "Nachos",
    category: "Snacks",
    price: 3,
  },
  {
    id: "cheetos",
    name: "Cheetos",
    category: "Snacks",
    price: 2,
  },
  {
    id: "lays-original",
    name: "Lays Original",
    category: "Snacks",
    price: 2,
  },
  {
    id: "cool-ranch-doritos",
    name: "Cool Ranch Doritos",
    category: "Snacks",
    price: 2,
  },
  {
    id: "nacho-cheese-doritos",
    name: "Nacho Cheese Doritos",
    category: "Snacks",
    price: 2,
  },
  {
    id: "bubblr-blood-orange-mango",
    name: "Bubblr Blood Orange Mango",
    category: "Drinks",
    price: 2.75,
  },
  {
    id: "bubblr-triple-berry-breeze",
    name: "Bubblr Triple Berry Breeze",
    category: "Drinks",
    price: 2.75,
  },
  {
    id: "bottled-water",
    name: "Bottled Water",
    category: "Drinks",
    price: 1.5,
  },
  {
    id: "gatorade-cool-blue",
    name: "Gatorade Cool Blue",
    category: "Drinks",
    price: 3.25,
  },
  {
    id: "gatorade-fruit-punch",
    name: "Gatorade Fruit Punch",
    category: "Drinks",
    price: 3.25,
  },
  {
    id: "cherry-pepsi",
    name: "Cherry Pepsi",
    category: "Drinks",
    price: 1.5,
  },
  {
    id: "diet-pepsi",
    name: "Diet Pepsi",
    category: "Drinks",
    price: 1.5,
  },
  {
    id: "doc",
    name: "DOC",
    category: "Drinks",
    price: 1.5,
  },
  {
    id: "mountain-dew",
    name: "Mountain Dew",
    category: "Drinks",
    price: 1.5,
  },
  {
    id: "mug-root-beer",
    name: "Mug Root Beer",
    category: "Drinks",
    price: 1.5,
  },
  {
    id: "pepsi",
    name: "Pepsi",
    category: "Drinks",
    price: 1.5,
  },
  {
    id: "starry",
    name: "Starry",
    category: "Drinks",
    price: 1.5,
  },
  {
    id: "diet-mountain-dew",
    name: "Diet Mountain Dew",
    category: "Drinks",
    price: 1.5,
  },
  {
    id: "bubblr-cranberry-grapefruit",
    name: "Bubblr Cranberry Grapefruit",
    category: "Drinks",
    price: 2.75,
  },
  {
    id: "bubblr-orange-dream",
    name: "Bubblr Orange Dream",
    category: "Drinks",
    price: 2.75,
  },
  {
    id: "gatorade-glacier-cherry",
    name: "Gatorade Glacier Cherry",
    category: "Drinks",
    price: 3.25,
  },
  {
    id: "hot-chocolate",
    name: "Hot Chocolate",
    category: "Drinks",
    price: 2.5,
  },
  {
    id: "no-drink-campus-cupboard",
    name: "No Drink-Donate to Campus Cupboard",
    category: "Drinks",
    price: null,
  },
];
export const isPricedItem = (item) =>
  Number.isFinite(item?.price) && item.price >= 0;
export const MENU_PHOTOS = {
  Eats: { src: "assets/menu-eats.webp", alt: "Illustrative Eats category food photo" },
  Pizza: { src: "assets/menu-pizza.webp", alt: "Illustrative Pizza category food photo" },
  Sweets: { src: "assets/menu-sweets.webp", alt: "Illustrative Sweets category food photo" },
  Snacks: { src: "assets/menu-snacks.webp", alt: "Illustrative Snacks category food photo" },
  Drinks: { src: "assets/menu-drinks.webp", alt: "Illustrative Drinks category beverage photo" },
};
export const STAGES = [
  "requested",
  "accepted",
  "picked_up",
  "en_route",
  "arrived",
  "delivered",
];
export const LABELS = {
  requested: "Request received",
  accepted: "Team confirmed",
  picked_up: "Picked up",
  en_route: "On the way",
  arrived: "Ready for handoff",
  delivered: "Delivered",
  cancelled: "Cancelled",
};
export const money = (() => {
  const fmt = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
  return (n) => fmt.format(n);
})();
export const locationName = (id) =>
  PICKUP_LOCATIONS.find((l) => l.id === id)?.name || "Unknown location";
export function validateRequest(input, { live = false } = {}) {
  if (!input || typeof input !== "object" || Array.isArray(input))
    throw new Error("Invalid delivery request.");
  const str = (v, max) => (typeof v === "string" ? v.trim().slice(0, max) : "");
  const pickup = str(input.pickup, 40),
    destination = str(input.destination, 40);
  if (
    !PICKUP_LOCATIONS.some((l) => l.id === pickup) ||
    !LOCATIONS.some((l) => l.id === destination)
  )
    throw new Error("Choose a campus pickup and destination.");
  if (pickup === destination)
    throw new Error("Choose a destination different from your pickup.");
  const name = str(input.name, 60),
    reference = str(input.reference, 80),
    notes = str(input.notes, 300);
  if (name.length < 2)
    throw new Error("Enter a first name with at least two characters.");
  if (live && !reference)
    throw new Error(
      "Enter the order reference from your existing dining order.",
    );
  const items = Array.isArray(input.items)
    ? input.items
        .slice(0, MENU.length)
        .map((i) => ({ id: str(i?.id, 30), qty: Number(i?.qty) }))
    : [];
  if (
    items.some(
      (i) =>
        !MENU.some((m) => m.id === i.id && isPricedItem(m)) ||
        !Number.isInteger(i.qty) ||
        i.qty < 1 ||
        i.qty > 10,
    )
  )
    throw new Error("Check the items in your bag.");
  if (live && items.length)
    throw new Error(
      "Menu items cannot be submitted as real dining orders.",
    );
  return {
    pickup,
    destination,
    name,
    reference,
    notes,
    items,
    source: live ? "manual-dining-reference" : "demo",
  };
}
export function canTransition(from, to, { customer = false } = {}) {
  if (customer)
    return ["requested", "accepted"].includes(from) && to === "cancelled";
  if (to === "cancelled") return !["delivered", "cancelled"].includes(from);
  return STAGES.indexOf(from) >= 0 && STAGES[STAGES.indexOf(from) + 1] === to;
}
