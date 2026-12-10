export const DINING_URL =
  "https://www.uwgb.edu/dining/green-bay/uwgb-dining-app/";
// Robot deliveries run on one approved route only: Phoenix Club (University Union)
// to the front entrance of Keith A. Pamperin Hall.
export const LOCATIONS = [
  {
    id: "pamperin",
    name: "Keith A. Pamperin Hall",
    detail: "Front entrance · robot handoff",
  },
];
export const PICKUP_LOCATIONS = [
  { id: "phoenix-club", name: "Phoenix Club (University Union)" },
];
export const MENU = [
  // Transcribed from the supplied Phoenix Club screenshots (IMG_9238–IMG_9244).
  // null means the screenshot did not show a price, rather than a free item.
  // Only items with a real photo are listed (PC Combo Meals, Tailgate Trio, Starry, Bubblr Orange
  // Dream and the Campus Cupboard donation are left out until they have one).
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
];
export const isPricedItem = (item) =>
  Number.isFinite(item?.price) && item.price >= 0;
// One photo per menu item (thumb = 432 px copy for phones and the bag): Wikimedia Commons (free licences) or a product image supplied by
// the PathGo team (no source link). Credits are shown in the footer.
export const MENU_PHOTOS = {
  "walking-tacos": { src: "assets/menu/walking-tacos-team.webp", thumb: "assets/menu/walking-tacos-team-sm.webp", alt: "Walking taco: Nacho Cheese Doritos bag filled with taco meat, lettuce and tomato", credit: "Photo supplied by the PathGo team" },
  "pull-apart-cinnamon-roll": { src: "assets/menu/pull-apart-cinnamon-roll-0.webp", thumb: "assets/menu/pull-apart-cinnamon-roll-0-sm.webp", alt: "Cinnamon pull-apart bread in a loaf pan", credit: "Neil Conway from Oakland, USA · CC BY 2.0", source: "https://commons.wikimedia.org/wiki/File:Cinnamon_Pull-Apart_Bread_(5795920810).jpg" },
  "chicken-wings": { src: "assets/menu/chicken-wings-5.webp", thumb: "assets/menu/chicken-wings-5-sm.webp", alt: "Bowl of saucy buffalo chicken wings", credit: "stef yau · CC BY 2.0", source: "https://commons.wikimedia.org/wiki/File:Homemade_buffalo_wings.jpg" },
  "mac-n-cheese": { src: "assets/menu/mac-n-cheese-0.webp", thumb: "assets/menu/mac-n-cheese-0-sm.webp", alt: "Bowl of macaroni and cheese", credit: "Stuart Spivack from Cleveland, Ohio, USA · CC BY-SA 2.0", source: "https://commons.wikimedia.org/wiki/File:Flickr_stuart_spivack_173603796--Macaroni_and_cheese.jpg" },
  "mini-corn-dogs": { src: "assets/menu/mini-corn-dogs-1.webp", thumb: "assets/menu/mini-corn-dogs-1-sm.webp", alt: "Mini corn dogs with dipping sauces", credit: "Missvain · CC BY 4.0", source: "https://commons.wikimedia.org/wiki/File:Super_Bowl_LVII_party_-_February_2023_-_Sarah_Stierch_06.jpg" },
  "mozzarella-egg-rolls": { src: "assets/menu/mozzarella-egg-rolls-1.webp", thumb: "assets/menu/mozzarella-egg-rolls-1-sm.webp", alt: "Plate of golden fried egg rolls", credit: "HungryHuy · CC BY 2.0", source: "https://commons.wikimedia.org/wiki/File:Plate_of_fried_egg_rolls_and_green_lettuce.jpg" },
  "cheese-half": { src: "assets/menu/cheese2-0.webp", thumb: "assets/menu/cheese2-0-sm.webp", alt: "Slice of cheese pizza", credit: "Missvain · CC0", source: "https://commons.wikimedia.org/wiki/File:Acre_Pizza_-_October_2024_-_Sarah_Stierch.jpg" },
  "cheese-whole": { src: "assets/menu/cheese2-0.webp", thumb: "assets/menu/cheese2-0-sm.webp", alt: "Slice of cheese pizza", credit: "Missvain · CC0", source: "https://commons.wikimedia.org/wiki/File:Acre_Pizza_-_October_2024_-_Sarah_Stierch.jpg" },
  "phoenix-stix": { src: "assets/menu/phoenix-stix-5.webp", thumb: "assets/menu/phoenix-stix-5-sm.webp", alt: "Breadsticks with cheese and marinara dips", credit: "Missvain · CC BY 4.0", source: "https://commons.wikimedia.org/wiki/File:Noble_Roman%27s_Craft_Pizza_%26_Pub,_Greenwood_-_June_2022_-_Sarah_Stierch_07.jpg" },
  "pepperoni-half": { src: "assets/menu/pepperoni-pizza-4.webp", thumb: "assets/menu/pepperoni-pizza-4-sm.webp", alt: "Pepperoni pizza", credit: "BullDawg2021 · CC BY 4.0", source: "https://commons.wikimedia.org/wiki/File:Pepperoni_Pizza_from_Fellini%E2%80%99s_Pizza.jpg" },
  "pepperoni-whole": { src: "assets/menu/pepperoni-pizza-4.webp", thumb: "assets/menu/pepperoni-pizza-4-sm.webp", alt: "Pepperoni pizza", credit: "BullDawg2021 · CC BY 4.0", source: "https://commons.wikimedia.org/wiki/File:Pepperoni_Pizza_from_Fellini%E2%80%99s_Pizza.jpg" },
  "sausage-half": { src: "assets/menu/sausage-pizza-3.webp", thumb: "assets/menu/sausage-pizza-3-sm.webp", alt: "Sausage pizza", credit: "Willis Lam · CC BY-SA 2.0", source: "https://commons.wikimedia.org/wiki/File:Blaze_Pizza_Sausage_Pizza_(23790276778).jpg" },
  "sausage-whole": { src: "assets/menu/sausage-pizza-3.webp", thumb: "assets/menu/sausage-pizza-3-sm.webp", alt: "Sausage pizza", credit: "Willis Lam · CC BY-SA 2.0", source: "https://commons.wikimedia.org/wiki/File:Blaze_Pizza_Sausage_Pizza_(23790276778).jpg" },
  "three-cookies": { src: "assets/menu/cookies-3.webp", thumb: "assets/menu/cookies-3-sm.webp", alt: "Chocolate chip cookies", credit: "Mshuang2 · CC0", source: "https://commons.wikimedia.org/wiki/File:Chocolate_chip_cookies_on_cutting_board.jpg" },
  "cookie-single": { src: "assets/menu/cookies-1.webp", thumb: "assets/menu/cookies-1-sm.webp", alt: "A single chocolate chip cookie", credit: "Evan-Amos · Public domain", source: "https://commons.wikimedia.org/wiki/File:Choc-Chip-Cookie.jpg" },
  "peanut-butter-bar": { src: "assets/menu/peanut-butter-bar-0.webp", thumb: "assets/menu/peanut-butter-bar-0-sm.webp", alt: "Chocolate-topped peanut butter bar", credit: "Neil Conway from Oakland, USA · CC BY 2.0", source: "https://commons.wikimedia.org/wiki/File:Peanut_Butter_Bars_(5003008016).jpg" },
  "fruit-cup": { src: "assets/menu/fruit-cup-2.webp", thumb: "assets/menu/fruit-cup-2-sm.webp", alt: "Cup of mixed fresh fruit", credit: "Akashdoley13 · CC BY-SA 4.0", source: "https://commons.wikimedia.org/wiki/File:Fruit_salad_in_tezpur_university.jpg" },
  "nachos": { src: "assets/menu/nachos-2.webp", thumb: "assets/menu/nachos-2-sm.webp", alt: "Tortilla chips with melted cheese and jalapeños", credit: "chee.hong from Kuala Lumpur, Malaysia · CC BY 2.0", source: "https://commons.wikimedia.org/wiki/File:Nachos-cheese_(cropped).jpg" },
  "cheetos": { src: "assets/menu/cheetos-4.webp", thumb: "assets/menu/cheetos-4-sm.webp", alt: "Crunchy Cheetos", credit: "Jeff Eaton · CC BY-SA 2.0", source: "https://commons.wikimedia.org/wiki/File:Cheetos_(5584983545).jpg" },
  "lays-original": { src: "assets/menu/lays-1.webp", thumb: "assets/menu/lays-1-sm.webp", alt: "Classic salted potato chips", credit: "Famartin · CC BY-SA 4.0", source: "https://commons.wikimedia.org/wiki/File:2020-07-22_11_14_59_A_sample_of_Lay%27s_Classic_Potato_Chips_in_the_Dulles_section_of_Sterling,_Loudoun_County,_Virginia.jpg" },
  "cool-ranch-doritos": { src: "assets/menu/cool-ranch-doritos.webp", thumb: "assets/menu/cool-ranch-doritos-sm.webp", alt: "Bag of Cool Ranch Doritos tortilla chips", credit: "Product image: Doritos" },
  "nacho-cheese-doritos": { src: "assets/menu/nacho-doritos-0.webp", thumb: "assets/menu/nacho-doritos-0-sm.webp", alt: "Nacho Cheese Doritos", credit: "Larry D. Moore · CC BY 4.0", source: "https://commons.wikimedia.org/wiki/File:Nacho_Cheese_Flavor_Doritos_Ready_to_Party.jpg" },
  "bubblr-blood-orange-mango": { src: "assets/menu/bubblr-blood-orange-mango.webp", thumb: "assets/menu/bubblr-blood-orange-mango-sm.webp", alt: "Can of Bubbl'r Blood Orange Mango Mingl'r sparkling water", credit: "Product image: Bubbl'r" },
  "bubblr-triple-berry-breeze": { src: "assets/menu/bubblr-triple-berry-breeze.webp", thumb: "assets/menu/bubblr-triple-berry-breeze-sm.webp", alt: "Can of Bubbl'r Triple Berry Breez'r sparkling water", credit: "Product image: Bubbl'r" },
  "bubblr-cranberry-grapefruit": { src: "assets/menu/bubblr-cranberry.webp", thumb: "assets/menu/bubblr-cranberry-sm.webp", alt: "Can of Bubbl'r Cranberry Lemon Lime Splash'r sparkling water", credit: "Product image: Bubbl'r" },
  "bottled-water": { src: "assets/menu/water2-4.webp", thumb: "assets/menu/water2-4-sm.webp", alt: "Bottle of water", credit: "Kykywinks · CC BY-SA 4.0", source: "https://commons.wikimedia.org/wiki/File:Plastic_Water_Bottle.jpg" },
  "gatorade-cool-blue": { src: "assets/menu/gatorade-blue-4.webp", thumb: "assets/menu/gatorade-blue-4-sm.webp", alt: "Cool Blue Gatorade bottles", credit: "Mike Mozart from Funny YouTube, USA · CC BY 2.0", source: "https://commons.wikimedia.org/wiki/File:Cool_Blue_Gatorade_(14762309810).jpg" },
  "gatorade-fruit-punch": { src: "assets/menu/gatorade-red-5.webp", thumb: "assets/menu/gatorade-red-5-sm.webp", alt: "Fruit Punch Gatorade bottle", credit: "JeffBedford · CC BY-SA 2.0", source: "https://commons.wikimedia.org/wiki/File:Gatorade_G_Series_(5384370989)_(Fruit_Punch_Gatorade).jpg" },
  "gatorade-glacier-cherry": { src: "assets/menu/glacier-4.webp", thumb: "assets/menu/glacier-4-sm.webp", alt: "Gatorade bottles", credit: "Mike Mozart from Funny YouTube, USA · CC BY 2.0", source: "https://commons.wikimedia.org/wiki/File:Gatorade_(13555950703).jpg" },
  "cherry-pepsi": { src: "assets/menu/cherry-pepsi-1.webp", thumb: "assets/menu/cherry-pepsi-1-sm.webp", alt: "Bottle of Pepsi Wild Cherry", credit: "Bri · CC BY-SA 3.0", source: "https://commons.wikimedia.org/wiki/File:Cherry_Pepsi.jpg" },
  "diet-pepsi": { src: "assets/menu/diet-pepsi-3.webp", thumb: "assets/menu/diet-pepsi-3-sm.webp", alt: "Can of Diet Pepsi", credit: "Bradley Gordon · CC BY 2.0", source: "https://commons.wikimedia.org/wiki/File:An_opened_can_of_diet_pepsi_sitting_on_a_table.jpg" },
  "pepsi": { src: "assets/menu/pepsi4-0.webp", thumb: "assets/menu/pepsi4-0-sm.webp", alt: "Can of Pepsi", credit: "Michael Thomas · CC BY 2.0", source: "https://commons.wikimedia.org/wiki/File:Pepsi_Can.jpg" },
  "doc": { src: "assets/menu/doc-3.webp", thumb: "assets/menu/doc-3-sm.webp", alt: "Can of Dr Pepper", credit: "DYVER · CC BY-SA 4.0", source: "https://commons.wikimedia.org/wiki/File:Dr_Pepper_Dose_2024.jpg" },
  "mountain-dew": { src: "assets/menu/mtn-dew-5.webp", thumb: "assets/menu/mtn-dew-5-sm.webp", alt: "Cans of Mountain Dew", credit: "Jeramey Jannene from Milwaukee, WI, United States of America · CC BY 2.0", source: "https://commons.wikimedia.org/wiki/File:Mountain_Dew_(22104880).jpg" },
  "diet-mountain-dew": { src: "assets/menu/diet-dew-1.webp", thumb: "assets/menu/diet-dew-1-sm.webp", alt: "Can of Diet Mountain Dew", credit: "Thanksolotl · CC BY-SA 4.0", source: "https://commons.wikimedia.org/wiki/File:Diet_Mtn_Dew.jpg" },
  "mug-root-beer": { src: "assets/menu/mug-3.webp", thumb: "assets/menu/mug-3-sm.webp", alt: "Root beer in a glass mug", credit: "Markmark28 · CC BY-SA 4.0", source: "https://commons.wikimedia.org/wiki/File:Root_beer_in_glass_mug.jpg" },
  "hot-chocolate": { src: "assets/menu/hot-chocolate-4.webp", thumb: "assets/menu/hot-chocolate-4-sm.webp", alt: "Cup of hot chocolate", credit: "Unknown author · CC BY-SA 3.0", source: "https://commons.wikimedia.org/wiki/File:Hot_chocolate_p1150797.jpg" },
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
  [...PICKUP_LOCATIONS, ...LOCATIONS].find((l) => l.id === id)?.name || "Unknown location";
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

// Live robot position on an order, reported by the robot gateway while the delivery is moving.
export const LIVE_STATUSES = ["picked_up", "en_route", "arrived"];
const CAMPUS_BOUNDS = { minLat: 44.52, maxLat: 44.545, minLon: -87.935, maxLon: -87.905 };
export function validateLocation(input) {
  const num = (v, min, max, label) => {
    if (typeof v !== "number" || !Number.isFinite(v) || v < min || v > max)
      throw new Error(`Invalid robot ${label}.`);
    return v;
  };
  if (!input || typeof input !== "object") throw new Error("Invalid robot location.");
  const b = CAMPUS_BOUNDS;
  const location = {
    lat: num(input.lat, b.minLat, b.maxLat, "latitude"),
    lon: num(input.lon, b.minLon, b.maxLon, "longitude"),
  };
  if (input.heading !== undefined) location.heading = num(input.heading, 0, 360, "heading");
  if (input.remainingMeters !== undefined)
    location.remainingMeters = Math.round(num(input.remainingMeters, 0, 5000, "distance"));
  if (input.etaSeconds !== undefined)
    location.etaSeconds = Math.round(num(input.etaSeconds, 0, 7200, "ETA"));
  return location;
}
