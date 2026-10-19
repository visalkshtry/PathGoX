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
export const MENU = [
  {
    id: "bowl",
    name: "The Green Bay bowl",
    category: "Bowls",
    desc: "Roasted veggies, grains & a little crunch.",
    price: 8.5,
    art: "bowl",
    tags: "Plant-based",
  },
  {
    id: "pizza",
    name: "Study-break pizza",
    category: "Pizza",
    desc: "A classic slice with basil & mozzarella.",
    price: 4.5,
    art: "pizza",
    tags: "Vegetarian",
  },
  {
    id: "wrap",
    name: "Between-classes wrap",
    category: "Wraps",
    desc: "Greens, grilled chicken & herb dressing.",
    price: 7.25,
    art: "wrap",
    tags: "Campus favorite",
  },
  {
    id: "coffee",
    name: "Your usual iced latte",
    category: "Drinks",
    desc: "Espresso over ice. A fresh start, delivered.",
    price: 4.75,
    art: "coffee",
    tags: "Coffee break",
  },
];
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
export const money = (n) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(
    n,
  );
export const locationName = (id) =>
  LOCATIONS.find((l) => l.id === id)?.name || "Unknown location";
export function validateRequest(input, { live = false } = {}) {
  if (!input || typeof input !== "object" || Array.isArray(input))
    throw new Error("Invalid delivery request.");
  const str = (v, max) => (typeof v === "string" ? v.trim().slice(0, max) : "");
  const pickup = str(input.pickup, 40),
    destination = str(input.destination, 40);
  if (
    !LOCATIONS.some((l) => l.id === pickup) ||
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
        .slice(0, 10)
        .map((i) => ({ id: str(i?.id, 30), qty: Number(i?.qty) }))
    : [];
  if (
    items.some(
      (i) =>
        !MENU.some((m) => m.id === i.id) ||
        !Number.isInteger(i.qty) ||
        i.qty < 1 ||
        i.qty > 10,
    )
  )
    throw new Error("Check the items in your bag.");
  if (live && items.length)
    throw new Error(
      "Sample menu items cannot be submitted as real dining orders.",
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
