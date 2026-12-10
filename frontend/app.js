import {
  MENU,
  MENU_PHOTOS,
  isPricedItem,
  LOCATIONS,
  PICKUP_LOCATIONS,
  STAGES,
  LABELS,
  money,
  locationName,
  validateRequest,
  canTransition,
  LIVE_STATUSES,
} from "./domain.js";
import { campusMapSvg, ROUTE_METERS } from "./campus-map.js";
// Extended from Dhok-'s storefront: category filtering, escaped card rendering,
// search, and scroll navigation now connect to a delivery workflow.

// ── DOM cache ──────────────────────────────────────────────────────────────
const $ = (s) => document.querySelector(s);
const storeGrid = $("#storeGrid"),
  searchInput = $("#searchInput"),
  emptyState = $("#emptyState"),
  menuResults = $("#menuResults"),
  bagCount = $("#bagCount"),
  orderCount = $("#orderCount"),
  bagTitle = $("#bagTitle"),
  bagItems = $("#bagItems"),
  referenceHint = $("#referenceHint"),
  checkoutNote = $("#checkoutNote"),
  submitRequest = $("#submitRequest"),
  formError = $("#formError"),
  bagDialog = $("#bagDialog"),
  trackDialog = $("#trackDialog"),
  trackTitle = $("#trackTitle"),
  trackingContent = $("#trackingContent"),
  dispatchAccess = $("#dispatchAccess"),
  dispatchSummary = $("#dispatchSummary"),
  dispatchList = $("#dispatchList"),
  ordersList = $("#ordersList"),
  locationGrid = $("#locationGrid"),
  modeLabel = $("#modeLabel"),
  modeDetail = $("#modeDetail"),
  toastEl = $("#toast");

const categoryButtons = [...document.querySelectorAll(".cat")];
const menuById = new Map(MENU.map((item) => [item.id, item]));
const searchableMenu = MENU.map((item) => ({
  item,
  text: `${item.name} ${item.category}`.toLowerCase(),
}));

// ── Utilities ──────────────────────────────────────────────────────────────
const escapeHtml = (str) =>
  String(str ?? "").replace(
    /[&<>"']/g,
    (m) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;",
      })[m],
  );

const read = (key, fallback) => {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
};

const readArray = (key) => {
  const value = read(key, []);
  return Array.isArray(value) ? value : [];
};

function readDemoOrders() {
  return readArray("pathgo:demo-orders")
    .filter((order) => order && /^[a-f0-9]{24}$/.test(order.id) &&
      typeof order.name === "string" && Object.hasOwn(LABELS, order.status) &&
      Number.isFinite(Date.parse(order.createdAt)) && Array.isArray(order.events))
    .map((order) => ({
      ...order,
      events: order.events.filter((event) => event && Object.hasOwn(LABELS, event.status) && Number.isFinite(Date.parse(event.at))),
    }));
}

const readPilotEntries = () => readArray("pathgo:pilot-entries").filter(
  (entry) => entry && /^[a-f0-9]{24}$/.test(entry.id) && /^[a-f0-9]{64}$/.test(entry.key),
);

function readCart() {
  const quantities = new Map();
  for (const item of readArray("pathgo:cart")) {
    if (
      !isPricedItem(menuById.get(item?.id)) ||
      !Number.isInteger(item.qty) || item.qty < 1 || item.qty > 10
    ) continue;
    quantities.set(item.id, Math.min(10, (quantities.get(item.id) || 0) + item.qty));
  }
  return [...quantities].map(([id, qty]) => ({ id, qty }));
}

let toastTimer;
function toast(message) {
  toastEl.textContent = message;
  toastEl.classList.add("visible");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove("visible"), 4000);
}

function save(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    toast(
      "Browser storage is unavailable. Keep this tab open to retain your requests.",
    );
    return false;
  }
}

// ── State ──────────────────────────────────────────────────────────────────
let activeCategory = "All",
  query = "",
  budgetOnly = false,
  sortOrder = "menu",
  mode = "loading",
  operatorKey = "",
  existingOrder = false,
  selectedOrderId = null,
  page = "home";

let cart = readCart();
let demoOrders = readDemoOrders();
let pilotEntries = readPilotEntries();
let pilotOrders = [],
  dispatchOrders = [];

const timestamp = (iso) =>
  new Date(iso).toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });

function persistDemo() {
  save("pathgo:demo-orders", demoOrders);
}

function counts() {
  const itemCount = cart.reduce((n, i) => n + i.qty, 0);
  bagCount.textContent = itemCount;
  $("#bagButton").setAttribute("aria-label", `Open delivery bag, ${itemCount} ${itemCount === 1 ? "item" : "items"}`);
  const n = (mode === "pilot" ? pilotEntries : demoOrders).length;
  orderCount.textContent = n ? `(${n})` : "";
  syncMenuState();
  syncCartDock();
}

function syncCartDock() {
  const count = cart.reduce((n, item) => n + item.qty, 0);
  const subtotal = cart.reduce((n, item) => n + menuById.get(item.id).price * item.qty, 0);
  const show = mode !== "loading" && page === "home" && count > 0 && !document.querySelector("dialog[open]");
  const dock = $("#cartDock");
  dock.hidden = !show;
  document.body.classList.toggle("has-cart-dock", show);
  $("#dockCount").textContent = `${count} ${count === 1 ? "item" : "items"} · Phoenix Club`;
  $("#dockTotal").textContent = money(subtotal);
  $("#dockLabel").textContent = mode === "pilot" ? "View bag" : "View demo bag";
  dock.setAttribute("aria-label", `${mode === "pilot" ? "View bag" : "View demo bag"}, ${count} ${count === 1 ? "item" : "items"}, subtotal ${money(subtotal)}`);
}

function syncMenuState() {
  const quantities = new Map(cart.map((item) => [item.id, item.qty]));
  storeGrid.querySelectorAll("[data-add]").forEach((button) => {
    const item = menuById.get(button.dataset.add);
    const qty = quantities.get(item.id) || 0;
    button.disabled = mode === "loading" || qty >= 10;
    button.title = mode === "loading" ? "Checking service availability" : qty >= 10 ? "Maximum 10 of this item" : mode === "pilot" ? "Add to bag" : "Add to demo bag";
    button.setAttribute("aria-label", `${button.title}: ${item.name}`);
  });
  storeGrid.querySelectorAll("[data-cart-qty]").forEach((badge) => {
    const qty = quantities.get(badge.dataset.cartQty) || 0;
    badge.hidden = qty === 0;
    badge.textContent = `${qty} in bag`;
  });
  ["#bagButton", "#requestButton", "#connectRequest"].forEach((selector) => {
    $(selector).disabled = mode === "loading";
  });
}

// ── API ────────────────────────────────────────────────────────────────────
async function api({
  method = "GET",
  id = "",
  key = "",
  body,
  action = "",
} = {}) {
  const params = new URLSearchParams();
  if (id) params.set("id", id);
  if (action) params.set("action", action);
  const res = await fetch(`/api/deliveries?${params}`, {
    method,
    cache: "no-store",
    headers: {
      ...(body ? { "Content-Type": "application/json" } : {}),
      ...(key ? { Authorization: `Bearer ${key}` } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
    signal: AbortSignal.timeout(12000),
  });
  let data;
  try {
    data = await res.json();
  } catch {
    throw new Error("The delivery service is unavailable. Please try again.");
  }
  if (!res.ok) throw new Error(data.error || "Unable to update delivery.");
  return data;
}

// ── Store grid ─────────────────────────────────────────────────────────────
function renderStores(list) {
  storeGrid.innerHTML = list
    .map(
      (s) => {
        const photo = isPricedItem(s) ? MENU_PHOTOS[s.id] : null;
        return `<article class="card${photo ? "" : " card--text"}">${photo ? `<div class="card__img"><img src="${escapeHtml(photo.src)}" srcset="${escapeHtml(photo.thumb)} 432w, ${escapeHtml(photo.src)} 720w" sizes="(max-width: 760px) 210px, 400px" alt="${escapeHtml(photo.alt)}" width="720" height="480" loading="lazy" decoding="async"></div><span class="card__quantity" data-cart-qty="${s.id}" hidden></span>` : ""}<div class="card__body"><span class="card__tag"><span class="card__venue">Phoenix Club · </span>${escapeHtml(s.category)}</span><h3 class="card__title">${escapeHtml(s.name)}</h3><div class="card__meta"><span>${isPricedItem(s) ? money(s.price) : "Price not listed"}</span>${isPricedItem(s) ? `<button class="add-button" data-add="${s.id}" aria-label="Add ${escapeHtml(s.name)} to demo bag">+</button>` : ""}</div></div></article>`;
      },
    )
    .join("");
  emptyState.hidden = list.length !== 0;
  menuResults.textContent = `${list.length} ${list.length === 1 ? "item" : "items"}${activeCategory === "All" ? "" : ` in ${activeCategory}`}${query.trim() ? ` matching “${query.trim()}”` : ""}${budgetOnly ? " · $5 and under" : ""}`;
  $("#clearSearch").hidden = !query;
  syncMenuState();
}

function applyFilters() {
  const q = query.trim().toLowerCase();
  const items = searchableMenu
      .filter(({ item, text }) =>
        (!q || text.includes(q)) &&
        (activeCategory === "All" || item.category === activeCategory) &&
        (!budgetOnly || (isPricedItem(item) && item.price <= 5)),
      )
      .map(({ item }) => item);
  if (sortOrder === "name") items.sort((a, b) => a.name.localeCompare(b.name, "en"));
  else if (sortOrder !== "menu") items.sort((a, b) => {
    if (!isPricedItem(a)) return isPricedItem(b) ? 1 : 0;
    if (!isPricedItem(b)) return -1;
    return (a.price - b.price) * (sortOrder === "price-high" ? -1 : 1);
  });
  renderStores(items);
}

function setActiveCategory(category) {
  activeCategory = category;
  categoryButtons.forEach((btn) => {
    const active = btn.dataset.category === category;
    btn.classList.toggle("is-active", active);
    btn.setAttribute("aria-pressed", String(active));
  });
  applyFilters();
}

categoryButtons.forEach((btn) =>
  btn.addEventListener("click", () => {
    setActiveCategory(btn.dataset.category);
    // On phones the category chips stay pinned while the list scrolls. If the list has
    // scrolled up under them, jump back to its first item so the new category is in view.
    const grid = $("#storeGrid");
    const toolbar = btn.closest(".browse-toolbar");
    const behavior = matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
    // Bring the tapped chip into view inside its own row (a page-level scrollIntoView here
    // would cancel the smooth scroll below).
    const row = btn.parentElement;
    if (row && row.scrollWidth > row.clientWidth) row.scrollTo?.({ left: btn.offsetLeft - 16, behavior });
    if (grid && toolbar && grid.getBoundingClientRect().top < toolbar.getBoundingClientRect().bottom) {
      grid.scrollIntoView?.({ block: "start", behavior });
    }
  }),
);

// The pinned chip row sits just under the sticky top bar, whose height changes with the
// screen width (the nav wraps on phones), so track it in a CSS variable.
const topbarEl = document.querySelector(".topbar");
if (topbarEl && "ResizeObserver" in window) {
  new ResizeObserver(() =>
    document.documentElement.style.setProperty("--topbar-h", `${Math.round(topbarEl.getBoundingClientRect().height)}px`),
  ).observe(topbarEl);
}

searchInput.addEventListener("input", () => {
  query = searchInput.value;
  applyFilters();
});

$("#resetFilters").addEventListener("click", () => {
  searchInput.value = "";
  query = "";
  budgetOnly = false;
  sortOrder = "menu";
  $("#budgetFilter").setAttribute("aria-pressed", "false");
  $("#menuSort").value = "menu";
  setActiveCategory("All");
  searchInput.focus();
});

$("#clearSearch").addEventListener("click", () => {
  searchInput.value = query = "";
  applyFilters();
  searchInput.focus();
});
$("#budgetFilter").addEventListener("click", (event) => {
  budgetOnly = !budgetOnly;
  event.currentTarget.setAttribute("aria-pressed", String(budgetOnly));
  applyFilters();
});
$("#menuSort").addEventListener("change", (event) => {
  sortOrder = event.target.value;
  applyFilters();
});

document
  .querySelectorAll("[data-scroll]")
  .forEach((btn) =>
    btn.addEventListener("click", () =>
      document
        .querySelector(btn.dataset.scroll)
        ?.scrollIntoView({
          behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
            ? "instant"
            : "smooth",
          block: "start",
        }),
    ),
  );

// ── Cart ───────────────────────────────────────────────────────────────────
function updateCart() {
  save("pathgo:cart", cart);
  counts();
  renderBag();
}

function renderBag() {
  const items = existingOrder ? [] : cart;
  const pickup = $("#requestForm").elements.pickup;
  pickup.disabled = items.length > 0;
  if (items.length && pickup.value !== "phoenix-club") {
    pickup.value = "phoenix-club";
    saveRequestDraft();
  }
  bagTitle.textContent = existingOrder ? "Connect your order." : "Your bag.";
  bagItems.innerHTML = items.length
    ? items
        .map((i) => {
          const m = menuById.get(i.id);
          const photo = MENU_PHOTOS[m.id];
          return `<div class="bag-row">${photo ? `<img src="${escapeHtml(photo.thumb)}" alt="" width="50" height="50" loading="lazy" decoding="async">` : ""}<div><h3>${escapeHtml(m.name)}</h3><p>${money(m.price * i.qty)}</p></div><div class="quantity"><button type="button" data-qty="${i.id}" data-delta="-1" aria-label="Remove one ${escapeHtml(m.name)}">−</button><span>${i.qty}</span><button type="button" data-qty="${i.id}" data-delta="1" aria-label="Add one ${escapeHtml(m.name)}"${i.qty >= 10 ? " disabled" : ""}>+</button></div></div>`;
        })
        .join("") +
      `<div class="bag-total"><span>${mode === "pilot" ? "Subtotal · pay in UWGB Dining" : "Demo subtotal"}</span><strong>${money(items.reduce((n, i) => n + menuById.get(i.id).price * i.qty, 0))}</strong></div>`
    : `<div class="notice">${mode === "pilot" ? (existingOrder ? "Enter the order number from the UWGB Dining app. The team confirms each request before pickup." : "Your bag is empty. Add items from the Phoenix Club menu, or connect an order you already placed in the UWGB Dining app.") : existingOrder ? "Try connecting an existing dining order using its reference. This is a demo." : "Your bag is empty. Add a menu item, or try a delivery request without food."}</div>`;
  bagItems.insertAdjacentHTML(
    "beforeend",
    `<p class="bag-eta">Robot delivery to Keith A. Pamperin Hall: about ${tripMinutes()} min after pickup.</p>`,
  );
  referenceHint.textContent =
    mode === "pilot" ? "(required · from the UWGB Dining app)" : "(optional in demo)";
  $("#requestForm").elements.reference.required = mode === "pilot";
  checkoutNote.textContent =
    mode === "pilot"
      ? "First place and pay for these items in the UWGB Dining app, then enter that order number above. PathGo does not take payment. The team confirms every request before the robot picks it up."
      : "Demo only. Prices are from the supplied Phoenix Club menu screenshots. No food will be ordered and no payment will be charged.";
  submitRequest.textContent =
    mode === "pilot"
      ? "Request a campus handoff ↗"
      : "Create demo delivery ↗";
}

function openBag(existing = false) {
  if (mode === "loading") {
    toast("Still checking service availability. Please try again.");
    return;
  }
  existingOrder = existing;
  renderBag();
  formError.textContent = "";
  bagDialog.showModal();
  syncDialogScroll();
}

$("#bagButton").addEventListener("click", () => openBag());
$("#cartDock").addEventListener("click", () => openBag());
$("#requestButton").addEventListener("click", () => openBag(true));
$("#connectRequest").addEventListener("click", () => openBag(true));

storeGrid.addEventListener("click", (e) => {
  const button = e.target.closest("[data-add]");
  if (!button) return;
  if (!isPricedItem(menuById.get(button.dataset.add))) return;
  if (mode === "loading") {
    toast("Checking service availability…");
    return;
  }
  const item = cart.find((i) => i.id === button.dataset.add);
  if (item && item.qty >= 10) {
    toast("Maximum 10 of each menu item.");
    return;
  }
  if (item) item.qty++;
  else cart.push({ id: button.dataset.add, qty: 1 });
  updateCart();
  toast("Added to your demo bag.");
});

bagItems.addEventListener("click", (e) => {
  const b = e.target.closest("[data-qty]");
  if (!b) return;
  cart = cart
    .map((i) =>
      i.id === b.dataset.qty
        ? { ...i, qty: Math.min(10, i.qty + Number(b.dataset.delta)) }
        : i,
    )
    .filter((i) => i.qty > 0);
  updateCart();
  const next = bagItems.querySelector(`[data-qty="${b.dataset.qty}"][data-delta="${b.dataset.delta}"]`);
  (next && !next.disabled ? next : bagItems.querySelector(`[data-qty="${b.dataset.qty}"]`) || bagItems.querySelector("[data-qty]") || $("#requestForm").elements.name).focus();
});

function closeDialog(dialog) {
  dialog.close();
  syncDialogScroll();
}

function syncDialogScroll() {
  document.body.style.overflow = document.querySelector("dialog[open]") ? "hidden" : "";
  syncCartDock();
}

document
  .querySelectorAll("[data-close]")
  .forEach((b) =>
    b.addEventListener("click", () => closeDialog(b.closest("dialog"))),
  );

// Close dialogs on backdrop click
[bagDialog, trackDialog, $("#privacyDialog"), $("#creditsDialog")].forEach((dlg) => {
  dlg.addEventListener("close", syncDialogScroll);
  dlg.addEventListener("cancel", (event) => {
    event.preventDefault();
    closeDialog(dlg);
  });
  dlg.addEventListener("click", (e) => {
    if (e.target !== dlg) return;
    const box = dlg.getBoundingClientRect();
    if (e.clientX < box.left || e.clientX > box.right ||
        e.clientY < box.top || e.clientY > box.bottom) closeDialog(dlg);
  });
});

for (const [field, locations] of [
  ["pickup", PICKUP_LOCATIONS],
  ["destination", LOCATIONS],
])
  $("#requestForm").elements[field].innerHTML = locations.map(
    (l) => `<option value="${l.id}">${escapeHtml(l.name)}</option>`,
  ).join("");
$("#requestForm").elements.destination.value = "pamperin";

const draftFields = { pickup: 40, destination: 40, name: 60, reference: 80, notes: 300 };
function saveRequestDraft() {
  const form = $("#requestForm");
  const draft = Object.fromEntries(Object.entries(draftFields).map(
    ([field, max]) => [field, form.elements[field].value.slice(0, max)],
  ));
  try { sessionStorage.setItem("pathgo:request-draft", JSON.stringify(draft)); } catch {}
}
function clearRequestDraft() {
  try { sessionStorage.removeItem("pathgo:request-draft"); } catch {}
}
try {
  const draft = JSON.parse(sessionStorage.getItem("pathgo:request-draft"));
  if (draft && typeof draft === "object") {
    for (const [field, max] of Object.entries(draftFields)) {
      if (typeof draft[field] !== "string") continue;
      if (field === "pickup" && !PICKUP_LOCATIONS.some((location) => location.id === draft[field])) continue;
      if (field === "destination" && !LOCATIONS.some((location) => location.id === draft[field])) continue;
      $("#requestForm").elements[field].value = draft[field].slice(0, max);
    }
  }
} catch {}
$("#requestForm").addEventListener("input", saveRequestDraft);
$("#requestForm").addEventListener("change", saveRequestDraft);

$("#requestForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const b = submitRequest;
  if (b.disabled) return;
  b.disabled = true;
  formError.textContent = "";
  try {
    const input = validateRequest(
      {
        ...Object.fromEntries(new FormData(e.target)),
        pickup: e.target.elements.pickup.value,
        items: existingOrder ? [] : cart,
      },
      { live: mode === "pilot" },
    );
    let order;
    if (mode === "pilot") {
      const result = await api({ method: "POST", body: input });
      order = result.order;
      pilotEntries.unshift({ id: order.id, key: result.customerToken });
      save("pathgo:pilot-entries", pilotEntries);
      pilotOrders.unshift(order);
    } else {
      const at = new Date().toISOString();
      order = {
        ...input,
        id: crypto.randomUUID().replaceAll("-", "").slice(0, 24),
        status: "requested",
        createdAt: at,
        updatedAt: at,
        events: [{ status: "requested", at }],
      };
      demoOrders.unshift(order);
      persistDemo();
    }
    if (!existingOrder) {
      cart = [];
      updateCart();
    }
    e.target.reset();
    e.target.elements.destination.value = "pamperin";
    clearRequestDraft();
    closeDialog(bagDialog);
    counts();
    location.hash = "orders";
    renderOrders();
    await openTracking(order.id);
    toast(
      mode === "pilot"
        ? "Request submitted. Awaiting team confirmation."
        : "Demo request created.",
    );
  } catch (err) {
    formError.textContent = err.message;
  } finally {
    b.disabled = false;
  }
});

// ── Orders ─────────────────────────────────────────────────────────────────
function emptyOrders() {
  return `<div class="empty-large"><span>↗</span><h2>Your next journey starts here.</h2><p>No deliveries yet. Create a request to see its progress here.</p><a class="btn btn--primary" href="#home">Explore campus delivery ↗</a></div>`;
}

const currentOrders = () => (mode === "pilot" ? pilotOrders : demoOrders);

// Live robot position reported for an order that is moving (see validateLocation).
const liveRobot = (order) =>
  order.robot && LIVE_STATUSES.includes(order.status) ? order.robot : null;

function robotSummary(order) {
  const robot = liveRobot(order);
  if (!robot) return "";
  if (order.status === "arrived") return "The robot is at the drop-off.";
  const parts = [];
  if (Number.isFinite(robot.etaSeconds))
    parts.push(robot.etaSeconds < 60 ? "Less than a minute away" : `About ${Math.round(robot.etaSeconds / 60)} min away`);
  if (Number.isFinite(robot.remainingMeters)) parts.push(`${robot.remainingMeters} m to go`);
  return parts.join(" · ");
}

// Without live GPS the robot's position and arrival time are estimated from the order's status
// and when it left Phoenix Club, using the robot's 2-minute trip on the campus route.
const TRIP_SECONDS = 120;
const ROBOT_ICON = "assets/robot.svg"; // the PathGo robot, shown at its position on the map
const tripMinutes = () => Math.max(1, Math.round(TRIP_SECONDS / 60));

// The headline figure on the tracking card: time left once moving, otherwise the trip time.
function etaFigure(status, secondsLeft) {
  if (status === "arrived") return { value: "Here", unit: "at the drop-off" };
  if (status === "delivered") return { value: "Delivered", unit: "" };
  if (status === "cancelled") return { value: "Cancelled", unit: "" };
  if (Number.isFinite(secondsLeft)) return secondsLeft < 60 ? { value: "<1 min", unit: "away" } : { value: `${Math.round(secondsLeft / 60)} min`, unit: "away" };
  return { value: `${tripMinutes()} min`, unit: "trip" };
}

function journey(order) {
  const live = liveRobot(order);
  if (live) return { robot: live, summary: robotSummary(order), age: robotAge(live), live: true, eta: etaFigure(order.status, live.etaSeconds) };
  const leftAt = Date.parse(order.events?.find((e) => e.status === "en_route")?.at || "");
  switch (order.status) {
    case "requested":
      return { robot: null, summary: `Waiting for the team to confirm · about ${tripMinutes()} min trip once the robot leaves Phoenix Club`, age: "Estimate", eta: etaFigure("requested") };
    case "accepted":
      return { robot: { progress: 0 }, summary: `Confirmed · the robot collects your order at Phoenix Club, then about ${tripMinutes()} min to you`, age: "Estimate", eta: etaFigure("accepted") };
    case "picked_up":
      return { robot: { progress: 0 }, summary: `Picked up · leaving Phoenix Club · about ${tripMinutes()} min to go`, age: "Estimate", eta: etaFigure("picked_up") };
    case "en_route": {
      const elapsed = Number.isFinite(leftAt) ? Math.max(0, (Date.now() - leftAt) / 1000) : 0;
      const progress = Math.min(0.95, elapsed / TRIP_SECONDS);
      const left = Math.max(0, TRIP_SECONDS - elapsed);
      const meters = Math.round(ROUTE_METERS * (1 - progress));
      return {
        robot: { progress },
        summary: left < 60 ? `Almost there · ${meters} m to go` : `About ${Math.round(left / 60)} min away · ${meters} m to go`,
        age: "Estimated from departure time",
        eta: etaFigure("en_route", left),
      };
    }
    case "arrived":
      return { robot: { progress: 1 }, summary: "The robot is at Keith A. Pamperin Hall.", age: "", eta: etaFigure("arrived") };
    case "delivered":
      return { robot: { progress: 1 }, summary: "Delivered. Enjoy!", age: "", eta: etaFigure("delivered") };
    default:
      return { robot: null, summary: "", age: "", eta: etaFigure(order.status) };
  }
}

// Homepage route card: the campus map with the robot's route and typical trip time.
const routeMap = $("#routeMap");
if (routeMap) {
  routeMap.innerHTML = campusMapSvg({ progress: 0 }, { robotIcon: ROBOT_ICON });
  $("#routeFacts").textContent = `${Math.round(ROUTE_METERS)} m on paved sidewalks · about ${tripMinutes()} min by robot`;
}

function robotAge(robot) {
  const seconds = Math.max(0, Math.round((Date.now() - Date.parse(robot.at)) / 1000));
  if (!Number.isFinite(seconds)) return "";
  return seconds < 10 ? "Updated just now" : seconds < 120 ? `Updated ${seconds} s ago` : `Last seen ${Math.round(seconds / 60)} min ago`;
}

function orderCard(order, { dispatch = false } = {}) {
  const next = STAGES[STAGES.indexOf(order.status) + 1];
  const isFinal = ["delivered", "cancelled"].includes(order.status);
  return `<article class="order-card"><div><span class="order-id">${mode === "pilot" ? "PILOT" : "DEMO"} · ${escapeHtml(order.id.slice(0, 8).toUpperCase())} · ${escapeHtml(timestamp(order.createdAt))}</span><h3>${escapeHtml(locationName(order.pickup))} → ${escapeHtml(locationName(order.destination))}</h3><p>${escapeHtml(order.name)}${order.reference ? ` · Order ${escapeHtml(order.reference)}` : ""}</p><span class="tag">${escapeHtml(LABELS[order.status] || order.status)}</span>${order.items?.length ? `<p class="order-items">${escapeHtml(order.items.map((i) => `${i.qty}× ${menuById.get(i.id)?.name || i.id}`).join(", "))}</p>` : ""}${!["delivered", "cancelled"].includes(order.status) && journey(order).summary ? `<p class="robot-summary">${escapeHtml(journey(order).summary)}</p>` : ""}${dispatch && order.notes ? `<p>Note: ${escapeHtml(order.notes)}</p>` : ""}</div><div class="order-actions">${dispatch ? (!isFinal ? `<button class="btn btn--primary" data-status="${next}" data-id="${order.id}">Mark: ${escapeHtml(LABELS[next])}</button><button class="btn btn--secondary" data-status="cancelled" data-id="${order.id}">Cancel</button>` : "") : `<button class="btn btn--secondary" data-track="${order.id}">View delivery ↗</button>`}</div></article>`;
}

function renderOrders() {
  const orders = currentOrders();
  ordersList.innerHTML = orders.length
    ? orders.map((o) => orderCard(o)).join("")
    : emptyOrders();
  counts();
}

async function refreshOrders({ quiet = false } = {}) {
  if (mode !== "pilot") {
    renderOrders();
    return;
  }
  const results = await Promise.allSettled(
    pilotEntries.map(
      async (entry) => (await api({ id: entry.id, key: entry.key })).order,
    ),
  );
  pilotOrders = results
    .filter((r) => r.status === "fulfilled")
    .map((r) => r.value);
  renderOrders();
  if (results.some((r) => r.status === "rejected")) {
    ordersList.insertAdjacentHTML(
      "afterbegin",
      '<div class="notice">Some requests could not be loaded. They may have expired after seven days, or the service may be unavailable. Your tracking keys are retained for retry.</div>',
    );
  } else if (!quiet) toast("Delivery statuses refreshed.");
}

ordersList.addEventListener("click", (e) => {
  const b = e.target.closest("[data-track]");
  if (b) openTracking(b.dataset.track).catch((err) => toast(err.message));
});

$("#refreshOrders").addEventListener("click", () =>
  refreshOrders().catch((err) => toast(err.message)),
);

// ── Tracking ───────────────────────────────────────────────────────────────
const ICONS = {
  meal: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3v18M4.5 3v5a2.5 2.5 0 0 0 5 0V3M17 21V3c-2.2 1-3.5 3.6-3.5 7 0 2.2 1.4 3.5 3.5 3.5"/></svg>',
  clock: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle class="i-fill" cx="12" cy="12" r="10"/><path class="i-hand" d="M12 6.5V12l3.5 2"/></svg>',
  pin: '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="i-fill" d="M12 2a7 7 0 0 0-7 7c0 5.3 7 13 7 13s7-7.7 7-13a7 7 0 0 0-7-7z"/><circle class="i-dot" cx="12" cy="9" r="2.6"/></svg>',
  stop: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle class="i-fill" cx="12" cy="12" r="10"/><rect class="i-dot" x="8.5" y="8.5" width="7" height="7" rx="1"/></svg>',
};

// Ride-app style trip view: full-width map, with a card over its lower edge that leads with
// the ETA, then the trip total and the two stops.
function tripCard(order) {
  const cancelled = order.status === "cancelled";
  const j = cancelled ? { robot: null, summary: "", age: "", eta: etaFigure("cancelled") } : journey(order);
  const items = order.items?.length ? `<p class="order-items">${escapeHtml(order.items.map((i) => `${i.qty}× ${menuById.get(i.id)?.name || i.id}`).join(", "))}</p>` : "";
  return `<div class="trip${cancelled ? " trip--cancelled" : ""}">${
    cancelled ? "" : `<div class="trip__map tracking-live">${campusMapSvg(j.robot, { fill: true, robotIcon: ROBOT_ICON })}${j.age ? `<span class="trip__flag${j.live ? " trip__flag--live" : ""}">${j.live ? "Live" : "Estimate"}</span>` : ""}</div>`
  }<div class="trip__card"><span class="trip__badge"><span class="trip__badge-icon">${ICONS.meal}</span><span>Robot delivery</span></span><p class="trip__eta"><strong>${escapeHtml(j.eta.value)}</strong>${j.eta.unit ? ` <span>${escapeHtml(j.eta.unit)}</span>` : ""}</p>${
    j.summary ? `<p class="tracking-eta">${escapeHtml(j.summary.replace(/^(About \d+ min away|Less than a minute away) · /, ""))}${j.age ? `<small>${escapeHtml(j.age)}</small>` : ""}</p>` : ""
  }<p class="trip__row">${ICONS.clock}<span>${tripMinutes()} min (${Math.round(ROUTE_METERS)} m) total</span></p><ol class="trip__stops"><li>${ICONS.pin}<span>${escapeHtml(locationName(order.pickup))}</span></li><li>${ICONS.stop}<span>${escapeHtml(locationName(order.destination))}</span></li></ol>${items}</div></div>`;
}

function renderTracking(order) {
  const at = STAGES.indexOf(order.status);
  trackTitle.textContent = LABELS[order.status];
  trackingContent.innerHTML =
    tripCard(order) +
    `<p class="order-id">${mode === "pilot" ? "SUPERVISED PILOT" : "SIMULATED DELIVERY"} · ${escapeHtml(order.id.slice(0, 8).toUpperCase())}</p><p class="fine">${mode === "pilot" ? (liveRobot(order) ? "Live position from the PathGoX delivery robot (campus simulation). The team still supervises every delivery." : "Status is updated by the team. Until the robot shares live GPS, its position and arrival time are estimates.") : "Advance this simulation manually to explore the full journey. No real robot is moving."}</p>${
      order.status === "cancelled"
        ? '<div class="notice">This delivery request was cancelled.</div>'
        : `<ol class="timeline">${STAGES.map((s, i) => {
            const event = order.events.find((e) => e.status === s);
            return `<li class="${i <= at ? "done" : ""}">${LABELS[s]}${event ? `<small>${escapeHtml(timestamp(event.at))}</small>` : ""}</li>`;
          }).join("")}</ol>`
    }${order.notes ? `<p class="muted">Handoff note: ${escapeHtml(order.notes)}</p>` : ""}<div class="tracking-actions">${mode !== "pilot" && at >= 0 && at < STAGES.length - 1 ? `<button class="btn btn--primary" data-advance="${STAGES[at + 1]}">Advance demo →</button>` : ""}${["requested", "accepted"].includes(order.status) ? '<button class="btn btn--secondary" data-cancel>Cancel request</button>' : ""}<button class="btn btn--secondary" data-refresh-track>Refresh ↻</button></div>`;
}

async function openTracking(id) {
  selectedOrderId = id;
  let order = currentOrders().find((o) => o.id === id);
  if (mode === "pilot") {
    const entry = pilotEntries.find((e) => e.id === id);
    if (!entry) throw new Error("Tracking access is missing on this device.");
    order = (await api({ id, key: entry.key })).order;
    const index = pilotOrders.findIndex((o) => o.id === id);
    if (index >= 0) pilotOrders[index] = order;
  }
  if (!order) throw new Error("Delivery not found.");
  renderTracking(order);
  if (!trackDialog.open) {
    trackDialog.showModal();
    syncDialogScroll();
  }
}

async function changeStatus(id, status, { dispatch = false } = {}) {
  if (mode === "pilot") {
    const key = dispatch
      ? operatorKey
      : pilotEntries.find((e) => e.id === id)?.key;
    await api({ method: "PATCH", id, key, body: { status } });
  } else {
    const order = demoOrders.find((o) => o.id === id);
    if (!order || !canTransition(order.status, status))
      throw new Error("Refresh the delivery before changing its status.");
    order.status = status;
    order.updatedAt = new Date().toISOString();
    order.events.push({ status, at: order.updatedAt });
    persistDemo();
  }
  renderOrders();
  if (dispatch) await renderDispatch();
  else await openTracking(id);
}

trackingContent.addEventListener("click", async (e) => {
  const b = e.target.closest("button");
  if (!b) return;
  b.disabled = true;
  try {
    if (b.hasAttribute("data-refresh-track"))
      await openTracking(selectedOrderId);
    else
      await changeStatus(
        selectedOrderId,
        b.hasAttribute("data-cancel") ? "cancelled" : b.dataset.advance,
      );
  } catch (err) {
    toast(err.message);
  } finally {
    b.disabled = false;
  }
});

// ── Dispatch ───────────────────────────────────────────────────────────────
async function renderDispatch() {
  const live = mode === "pilot";
  dispatchAccess.innerHTML =
    live && !operatorKey
      ? `<form id="dispatchLogin" class="login-form"><label>Dispatch access key<input type="password" name="key" required minlength="32" autocomplete="off" placeholder="Team access key"></label><button class="btn btn--primary" type="submit">Open dispatch</button></form><p class="fine">The access key stays in memory for this tab. Never enter your UWGB password here.</p>`
      : live
        ? '<p class="muted">Authenticated team session · <button class="text-btn" id="dispatchLogout">Sign out</button></p>'
        : '<div class="notice">Demo queue for this browser only. Status buttons simulate a supervised trip; they do not control a physical robot.</div>';
  if (live && !operatorKey) {
    dispatchList.innerHTML = "";
    dispatchSummary.innerHTML = "";
    return;
  }
  try {
    dispatchOrders = live
      ? (await api({ key: operatorKey })).orders
      : demoOrders;
    const active = dispatchOrders.filter(
      (o) => !["delivered", "cancelled"].includes(o.status),
    ).length;
    dispatchSummary.innerHTML =
      `<div class="stat"><b>${dispatchOrders.length}</b>Recent requests</div><div class="stat"><b>${active}</b>Active requests</div><div class="stat"><b>${dispatchOrders.filter((o) => o.status === "delivered").length}</b>Completed</div>`;
    dispatchList.innerHTML = dispatchOrders.length
      ? dispatchOrders.map((o) => orderCard(o, { dispatch: true })).join("")
      : emptyOrders();
  } catch (err) {
    operatorKey = "";
    dispatchList.innerHTML =
      `<div class="notice">${escapeHtml(err.message)} Use Refresh queue to sign in again.</div>`;
    dispatchSummary.innerHTML = "";
    dispatchAccess.innerHTML = "";
    throw err;
  }
}

dispatchAccess.addEventListener("submit", async (e) => {
  e.preventDefault();
  const b = e.target.querySelector("button");
  b.disabled = true;
  operatorKey = new FormData(e.target).get("key");
  try {
    await renderDispatch();
  } catch (err) {
    toast(err.message);
  } finally {
    b.disabled = false;
  }
});

dispatchAccess.addEventListener("click", (e) => {
  if (e.target.id === "dispatchLogout") {
    operatorKey = "";
    renderDispatch();
  }
});

$("#dispatchRefresh").addEventListener("click", () =>
  renderDispatch().catch((err) => toast(err.message)),
);

dispatchList.addEventListener("click", async (e) => {
  const b = e.target.closest("[data-status]");
  if (!b) return;
  b.disabled = true;
  try {
    await changeStatus(b.dataset.id, b.dataset.status, { dispatch: true });
    toast("Delivery status updated.");
  } catch (err) {
    toast(err.message);
  } finally {
    b.disabled = false;
  }
});

// ── Routing ────────────────────────────────────────────────────────────────
function route() {
  const requested = location.hash.slice(1) || "home";
  if (!["home", "orders", "campus", "dispatch"].includes(requested)) return;
  page = requested;
  document
    .querySelectorAll(".page")
    .forEach((el) => (el.hidden = el.id !== `${page}Page`));
  document.querySelectorAll("[data-page]").forEach((el) => {
    el.classList.toggle("is-active", el.dataset.page === page);
    if (el.dataset.page === page) el.setAttribute("aria-current", "page");
    else el.removeAttribute("aria-current");
  });
  if (page === "orders")
    refreshOrders({ quiet: true }).catch((e) => toast(e.message));
  if (page === "dispatch") renderDispatch().catch((e) => toast(e.message));
  syncCartDock();
  window.scrollTo({ top: 0, behavior: "instant" });
}

window.addEventListener("hashchange", route);

// ── Campus locations ────────────────────────────────────────────────────────
locationGrid.innerHTML = LOCATIONS.map(
  (l) =>
    `<div class="location-card"><strong>↗ ${escapeHtml(l.name)}</strong><p>${escapeHtml(l.detail)}</p></div>`,
).join("");

// ── Photo credits dialog ──
const creditsDialog = $("#creditsDialog");
$("#creditsList").innerHTML = [...new Map(Object.values(MENU_PHOTOS).map((p) => [p.src, p])).values()]
  .map((p) => `<li>${escapeHtml(p.alt)}: ${p.source ? `<a href="${escapeHtml(p.source)}" target="_blank" rel="noopener noreferrer">${escapeHtml(p.credit)}</a>` : escapeHtml(p.credit)}</li>`)
  .join("");
$("#creditsButton").addEventListener("click", () => {
  creditsDialog.showModal();
  syncDialogScroll();
});

// ── Privacy dialog ──────────────────────────────────────────────────────────
const privacyDialog = $("#privacyDialog");
$("#privacyButton").addEventListener("click", () => {
  privacyDialog.showModal();
  syncDialogScroll();
});

$("#clearData").addEventListener("click", () => {
  if (
    !confirm(
      "Clear your bag, demo deliveries, and pilot tracking keys from this device? Submitted pilot requests remain on the server until they expire.",
    )
  )
    return;
  ["pathgo:cart", "pathgo:demo-orders", "pathgo:pilot-entries"].forEach((k) => {
    try {
      localStorage.removeItem(k);
    } catch {}
  });
  cart = [];
  demoOrders = [];
  pilotEntries = [];
  pilotOrders = [];
  operatorKey = "";
  clearRequestDraft();
  $("#requestForm").reset();
  $("#requestForm").elements.destination.value = "pamperin";
  renderBag();
  counts();
  renderOrders();
  if (page === "dispatch") renderDispatch();
  closeDialog(privacyDialog);
  toast("PathGo data cleared from this device.");
});

window.addEventListener("storage", (event) => {
  if (event.key && !["pathgo:cart", "pathgo:demo-orders", "pathgo:pilot-entries"].includes(event.key)) return;
  demoOrders = readDemoOrders();
  cart = readCart();
  pilotEntries = readPilotEntries();
  counts();
  if (bagDialog.open) renderBag();
  if (page === "orders") refreshOrders({ quiet: true }).catch((e) => toast(e.message));
  if (page === "dispatch") renderDispatch().catch((e) => toast(e.message));
});

// ── Init ────────────────────────────────────────────────────────────────────
let checkingService = false;
async function loadService() {
  if (checkingService) return;
  checkingService = true;
  mode = "loading";
  modeLabel.textContent = "Checking delivery service…";
  modeDetail.textContent = "You can browse the menu while we connect";
  $("#retryService").hidden = true;
  counts();
  try {
    const config = await api({ action: "config" });
    mode = config.mode === "pilot" ? "pilot" : "demo";
    modeLabel.textContent =
      mode === "pilot" ? "Supervised pilot" : "Demo experience";
    modeDetail.textContent =
      mode === "pilot"
        ? "Requests need team confirmation · no live robot connection"
        : "Explore a delivery · no real orders or charges";
  } catch {
    mode = "demo";
    modeLabel.textContent = "Offline demo";
    modeDetail.textContent = "Requests stay in this browser";
    $("#retryService").hidden = false;
  } finally {
    checkingService = false;
  }
  counts();
  renderBag();
  route();
}
$("#retryService").addEventListener("click", loadService);

async function init() {
  setActiveCategory("All");
  await loadService();
  // Refresh pilot data while the tab is visible: every 3 s while the open delivery is moving
  // (live robot map and ETA), otherwise every 15 s.
  let ticks = 0;
  setInterval(() => {
    if (document.hidden) return;
    if (mode !== "pilot") {
      const demo = currentOrders().find((o) => o.id === selectedOrderId);
      if (trackDialog.open && demo?.status === "en_route") renderTracking(demo);
      return;
    }
    ticks += 1;
    const open = currentOrders().find((o) => o.id === selectedOrderId);
    const moving = open && LIVE_STATUSES.includes(open.status);
    if (trackDialog.open && (moving || ticks % 5 === 0))
      openTracking(selectedOrderId).catch(() => {});
    if (page === "orders" && ticks % 5 === 0) refreshOrders({ quiet: true });
  }, 3000);
}
init();
