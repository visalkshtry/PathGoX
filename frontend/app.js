import {
  MENU,
  LOCATIONS,
  STAGES,
  LABELS,
  money,
  locationName,
  validateRequest,
  canTransition,
} from "./domain.js";
// Extended from Dhok-'s storefront: category filtering, escaped card rendering,
// search, and scroll navigation now connect to a delivery workflow.
const $ = (s) => document.querySelector(s);
const storeGrid = $("#storeGrid"),
  searchInput = $("#searchInput"),
  emptyState = $("#emptyState");
const categoryButtons = [...document.querySelectorAll(".cat")];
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
let toastTimer;
function toast(message) {
  $("#toast").textContent = message;
  $("#toast").classList.add("visible");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => $("#toast").classList.remove("visible"), 4000);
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
let activeCategory = "All",
  query = "",
  mode = "loading",
  operatorKey = "",
  existingOrder = false,
  selectedOrderId = null,
  page = "home";
let cart = read("pathgo:cart", []);
if (!Array.isArray(cart)) cart = [];
cart = cart.filter(
  (i) =>
    MENU.some((m) => m.id === i?.id) &&
    Number.isInteger(i.qty) &&
    i.qty > 0 &&
    i.qty <= 10,
);
let demoOrders = read("pathgo:demo-orders", []);
if (!Array.isArray(demoOrders)) demoOrders = [];
let pilotEntries = read("pathgo:pilot-entries", []);
if (!Array.isArray(pilotEntries)) pilotEntries = [];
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
  $("#bagCount").textContent = cart.reduce((n, i) => n + i.qty, 0);
  const n = (mode === "pilot" ? pilotEntries : demoOrders).length;
  $("#orderCount").textContent = n ? `(${n})` : "";
}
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
function renderStores(list) {
  storeGrid.innerHTML = list
    .map(
      (s) =>
        `<article class="card"><div class="card__img"><img src="assets/${s.art}.svg" alt="Illustration of ${escapeHtml(s.name)}" loading="lazy"></div><div class="card__body"><span class="card__tag">${escapeHtml(s.tags)}</span><h3 class="card__title">${escapeHtml(s.name)}</h3><p class="card__sub">${escapeHtml(s.desc)}</p><div class="card__meta"><span>${money(s.price)}</span><button class="add-button" data-add="${s.id}" aria-label="Add ${escapeHtml(s.name)} to demo bag">+</button></div></div></article>`,
    )
    .join("");
  emptyState.hidden = list.length !== 0;
}
function applyFilters() {
  const q = query.trim().toLowerCase();
  renderStores(
    MENU.filter(
      (s) =>
        (!q ||
          `${s.name} ${s.desc} ${s.category} ${s.tags}`
            .toLowerCase()
            .includes(q)) &&
        (q || activeCategory === "All" || s.category === activeCategory),
    ),
  );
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
  btn.addEventListener("click", () => setActiveCategory(btn.dataset.category)),
);
searchInput.addEventListener("input", (e) => {
  query = e.target.value;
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
function updateCart() {
  save("pathgo:cart", cart);
  counts();
  renderBag();
}
function renderBag() {
  const items = existingOrder || mode === "pilot" ? [] : cart;
  $("#bagTitle").textContent =
    existingOrder || mode === "pilot" ? "Connect your order." : "Your bag.";
  $("#bagItems").innerHTML = items.length
    ? items
        .map((i) => {
          const m = MENU.find((m) => m.id === i.id);
          return `<div class="bag-row"><img src="assets/${m.art}.svg" alt=""><div><h3>${escapeHtml(m.name)}</h3><p>${money(m.price * i.qty)}</p></div><div class="quantity"><button type="button" data-qty="${i.id}" data-delta="-1" aria-label="Remove one ${escapeHtml(m.name)}">−</button><span>${i.qty}</span><button type="button" data-qty="${i.id}" data-delta="1" aria-label="Add one ${escapeHtml(m.name)}">+</button></div></div>`;
        })
        .join("") +
      `<div class="bag-total"><span>Illustrative subtotal</span><strong>${money(items.reduce((n, i) => n + MENU.find((m) => m.id === i.id).price * i.qty, 0))}</strong></div>`
    : `<div class="notice">${mode === "pilot" ? "Enter an existing dining order. Your team must confirm availability before pickup." : existingOrder ? "Try connecting an existing dining order using its reference. This is a demo." : "Your bag is empty. Add a sample bite, or try a delivery request without food."}</div>`;
  $("#referenceHint").textContent =
    mode === "pilot" ? "(required)" : "(optional in demo)";
  $("#requestForm").elements.reference.required = mode === "pilot";
  $("#checkoutNote").textContent =
    mode === "pilot"
      ? "This submits a supervised delivery request. It does not place or pay for a food order. Proposed locations and fulfillment must be confirmed by the team."
      : "Demo only. Sample prices are illustrative. No food will be ordered and no payment will be charged.";
  $("#submitRequest").textContent =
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
  $("#formError").textContent = "";
  $("#bagDialog").showModal();
}
$("#bagButton").addEventListener("click", () => openBag());
$("#requestButton").addEventListener("click", () => openBag(true));
$("#connectRequest").addEventListener("click", () => openBag(true));
storeGrid.addEventListener("click", (e) => {
  const button = e.target.closest("[data-add]");
  if (!button) return;
  if (mode === "pilot") {
    toast("Sample menu only. Use “I already ordered” for a pilot request.");
    return;
  }
  if (mode === "loading") {
    toast("Checking service availability…");
    return;
  }
  const item = cart.find((i) => i.id === button.dataset.add);
  if (item && item.qty >= 10) {
    toast("Maximum 10 of each sample item.");
    return;
  }
  if (item) item.qty++;
  else cart.push({ id: button.dataset.add, qty: 1 });
  updateCart();
  toast("Added to your demo bag.");
});
$("#bagItems").addEventListener("click", (e) => {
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
});
document
  .querySelectorAll("[data-close]")
  .forEach((b) =>
    b.addEventListener("click", () => b.closest("dialog").close()),
  );
for (const select of document.querySelectorAll("#requestForm select"))
  select.innerHTML = LOCATIONS.map(
    (l) => `<option value="${l.id}">${escapeHtml(l.name)}</option>`,
  ).join("");
$("#requestForm").elements.destination.value = "library";
$("#requestForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const b = $("#submitRequest");
  b.disabled = true;
  $("#formError").textContent = "";
  try {
    const input = validateRequest(
      {
        ...Object.fromEntries(new FormData(e.target)),
        items: existingOrder || mode === "pilot" ? [] : cart,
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
    if (!existingOrder && mode !== "pilot") {
      cart = [];
      updateCart();
    }
    e.target.reset();
    e.target.elements.destination.value = "library";
    $("#bagDialog").close();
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
    $("#formError").textContent = err.message;
  } finally {
    b.disabled = false;
  }
});
function emptyOrders() {
  return `<div class="empty-large"><span>↗</span><h2>Your next journey starts here.</h2><p>No deliveries yet. Create a request to see its progress here.</p><a class="btn btn--primary" href="#home">Explore campus delivery ↗</a></div>`;
}
const currentOrders = () => (mode === "pilot" ? pilotOrders : demoOrders);
function orderCard(order, { dispatch = false } = {}) {
  const next = STAGES[STAGES.indexOf(order.status) + 1];
  const isFinal = ["delivered", "cancelled"].includes(order.status);
  return `<article class="order-card"><div><span class="order-id">${mode === "pilot" ? "PILOT" : "DEMO"} · ${escapeHtml(order.id.slice(0, 8).toUpperCase())} · ${escapeHtml(timestamp(order.createdAt))}</span><h3>${escapeHtml(locationName(order.pickup))} → ${escapeHtml(locationName(order.destination))}</h3><p>${escapeHtml(order.name)}${order.reference ? ` · Order ${escapeHtml(order.reference)}` : ""}</p><span class="tag">${escapeHtml(LABELS[order.status] || order.status)}</span>${dispatch && order.notes ? `<p>Note: ${escapeHtml(order.notes)}</p>` : ""}</div><div class="order-actions">${dispatch ? (!isFinal ? `<button class="btn btn--primary" data-status="${next}" data-id="${order.id}">Mark: ${escapeHtml(LABELS[next])}</button><button class="btn btn--secondary" data-status="cancelled" data-id="${order.id}">Cancel</button>` : "") : `<button class="btn btn--secondary" data-track="${order.id}">View delivery ↗</button>`}</div></article>`;
}
function renderOrders() {
  const orders = currentOrders();
  $("#ordersList").innerHTML = orders.length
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
    $("#ordersList").insertAdjacentHTML(
      "afterbegin",
      '<div class="notice">Some requests could not be loaded. They may have expired after seven days, or the service may be unavailable. Your tracking keys are retained for retry.</div>',
    );
  } else if (!quiet) toast("Delivery statuses refreshed.");
}
$("#ordersList").addEventListener("click", (e) => {
  const b = e.target.closest("[data-track]");
  if (b) openTracking(b.dataset.track).catch((err) => toast(err.message));
});
$("#refreshOrders").addEventListener("click", () =>
  refreshOrders().catch((err) => toast(err.message)),
);
function renderTracking(order) {
  const at = STAGES.indexOf(order.status);
  $("#trackTitle").textContent = LABELS[order.status];
  $("#trackingContent").innerHTML =
    `<p class="order-id">${mode === "pilot" ? "SUPERVISED PILOT" : "SIMULATED DELIVERY"} · ${escapeHtml(order.id.slice(0, 8).toUpperCase())}</p><div class="tracking-route"><div><small>PICKUP</small><strong>${escapeHtml(locationName(order.pickup))}</strong></div><span>→</span><div><small>HANDOFF</small><strong>${escapeHtml(locationName(order.destination))}</strong></div></div><p class="fine">${mode === "pilot" ? "Status is updated by the team. No live GPS or automatic robot control is connected." : "Advance this simulation manually to explore the full journey. No real robot is moving."}</p>${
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
  if (!$("#trackDialog").open) $("#trackDialog").showModal();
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
$("#trackingContent").addEventListener("click", async (e) => {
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
async function renderDispatch() {
  const live = mode === "pilot";
  $("#dispatchAccess").innerHTML =
    live && !operatorKey
      ? `<form id="dispatchLogin" class="login-form"><label>Dispatch access key<input type="password" name="key" required minlength="32" autocomplete="off" placeholder="Team access key"></label><button class="btn btn--primary" type="submit">Open dispatch</button></form><p class="fine">The access key stays in memory for this tab. Never enter your UWGB password here.</p>`
      : live
        ? '<p class="muted">Authenticated team session · <button class="text-btn" id="dispatchLogout">Sign out</button></p>'
        : '<div class="notice">Demo queue for this browser only. Status buttons simulate a supervised trip; they do not control a physical robot.</div>';
  if (live && !operatorKey) {
    $("#dispatchList").innerHTML = "";
    $("#dispatchSummary").innerHTML = "";
    return;
  }
  try {
    dispatchOrders = live
      ? (await api({ key: operatorKey })).orders
      : demoOrders;
    const active = dispatchOrders.filter(
      (o) => !["delivered", "cancelled"].includes(o.status),
    ).length;
    $("#dispatchSummary").innerHTML =
      `<div class="stat"><b>${dispatchOrders.length}</b>Recent requests</div><div class="stat"><b>${active}</b>Active requests</div><div class="stat"><b>${dispatchOrders.filter((o) => o.status === "delivered").length}</b>Completed</div>`;
    $("#dispatchList").innerHTML = dispatchOrders.length
      ? dispatchOrders.map((o) => orderCard(o, { dispatch: true })).join("")
      : emptyOrders();
  } catch (err) {
    operatorKey = "";
    $("#dispatchList").innerHTML =
      `<div class="notice">${escapeHtml(err.message)} Use Refresh queue to sign in again.</div>`;
    $("#dispatchSummary").innerHTML = "";
    $("#dispatchAccess").innerHTML = "";
    throw err;
  }
}
$("#dispatchAccess").addEventListener("submit", async (e) => {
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
$("#dispatchAccess").addEventListener("click", (e) => {
  if (e.target.id === "dispatchLogout") {
    operatorKey = "";
    renderDispatch();
  }
});
$("#dispatchRefresh").addEventListener("click", () =>
  renderDispatch().catch((err) => toast(err.message)),
);
$("#dispatchList").addEventListener("click", async (e) => {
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
  window.scrollTo({ top: 0, behavior: "instant" });
}
window.addEventListener("hashchange", route);
$("#locationGrid").innerHTML = LOCATIONS.map(
  (l) =>
    `<div class="location-card"><strong>↗ ${escapeHtml(l.name)}</strong><p>${escapeHtml(l.detail)}</p></div>`,
).join("");
$("#privacyButton").addEventListener("click", () =>
  $("#privacyDialog").showModal(),
);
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
  counts();
  renderOrders();
  if (page === "dispatch") renderDispatch();
  $("#privacyDialog").close();
  toast("PathGo data cleared from this device.");
});
window.addEventListener("storage", () => {
  demoOrders = read("pathgo:demo-orders", []);
  cart = read("pathgo:cart", []);
  pilotEntries = read("pathgo:pilot-entries", []);
  counts();
  if (page === "orders") refreshOrders({ quiet: true });
  if (page === "dispatch") renderDispatch().catch((e) => toast(e.message));
});
async function init() {
  setActiveCategory("All");
  counts();
  try {
    const config = await api({ action: "config" });
    mode = config.mode === "pilot" ? "pilot" : "demo";
    $("#modeLabel").textContent =
      mode === "pilot" ? "Supervised pilot" : "Demo experience";
    $("#modeDetail").textContent =
      mode === "pilot"
        ? "Requests need team confirmation · no live robot connection"
        : "Explore a delivery · no real orders or charges";
  } catch {
    mode = "demo";
    $("#modeLabel").textContent = "Offline demo";
    $("#modeDetail").textContent = "Requests stay in this browser";
  }
  renderBag();
  route();
  setInterval(() => {
    if (document.hidden || mode !== "pilot") return;
    if ($("#trackDialog").open) openTracking(selectedOrderId).catch(() => {});
    if (page === "orders") refreshOrders({ quiet: true });
  }, 15000);
}
init();
