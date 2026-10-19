import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { JSDOM } from "jsdom";
import * as domain from "../frontend/domain.js";
import { createService } from "../server/service.js";
const html = await readFile(
  new URL("../frontend/main.html", import.meta.url),
  "utf8",
);
const script = (
  await readFile(new URL("../frontend/app.js", import.meta.url), "utf8")
).replace(/^import\s*\{[\s\S]*?\}\s*from\s*["']\.\/domain\.js["'];?/, "");
const settle = () => new Promise((r) => setTimeout(r, 20));
async function browser({ service, stored = {} } = {}) {
  const dom = new JSDOM(html, {
    url: "https://pathgo.test/",
    runScripts: "outside-only",
    pretendToBeVisual: true,
  });
  const w = dom.window;
  const errors = [];
  w.addEventListener("error", (e) => errors.push(e.message));
  Object.assign(w, domain);
  w.scrollTo = () => {};
  w.matchMedia = () => ({ matches: true });
  w.confirm = () => true;
  w.HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  w.HTMLDialogElement.prototype.close = function () {
    this.open = false;
  };
  w.fetch = async (url, options) => {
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
  const b = await browser();
  try {
    const { w, doc } = b;
    assert.equal(doc.querySelectorAll("[data-add]").length, 4);
    type(w, doc.querySelector("#searchInput"), "no-such-food");
    assert.equal(doc.querySelector("#emptyState").hidden, false);
    type(w, doc.querySelector("#searchInput"), "");
    doc.querySelector('[data-add="bowl"]').click();
    doc.querySelector('[data-add="bowl"]').click();
    assert.equal(doc.querySelector("#bagCount").textContent, "2");
    doc.querySelector("#bagButton").click();
    assert.equal(doc.querySelector("#bagDialog").open, true);
    doc.querySelector('[data-delta="-1"]').click();
    assert.equal(doc.querySelector("#bagCount").textContent, "1");
    const form = doc.querySelector("#requestForm");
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
    doc.querySelector('[data-add="bowl"]').click();
    assert.equal(doc.querySelector("#bagCount").textContent, "0");
    doc.querySelector("#requestButton").click();
    const form = doc.querySelector("#requestForm");
    form.elements.name.value = "Ellie";
    form.elements.reference.value = "ORDER-42";
    submit(w, form);
    await settle();
    assert.equal(records.size, 1);
    assert.equal(
      doc.querySelector("#trackTitle").textContent,
      "Request received",
    );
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
    assert.equal(
      w.localStorage.getItem("pathgo:pilot-entries").includes(secret),
      false,
    );
    assert.deepEqual(b.errors, []);
  } finally {
    b.close();
  }
});
