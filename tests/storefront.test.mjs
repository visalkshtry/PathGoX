import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { JSDOM } from "jsdom";
import * as domain from "../frontend/domain.js";
import * as campusMap from "../frontend/campus-map.js";
import { createService } from "../server/service.js";
const html = await readFile(
  new URL("../frontend/main.html", import.meta.url),
  "utf8",
);
const css = await readFile(new URL("../frontend/styles.css", import.meta.url), "utf8");
const script = (
  await readFile(new URL("../frontend/app.js", import.meta.url), "utf8")
)
  .replace(/^import\s*\{[\s\S]*?\}\s*from\s*["']\.\/domain\.js["'];?/, "")
  .replace(/^\s*import\s*\{[^}]*\}\s*from\s*["']\.\/campus-map\.js["'];?/, "");
const settle = () => new Promise((r) => setTimeout(r, 20));
async function browser({ service, stored = {}, sessionStored = {}, fetcher } = {}) {
  const dom = new JSDOM(html, {
    url: "https://pathgo.test/",
    runScripts: "outside-only",
    pretendToBeVisual: true,
  });
  const w = dom.window;
  const style = w.document.createElement("style");
  style.textContent = css;
  w.document.head.append(style);
  const errors = [];
  w.addEventListener("error", (e) => errors.push(e.message));
  Object.assign(w, domain, campusMap);
  w.scrollTo = () => {};
  w.matchMedia = () => ({ matches: true });
  w.confirm = () => true;
  w.HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  w.HTMLDialogElement.prototype.close = function () {
    this.open = false;
    this.dispatchEvent(new w.Event("close"));
  };
  w.fetch = async (url, options) => {
    if (fetcher) return fetcher(url, options);
    const u = new URL(url, w.location.href);
    const r = service
      ? await service({
          method: options.method,
          query: Object.fromEntries(u.searchParams),
          authorization: options.headers.Authorization || "",
          body: options.body ? JSON.parse(options.body) : {},
          ip: "test",
        })
      : { status: 200, body: { mode: "demo" } };
    return {
      ok: r.status < 400,
      json: async () => JSON.parse(JSON.stringify(r.body)),
    };
  };
  for (const [k, v] of Object.entries(stored)) w.localStorage.setItem(k, v);
  for (const [k, v] of Object.entries(sessionStored)) w.sessionStorage.setItem(k, v);
  w.eval(script);
  await settle();
  return { w, doc: w.document, close: () => w.close(), errors };
}
function submit(w, form) {
  form.dispatchEvent(
    new w.Event("submit", { bubbles: true, cancelable: true }),
  );
}
function type(w, input, value) {
  input.value = value;
  input.dispatchEvent(new w.Event("input", { bubbles: true }));
}

test("storefront demo supports searching, bag quantity, request, full timeline, and reload", async () => {
  const b = await browser({
    stored: {
      "pathgo:cart": JSON.stringify([
        { id: "bowl", qty: 1 },
        { id: "pc-combo-meals", qty: 1 },
        { id: "no-drink-campus-cupboard", qty: 1 },
      ]),
    },
  });
  try {
    const { w, doc } = b;
    assert.equal(doc.querySelector("#bagCount").textContent, "0");
    // Only items with a real photo are listed, and every one can be added to the bag.
    assert.equal(doc.querySelectorAll("#storeGrid .card").length, 37);
    assert.equal(doc.querySelectorAll("[data-add]").length, 37);
    assert.equal(doc.querySelectorAll('#storeGrid img[loading="lazy"][width="720"][height="480"]').length, 37);
    assert.equal(doc.querySelector(".card--text"), null);
    doc.querySelector('[data-category="Drinks"]').click();
    assert.equal(doc.querySelectorAll("#storeGrid .card").length, 15);
    assert.equal(doc.querySelectorAll("[data-add]").length, 15);
    type(w, doc.querySelector("#searchInput"), "bubblr");
    await settle();
    assert.equal(doc.querySelectorAll("[data-add]").length, 3);
    doc.querySelector('[data-category="Pizza"]').click();
    assert.equal(doc.querySelectorAll("[data-add]").length, 0);
    assert.match(doc.querySelector("#menuResults").textContent, /0 items in Pizza/);
    doc.querySelector("#resetFilters").click();
    assert.equal(doc.querySelector("#searchInput").value, "");
    assert.equal(doc.querySelectorAll("[data-add]").length, 37);
    assert.equal(doc.querySelector('[data-category="Combo Meals"]'), null);
    assert.doesNotMatch(doc.querySelector("#storeGrid").textContent, /Price not listed|Tailgate Trio|Starry/);
    doc.querySelector('[data-category="All"]').click();
    type(w, doc.querySelector("#searchInput"), "no-such-food");
    await settle();
    assert.equal(doc.querySelector("#emptyState").hidden, false);
    type(w, doc.querySelector("#searchInput"), "");
    await settle();
    doc.querySelector('[data-add="walking-tacos"]').click();
    doc.querySelector('[data-add="walking-tacos"]').click();
    assert.equal(doc.querySelector("#bagCount").textContent, "2");
    doc.querySelector("#bagButton").click();
    assert.equal(doc.querySelector("#bagDialog").open, true);
    doc.querySelector('[data-delta="-1"]').click();
    assert.equal(doc.querySelector("#bagCount").textContent, "1");
    assert.equal(doc.querySelector(".bag-total strong").textContent, "$6.50");
    const form = doc.querySelector("#requestForm");
    form.elements.pickup.value = "phoenix-club";
    form.elements.name.value = "Bishal";
    form.elements.notes.value = "<img src=x onerror=alert(1)>";
    submit(w, form);
    await settle();
    assert.equal(doc.querySelector("#trackDialog").open, true);
    assert.equal(
      doc.querySelector("#trackTitle").textContent,
      "Request received",
    );
    assert.equal(
      doc.querySelector("#trackingContent img"),
      null,
      "Notes must remain text",
    );
    assert.equal(doc.querySelector("#bagCount").textContent, "0");
    for (let i = 0; i < 5; i++) {
      doc.querySelector("[data-advance]").click();
      await settle();
    }
    assert.equal(doc.querySelector("#trackTitle").textContent, "Delivered");
    assert.equal(doc.querySelectorAll(".timeline .done").length, 6);
    const stored = Object.fromEntries(
      Object.keys(w.localStorage).map((k) => [k, w.localStorage.getItem(k)]),
    );
    const reloaded = await browser({ stored });
    try {
      reloaded.w.location.hash = "orders";
      await settle();
      assert.match(
        reloaded.doc.querySelector("#ordersList").textContent,
        /Delivered/,
      );
    } finally {
      reloaded.close();
    }
    assert.deepEqual(b.errors, []);
  } finally {
    b.close();
  }
});

test("budget filtering, sorting, and the running bag preserve quantities and keyboard focus", async () => {
  const b = await browser();
  try {
    const { w, doc } = b;
    const prices = () => [...doc.querySelectorAll("[data-add]")].map((button) => domain.MENU.find((item) => item.id === button.dataset.add).price);
    doc.querySelector("#budgetFilter").click();
    assert(prices().length > 0 && prices().every((price) => price <= 5));
    const sort = doc.querySelector("#menuSort");
    sort.value = "price-low";
    sort.dispatchEvent(new w.Event("change"));
    assert.deepEqual(prices(), [...prices()].sort((a, b) => a - b));
    type(w, doc.querySelector("#searchInput"), "pizza");
    assert.equal(doc.querySelectorAll("[data-add]").length, 0);
    doc.querySelector("#resetFilters").click();
    assert.equal(sort.value, "menu");
    assert.equal(doc.querySelector("#budgetFilter").getAttribute("aria-pressed"), "false");
    doc.querySelector('[data-add="walking-tacos"]').click();
    doc.querySelector('[data-add="walking-tacos"]').click();
    assert.equal(doc.querySelector("#cartDock").hidden, false);
    assert.equal(doc.querySelector("#dockTotal").textContent, "$13.00");
    assert.equal(doc.querySelector('[data-cart-qty="walking-tacos"]').textContent, "2 in bag");
    doc.querySelector("#cartDock").click();
    assert.equal(doc.querySelector("#cartDock").hidden, true);
    const minus = doc.querySelector('[data-qty="walking-tacos"][data-delta="-1"]');
    minus.focus();
    minus.click();
    assert.equal(doc.activeElement.dataset.qty, "walking-tacos");
    assert.equal(doc.activeElement.dataset.delta, "-1");
    for (let i = 0; i < 9; i++) doc.querySelector('[data-qty="walking-tacos"][data-delta="1"]').click();
    assert.equal(doc.querySelector('[data-qty="walking-tacos"][data-delta="1"]').disabled, true);
    assert.equal(doc.querySelector('[data-add="walking-tacos"]').disabled, true);
    doc.querySelector("#bagDialog").dispatchEvent(new w.Event("cancel", { cancelable: true }));
    assert.equal(doc.querySelector("#dockTotal").textContent, "$65.00");
    w.location.hash = "orders";
    await settle();
    assert.equal(doc.querySelector("#cartDock").hidden, true);
    assert.deepEqual(b.errors, []);
  } finally {
    b.close();
  }
});

test("checkout drafts survive a tab reload and Phoenix Club bags retain the correct pickup", async () => {
  const b = await browser();
  try {
    const { w, doc } = b;
    doc.querySelector("#bagButton").click();
    const form = doc.querySelector("#requestForm");
    type(w, form.elements.name, "Bishal");
    type(w, form.elements.reference, "RECEIPT-42");
    form.elements.destination.value = "pamperin";
    form.elements.destination.dispatchEvent(new w.Event("change", { bubbles: true }));
    form.elements.pickup.value = "social-house";
    form.elements.pickup.dispatchEvent(new w.Event("change", { bubbles: true }));
    doc.querySelector("#bagDialog").close();
    doc.querySelector('[data-add="walking-tacos"]').click();
    doc.querySelector("#bagButton").click();
    assert.equal(form.elements.pickup.value, "phoenix-club");
    assert.equal(form.elements.pickup.disabled, true);
    const stored = Object.fromEntries(Object.keys(w.localStorage).map((key) => [key, w.localStorage.getItem(key)]));
    const sessionStored = Object.fromEntries(Object.keys(w.sessionStorage).map((key) => [key, w.sessionStorage.getItem(key)]));
    const reloaded = await browser({ stored, sessionStored });
    try {
      const nextForm = reloaded.doc.querySelector("#requestForm");
      assert.equal(nextForm.elements.name.value, "Bishal");
      assert.equal(nextForm.elements.reference.value, "RECEIPT-42");
      assert.equal(nextForm.elements.destination.value, "pamperin");
      reloaded.doc.querySelector("#bagButton").click();
      submit(reloaded.w, nextForm);
      await settle();
      assert.equal(reloaded.doc.querySelector("#trackDialog").open, true);
      assert.equal(reloaded.w.sessionStorage.getItem("pathgo:request-draft"), null);
      const orders = JSON.parse(reloaded.w.localStorage.getItem("pathgo:demo-orders"));
      assert.equal(orders[0].pickup, "phoenix-club");
      assert.equal(orders[0].destination, "pamperin");
      assert.deepEqual(reloaded.errors, []);
    } finally {
      reloaded.close();
    }
  } finally {
    b.close();
  }
});

test("malformed stored history does not prevent valid deliveries from opening", async () => {
  const at = "2026-11-01T18:00:00.000Z";
  const b = await browser({ stored: {
    "pathgo:demo-orders": JSON.stringify([null, {}, { id: "a".repeat(24), name: "Bishal", pickup: "union", destination: "library", status: "requested", createdAt: at, events: [null, { status: "requested", at }] }]),
    "pathgo:pilot-entries": JSON.stringify([null, {}, { id: "invalid", key: "invalid" }]),
  } });
  try {
    b.w.location.hash = "orders";
    await settle();
    assert.equal(b.doc.querySelectorAll(".order-card").length, 1);
    b.doc.querySelector("[data-track]").click();
    await settle();
    assert.equal(b.doc.querySelector("#trackDialog").open, true);
    assert.equal(b.doc.querySelector("#trackTitle").textContent, "Request received");
    assert.deepEqual(b.errors, []);
  } finally {
    b.close();
  }
});

test("service failures offer retry and loading controls recover when the connection returns", async () => {
  let respond;
  const b = await browser({ fetcher: () => new Promise((resolve) => { respond = resolve; }) });
  try {
    const { doc } = b;
    assert.equal(doc.querySelector("#bagButton").disabled, true);
    assert.equal(doc.querySelector("[data-add]").disabled, true);
    respond({ ok: false, json: async () => ({ error: "Unavailable" }) });
    await settle();
    assert.equal(doc.querySelector("#modeLabel").textContent, "Offline demo");
    assert.equal(doc.querySelector("#retryService").hidden, false);
    assert.equal(doc.querySelector("#bagButton").disabled, false);
    doc.querySelector("#retryService").click();
    assert.equal(doc.querySelector("#bagButton").disabled, true);
    respond({ ok: true, json: async () => ({ mode: "demo" }) });
    await settle();
    assert.equal(doc.querySelector("#modeLabel").textContent, "Demo experience");
    assert.equal(doc.querySelector("#retryService").hidden, true);
    assert.equal(doc.querySelector("#bagButton").disabled, false);
    assert.deepEqual(b.errors, []);
  } finally {
    b.close();
  }
});

test("restored layout uses centered containers, flex navigation, and a menu grid", async () => {
  const b = await browser();
  try {
    const { w, doc } = b;
    const style = (selector) => w.getComputedStyle(doc.querySelector(selector));
    assert.equal(style("body").margin, "0px");
    assert.equal(style(".container").marginInline, "auto");
    assert.equal(style(".topbar__inner").display, "flex");
    assert.equal(style(".hero").display, "grid");
    assert.equal(style("#storeGrid").display, "grid");
    assert.equal(style(".card__meta").display, "flex");
  } finally {
    b.close();
  }
});

test("an open bag refreshes safely when another tab changes stored items", async () => {
  const b = await browser();
  try {
    const { w, doc } = b;
    doc.querySelector("#bagButton").click();
    w.localStorage.setItem("pathgo:cart", JSON.stringify([
      null,
      { id: "walking-tacos", qty: 2 },
      { id: "walking-tacos", qty: 2 },
      { id: "pc-combo-meals", qty: 1 },
      { id: "bowl", qty: 1 },
    ]));
    w.dispatchEvent(new w.StorageEvent("storage", { key: "pathgo:cart" }));
    assert.equal(doc.querySelector("#bagCount").textContent, "4");
    assert.equal(doc.querySelectorAll(".bag-row").length, 1);
    assert.equal(doc.querySelector(".bag-total strong").textContent, "$26.00");
    w.localStorage.setItem("pathgo:cart", '{"invalid":true}');
    w.dispatchEvent(new w.StorageEvent("storage", { key: "pathgo:cart" }));
    assert.equal(doc.querySelector("#bagCount").textContent, "0");
    assert.match(doc.querySelector("#bagItems").textContent, /Your bag is empty/);
    assert.deepEqual(b.errors, []);
  } finally {
    b.close();
  }
});

test("dialog padding stays open, backdrop closes, and Escape restores scrolling", async () => {
  const b = await browser();
  try {
    const { w, doc } = b;
    const dialog = doc.querySelector("#bagDialog");
    dialog.getBoundingClientRect = () => ({ left: 100, top: 100, right: 500, bottom: 600 });
    doc.querySelector("#bagButton").click();
    assert.equal(doc.body.style.overflow, "hidden");
    dialog.dispatchEvent(new w.MouseEvent("click", { clientX: 110, clientY: 110 }));
    assert.equal(dialog.open, true);
    dialog.dispatchEvent(new w.MouseEvent("click", { clientX: 50, clientY: 50 }));
    assert.equal(dialog.open, false);
    assert.equal(doc.body.style.overflow, "");
    doc.querySelector("#bagButton").click();
    dialog.dispatchEvent(new w.Event("cancel", { cancelable: true }));
    assert.equal(dialog.open, false);
    assert.equal(doc.body.style.overflow, "");
    assert.deepEqual(b.errors, []);
  } finally {
    b.close();
  }
});

test("storefront pilot submits existing references and operator updates are reflected in tracking", async () => {
  const records = new Map();
  const secret = "dispatch-test-key-longer-than-thirty-two";
  const service = createService({
    enabled: true,
    operatorToken: secret,
    store: {
      allow: async () => true,
      create: async (o) => records.set(o.id, structuredClone(o)),
      get: async (id) => structuredClone(records.get(id)),
      list: async () => [...records.values()].map((o) => structuredClone(o)),
      update: async (o) => {
        records.set(o.id, structuredClone(o));
        return true;
      },
    },
  });
  const b = await browser({ service });
  try {
    const { w, doc } = b;
    assert.equal(
      doc.querySelector("#modeLabel").textContent,
      "Supervised pilot",
    );
    // Pilot orders use the bag; the UWGB Dining order number is still required.
    doc.querySelector('[data-add="walking-tacos"]').click();
    assert.equal(doc.querySelector("#bagCount").textContent, "1");
    doc.querySelector("#bagButton").click();
    const form = doc.querySelector("#requestForm");
    assert.equal(form.elements.reference.required, true);
    assert.match(doc.querySelector("#bagItems").textContent, /Walking Tacos/);
    assert.match(doc.querySelector("#bagItems").textContent, /about \d+ min after pickup/);
    form.elements.name.value = "Ellie";
    form.elements.reference.value = "ORDER-42";
    submit(w, form);
    await settle();
    assert.equal(records.size, 1);
    assert.deepEqual([...records.values()][0].items, [{ id: "walking-tacos", qty: 1 }]);
    assert.equal(doc.querySelector("#bagCount").textContent, "0");
    assert.equal(
      doc.querySelector("#trackTitle").textContent,
      "Request received",
    );
    // The route map and an ETA show from the start, before any live GPS.
    assert(doc.querySelector("#trackingContent .tracking-map"));
    assert.match(doc.querySelector(".tracking-eta").textContent, /Waiting for the team to confirm/);
    assert.match(doc.querySelector("#trackingContent").textContent, /1× Walking Tacos/);
    doc.querySelector("#trackDialog").close();
    w.location.hash = "dispatch";
    await settle();
    const login = doc.querySelector("#dispatchLogin");
    assert(login);
    login.elements.key.value = secret;
    submit(w, login);
    await settle();
    doc.querySelector('[data-status="accepted"]').click();
    await settle();
    assert.equal([...records.values()][0].status, "accepted");
    w.location.hash = "orders";
    await settle();
    doc.querySelector("[data-track]").click();
    await settle();
    assert.equal(
      doc.querySelector("#trackTitle").textContent,
      "Team confirmed",
    );
    assert.match(doc.querySelector(".tracking-eta").textContent, /Confirmed/);
    assert(doc.querySelector("#trackingContent .map-robot--estimated"));
    assert.equal(
      w.localStorage.getItem("pathgo:pilot-entries").includes(secret),
      false,
    );
    assert.deepEqual(b.errors, []);
  } finally {
    b.close();
  }
});
