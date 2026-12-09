// End-to-end test for Phase 3A (interactive editable sandbox).
//
// Run:
//   1. npm run dev            (dev server on :3000)
//   2. npm i --no-save puppeteer-core @sparticuz/chromium
//   3. node e2e-phase3a.mjs
//
// The sandbox blocks supabase.co, so every Supabase request is answered
// with canned data that mirrors the real seed (6 modules, 4 labs —
// including the Free Build Sandbox).
//
// Covers: read-only lessons stay read-only, toolbox drag-to-add,
// handle-to-handle cable creation, config sheet edits (IP + random MAC),
// From/To selectors, ping success + toast, cable deletion → drop narration,
// node deletion (button + keyboard), and Clear Canvas.
import { mkdirSync } from "node:fs";
import { inflate, setupLambdaEnvironment } from "@sparticuz/chromium";
import chromium from "@sparticuz/chromium";
import puppeteer from "puppeteer-core";
import { fileURLToPath } from "node:url";

const binDir = fileURLToPath(
  new URL("./node_modules/@sparticuz/chromium/bin/", import.meta.url)
);
await inflate(`${binDir}al2023.tar.br`);
setupLambdaEnvironment("/tmp/al2023/lib");

const BASE = "http://localhost:3000";
const SHOTS = new URL("./e2e-shots/", import.meta.url).pathname;
mkdirSync(SHOTS, { recursive: true });
const M1 = "00000000-0000-4000-8000-000000000001"; // What Is a Network?

let failures = 0;
function check(name, cond, extra = "") {
  console.log(`${cond ? "PASS" : "FAIL"}  ${name}${cond ? "" : `  :: ${extra}`}`);
  if (!cond) failures += 1;
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
// innerText reflects CSS text-transform, so compare case-insensitively.
const includesCI = (haystack, needle) =>
  haystack.toLowerCase().includes(needle.toLowerCase());

const MODULES = [
  {
    id: M1,
    title: "What Is a Network?",
    what_is_it: "A network is two or more computers connected together so they can share things.",
    why_we_need_it: "Networks turn lonely, isolated computers into a team.",
    how_it_works: "Devices on a network agree on shared rules and connect through cables or radio waves.",
    difficulty_level: "beginner",
    order_index: 1,
  },
  {
    id: "00000000-0000-4000-8000-000000000003",
    title: "Packets: How Data Travels",
    what_is_it: "A packet is a small labeled chunk of data that travels across a network.",
    why_we_need_it: "Big files would never fit in one message, so they are split into packets.",
    how_it_works: "Packets are numbered so the destination can put them back in order.",
    difficulty_level: "beginner",
    order_index: 3,
  },
];

const SANDBOX_TOPOLOGY = {
  devices: [
    { id: "pc-a", kind: "pc", name: "PC-A", ip: "192.168.1.10", subnetMask: "255.255.255.0", mac: "02:00:00:00:00:0a" },
    { id: "pc-b", kind: "pc", name: "PC-B", ip: "192.168.1.20", subnetMask: "255.255.255.0", mac: "02:00:00:00:00:0b" },
    { id: "sw1", kind: "switch", name: "Switch 1", mac: "02:00:00:00:00:cc" },
  ],
  links: [
    { id: "l-a", source: "pc-a", target: "sw1" },
    { id: "l-b", source: "sw1", target: "pc-b" },
  ],
};

const LABS = [
  {
    id: "00000000-0000-4000-8000-000000000101",
    module_id: M1,
    title: "Lab 1: First Ping",
    initial_topology_json: {
      devices: [
        { id: "pc-a", kind: "pc", name: "PC-A", ip: "192.168.1.10", subnetMask: "255.255.255.0", mac: "02:00:00:00:00:0a" },
        { id: "switch-1", kind: "switch", name: "Switch", mac: "02:00:00:00:00:10" },
        { id: "pc-b", kind: "pc", name: "PC-B", ip: "192.168.1.20", subnetMask: "255.255.255.0", mac: "02:00:00:00:00:0b" },
      ],
      links: [
        { id: "l-a-sw", source: "pc-a", target: "switch-1" },
        { id: "l-sw-b", source: "switch-1", target: "pc-b" },
      ],
    },
    success_criteria: "Watch the ARP request find PC-B's address.\nSend the ping and see the reply come all the way back.",
    created_at: "2026-12-09T14:20:00+00:00",
    modules: { id: M1, title: "What Is a Network?", order_index: 1, difficulty_level: "beginner" },
  },
  {
    id: "00000000-0000-4000-8000-000000000102",
    module_id: "00000000-0000-4000-8000-000000000004",
    title: "Lab 2: Cross the Router",
    initial_topology_json: {
      devices: [
        { id: "pc-a", kind: "pc", name: "PC-A", ip: "192.168.1.10", subnetMask: "255.255.255.0", defaultGateway: "192.168.1.1", mac: "02:00:00:00:00:0a" },
        { id: "switch-1", kind: "switch", name: "Switch 1", mac: "02:00:00:00:00:10" },
        { id: "router-1", kind: "router", name: "Router 1", ip: "192.168.1.1", subnetMask: "255.255.255.0", mac: "02:00:00:00:00:01" },
        { id: "router-2", kind: "router", name: "Router 2", ip: "192.168.2.1", subnetMask: "255.255.255.0", mac: "02:00:00:00:00:02" },
        { id: "switch-2", kind: "switch", name: "Switch 2", mac: "02:00:00:00:00:20" },
        { id: "pc-b", kind: "pc", name: "PC-B", ip: "192.168.2.20", subnetMask: "255.255.255.0", defaultGateway: "192.168.2.1", mac: "02:00:00:00:00:0b" },
      ],
      links: [
        { id: "l1", source: "pc-a", target: "switch-1" },
        { id: "l2", source: "switch-1", target: "router-1" },
        { id: "l3", source: "router-1", target: "router-2" },
        { id: "l4", source: "router-2", target: "switch-2" },
        { id: "l5", source: "switch-2", target: "pc-b" },
      ],
    },
    success_criteria: "Count how many times the MAC addresses change at the routers.\nNotice the IP addresses never change.",
    created_at: "2026-12-09T14:21:00+00:00",
    modules: { id: "00000000-0000-4000-8000-000000000004", title: "Routers & Switches: The Traffic Directors", order_index: 4, difficulty_level: "beginner" },
  },
  {
    id: "00000000-0000-4000-8000-000000000103",
    module_id: "00000000-0000-4000-8000-000000000003",
    title: "Lab 3: Find the Broken Cable",
    initial_topology_json: {
      devices: [
        { id: "pc-a", kind: "pc", name: "PC-A", ip: "192.168.1.10", subnetMask: "255.255.255.0", mac: "02:00:00:00:00:0a" },
        { id: "switch-1", kind: "switch", name: "Switch", mac: "02:00:00:00:00:10" },
        { id: "pc-b", kind: "pc", name: "PC-B", ip: "192.168.1.20", subnetMask: "255.255.255.0", mac: "02:00:00:00:00:0b" },
      ],
      links: [{ id: "l-a-sw", source: "pc-a", target: "switch-1" }],
    },
    success_criteria: "Understand why the packet dropped",
    created_at: "2026-12-09T14:22:00+00:00",
    modules: { id: "00000000-0000-4000-8000-000000000003", title: "Packets: How Data Travels", order_index: 3, difficulty_level: "beginner" },
  },
  {
    id: "00000000-0000-4000-8000-000000000104",
    module_id: "00000000-0000-4000-8000-000000000003",
    title: "Free Build Sandbox",
    initial_topology_json: SANDBOX_TOPOLOGY,
    success_criteria:
      "Add at least 2 devices to the canvas.\nConnect them with a cable by dragging between handles.\nOpen a device and set its IP address.\nSend a ping from one PC to another and read the narration.",
    created_at: "2026-12-09T14:22:00+00:00",
    modules: { id: "00000000-0000-4000-8000-000000000003", title: "Packets: How Data Travels", order_index: 3, difficulty_level: "beginner" },
  },
];

const browser = await puppeteer.launch({
  args: [...chromium.args, "--no-sandbox", "--disable-setuid-sandbox"],
  executablePath: await chromium.executablePath(),
  headless: true,
  defaultViewport: { width: 1440, height: 900 },
});

try {
  const page = await browser.newPage();
  page.on("pageerror", (err) => console.log("PAGE ERROR:", err.message));

  // ---- Canned Supabase ----
  const b64url = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
  const now = Math.floor(Date.now() / 1000);
  const userId = crypto.randomUUID();
  const email = `p3a-${Date.now()}@example.com`;
  const fakeJwt = [
    b64url({ alg: "HS256", typ: "JWT" }),
    b64url({ sub: userId, aud: "authenticated", role: "authenticated", email, exp: now + 3600, iat: now }),
    "sig",
  ].join(".");
  const fakeUser = { id: userId, aud: "authenticated", role: "authenticated", email, created_at: new Date().toISOString(), app_metadata: {}, user_metadata: {} };
  const fakeSession = { access_token: fakeJwt, token_type: "bearer", expires_in: 3600, refresh_token: "r", user: fakeUser };

  await page.setRequestInterception(true);
  page.on("request", (req) => {
    const url = req.url();
    const respond = (body, status = 200) =>
      req
        .respond({
          status,
          headers: { "content-type": "application/json" },
          body: JSON.stringify(body),
        })
        .catch(() => {});

    if (url.includes(".supabase.co/")) {
      if (url.includes("/auth/v1/signup") || url.includes("/auth/v1/token")) return respond(fakeSession);
      if (url.includes("/auth/v1/user")) return respond(fakeUser);
      if (url.includes("/rest/v1/modules")) {
        const idMatch = url.match(/id=eq\.([0-9a-f-]+)/);
        if (idMatch) return respond(MODULES.filter((m) => m.id === idMatch[1]));
        return respond(MODULES);
      }
      if (url.includes("/rest/v1/labs")) return respond(LABS);
      if (url.includes("/rest/v1/user_progress")) {
        if (req.method() === "POST") return respond({}, 201);
        return respond([]);
      }
      return respond([]);
    }
    return req.continue().catch(() => {});
  });

  // ---- Sign up ----
  await page.goto(`${BASE}/signup`, { waitUntil: "networkidle2" });
  await page.type("#email", email);
  await page.type("#password", "e2e-test-pw-123");
  await Promise.all([
    page.waitForFunction(() => location.pathname.startsWith("/dashboard"), { timeout: 30000 }),
    page.click('button[type="submit"]'),
  ]);
  console.log(`signed up as ${email}`);

  const toastText = () =>
    page.evaluate(() =>
      [...document.querySelectorAll("[data-sonner-toast]")]
        .map((t) => t.textContent || "")
        .join(" | ")
    );

  const countIn = (root, sel) =>
    root.evaluate((el, s) => el.querySelectorAll(s).length, sel);

  const nodeCount = (section) => countIn(section, ".react-flow__node");
  const edgeCount = (section) => countIn(section, ".react-flow__edge");

  console.log("stage: A read-only lesson");
  // ============ TEST A: lessons stay READ-ONLY ============
  await page.goto(`${BASE}/dashboard/learn/${M1}`, { waitUntil: "networkidle2" });
  await page.waitForFunction(
    () => document.body.innerText.toLowerCase().includes("interactive simulation:"),
    { timeout: 15000 }
  );
  let toolboxCount = await page.evaluate(
    () => document.querySelectorAll(".nl-toolbox").length
  );
  check("lesson canvas shows NO device toolbox (read-only)", toolboxCount === 0, String(toolboxCount));
  let flowCount = await page.evaluate(() => document.querySelectorAll(".react-flow").length);
  check("lesson still embeds a React Flow canvas", flowCount === 1, String(flowCount));
  const lessonSection = (await page.$$('section[aria-label="Network simulation"]'))[0];
  const fwdBtn = await lessonSection.$('button[aria-label="Step forward"]');
  await fwdBtn.click();
  await sleep(250);
  const lessonStep = await lessonSection.evaluate(
    (el) => [...el.querySelectorAll("span")].map((s) => s.textContent).find((t) => /Step \d+ of \d+/.test(t)) || ""
  );
  check("lesson playback still steps forward", lessonStep === "Step 2 of 7", lessonStep);

  console.log("stage: B labs page");
  // ============ TEST B: labs page — 4 sims, sandbox editable ============
  await page.goto(`${BASE}/dashboard/labs`, { waitUntil: "networkidle2" });
  await page.waitForFunction(
    () => document.querySelectorAll('section[aria-label="Network simulation"]').length === 4,
    { timeout: 15000 }
  );
  let body = await page.evaluate(() => document.body.innerText);
  check("labs page renders 4 simulations", includesCI(body, "4 live simulations"));
  check("sandbox lab title shown", body.includes("Free Build Sandbox"));

  const sections = await page.$$('section[aria-label="Network simulation"]');
  let sandbox = null;
  for (const s of sections) {
    if (await s.$('button[aria-label="Add Computer"]')) {
      sandbox = s;
      break;
    }
  }
  check("exactly one sandbox section (with toolbox)", !!sandbox);
  toolboxCount = await page.evaluate(() => document.querySelectorAll(".nl-toolbox").length);
  check("exactly one toolbox on the page", toolboxCount === 1, String(toolboxCount));

  // Read-only labs must not show the toolbox.
  const roToolboxes = await page.evaluate(() => {
    const secs = [...document.querySelectorAll('section[aria-label="Network simulation"]')];
    return secs.filter((s) => s.querySelector('[aria-label="Add Computer"]')).length;
  });
  check("only the sandbox lab has a toolbox", roToolboxes === 1, String(roToolboxes));

  // The sandbox is the 4th section — bring it into the viewport, because
  // raw page.mouse coordinates do NOT auto-scroll like ElementHandle.click.
  await sandbox.evaluate((el) => el.scrollIntoView({ block: "start" }));
  await sleep(300);

  check("sandbox starts with the seeded 3 devices", (await nodeCount(sandbox)) === 3, String(await nodeCount(sandbox)));
  check("sandbox starts with the seeded 2 cables", (await edgeCount(sandbox)) === 2, String(await edgeCount(sandbox)));

  console.log("stage: B1 drag-add");
  // ---- Drag a Computer from the toolbox onto the canvas ----
  // Drop slots keep successive drops from stacking on one spot.
  const SLOTS = [
    [0.3, 0.72],
    [0.7, 0.3],
    [0.5, 0.85],
    [0.35, 0.35],
  ];
  let slotIndex = 0;
  const dragToolToCanvas = async (ariaLabel) => {
    const [fx, fy] = SLOTS[slotIndex++ % SLOTS.length];
    const btn = await sandbox.$(`button[aria-label="${ariaLabel}"]`);
    const bb = await btn.boundingBox();
    const flow = await sandbox.$(".react-flow");
    const fb = await flow.boundingBox();
    const sx = bb.x + bb.width / 2;
    const sy = bb.y + bb.height / 2;
    const tx = fb.x + fb.width * fx;
    const ty = fb.y + fb.height * fy;
    await page.mouse.move(sx, sy);
    await page.mouse.down();
    await page.mouse.move(sx + (tx - sx) * 0.5, sy + (ty - sy) * 0.4, { steps: 6 });
    await page.mouse.move(tx, ty, { steps: 8 });
    await page.mouse.up();
    await sleep(500);
  };

  await dragToolToCanvas("Add Computer");
  check("dragging a Computer adds a node (PC-C)", (await nodeCount(sandbox)) === 4, String(await nodeCount(sandbox)));
  body = await sandbox.evaluate((el) => el.textContent || "");
  check("new PC gets the friendly name PC-C", body.includes("PC-C"), body.slice(0, 200));

  await dragToolToCanvas("Add Switch");
  check("dragging a Switch adds a node (Switch 2)", (await nodeCount(sandbox)) === 5, String(await nodeCount(sandbox)));
  body = await sandbox.evaluate((el) => el.textContent || "");
  check("new switch gets the friendly name Switch 2", body.includes("Switch 2"));

  console.log("stage: B2 connect");
  // ---- Connect PC-C → Switch 2 by dragging handle to handle ----
  const handlePoint = (nodeText, which) =>
    sandbox.evaluate(
      (el, { nodeText, which }) => {
        const nodes = [...el.querySelectorAll(".react-flow__node")];
        const node = nodes.find((n) => (n.textContent || "").includes(nodeText));
        if (!node) return null;
        const handles = node.querySelectorAll(".react-flow__handle");
        // DeviceNode renders [0] = target (left), [1] = source (right).
        const h = which === "source" ? handles[1] : handles[0];
        if (!h) return null;
        const r = h.getBoundingClientRect();
        return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
      },
      { nodeText, which }
    );

  const from = await handlePoint("PC-C", "source");
  const to = await handlePoint("Switch 2", "target");
  check("handles located for connection", !!from && !!to, JSON.stringify({ from, to }));
  if (from && to) {
    await page.mouse.move(from.x, from.y);
    await page.mouse.down();
    await page.mouse.move(from.x + (to.x - from.x) * 0.5, from.y + (to.y - from.y) * 0.5, { steps: 8 });
    await page.mouse.move(to.x, to.y, { steps: 8 });
    await page.mouse.up();
    await sleep(500);
  }
  check("dragging between handles creates a cable", (await edgeCount(sandbox)) === 3, String(await edgeCount(sandbox)));

  await page.screenshot({ path: `${SHOTS}sandbox-built.png`, fullPage: true });
  console.log("shot: sandbox-built.png");

  console.log("stage: B3 config sheet");
  // ---- Config sheet: click PC-C, set IP, generate MAC ----
  const nodeBox = (nodeText) =>
    sandbox.evaluate((el, nodeText) => {
      const nodes = [...el.querySelectorAll(".react-flow__node")];
      const node = nodes.find((n) => (n.textContent || "").includes(nodeText));
      if (!node) return null;
      const r = node.getBoundingClientRect();
      return { x: r.x + r.width / 2, y: r.y + r.height / 2, id: node.getAttribute("data-id") };
    }, nodeText);
  const pcBox = await nodeBox("PC-C");
  check("PC-C node located for click", !!pcBox, JSON.stringify(pcBox));
  if (pcBox) await page.mouse.click(pcBox.x, pcBox.y);

  await page.waitForSelector("#device-ip", { visible: true, timeout: 8000 }).catch(() => {});
  let sheetOpen = await page.evaluate(() => !!document.querySelector("#device-ip"));
  check("clicking a device opens the config sheet", sheetOpen);
  const sheetTitle = await page.evaluate(
    () => document.querySelector("[role='dialog'] [data-slot='sheet-title'], [role='dialog'] h2")?.textContent || ""
  );
  check("sheet is titled for the device", includesCI(sheetTitle, "Configure PC-C"), sheetTitle);

  const macBefore = await page.$eval("#device-mac", (el) => el.value);
  await page.click("#device-ip");
  await page.type("#device-ip", "10.0.0.99");
  await page.click("#device-mask");
  await page.type("#device-mask", "255.255.255.0");
  await sleep(300);
  body = await sandbox.evaluate((el) => el.textContent || "");
  check("typed IP appears on the node immediately", body.includes("10.0.0.99"));

  // Generate Random MAC
  const genBtn = await page.evaluateHandle(() =>
    [...document.querySelectorAll("[role='dialog'] button")].find((b) =>
      (b.textContent || "").includes("Generate")
    )
  );
  await genBtn.asElement().click();
  await sleep(200);
  const macAfter = await page.$eval("#device-mac", (el) => el.value);
  check("Generate Random MAC changes the address", macAfter !== macBefore && /^02(:[0-9a-f]{2}){5}$/.test(macAfter), `${macBefore} → ${macAfter}`);

  await page.screenshot({ path: `${SHOTS}config-sheet.png` });
  console.log("shot: config-sheet.png");

  const doneBtn = await page.evaluateHandle(() =>
    [...document.querySelectorAll("[role='dialog'] button")].find((b) =>
      (b.textContent || "").trim() === "Done"
    )
  );
  await doneBtn.asElement().click();
  await sleep(400);
  sheetOpen = await page.evaluate(() => !!document.querySelector("#device-ip"));
  check("Done closes the config sheet", !sheetOpen);

  console.log("stage: B4 ping success");
  // ---- From/To selectors + Send Ping succeeds ----
  const endpoints = await page.evaluate(() => ({
    from: document.querySelector("#ping-from")?.value,
    to: document.querySelector("#ping-to")?.value,
    fromText: document.querySelector("#ping-from")?.selectedOptions[0]?.textContent,
    toText: document.querySelector("#ping-to")?.selectedOptions[0]?.textContent,
  }));
  check(
    "From/To selectors default to the two PCs",
    endpoints.from === "pc-a" && endpoints.to === "pc-b" && endpoints.fromText === "PC-A" && endpoints.toText === "PC-B",
    JSON.stringify(endpoints)
  );

  // Walk the seeded ping (7 steps) to the reply.
  const stepForward = async (sec) => {
    for (let i = 0; i < 4; i++) {
      const before = await sec.evaluate(
        (el) => [...el.querySelectorAll("span")].map((s) => s.textContent).find((t) => /Step \d+ of \d+/.test(t)) || ""
      );
      const btn = await sec.$('button[aria-label="Step forward"]');
      if (!btn) throw new Error("no step-forward button");
      await btn.click();
      await sleep(250);
      const after = await sec.evaluate(
        (el) => [...el.querySelectorAll("span")].map((s) => s.textContent).find((t) => /Step \d+ of \d+/.test(t)) || ""
      );
      if (after !== before) return after;
    }
    throw new Error("step forward did not advance");
  };
  let counter = "";
  for (let i = 0; i < 6; i++) counter = await stepForward(sandbox);
  check("sandbox ping reaches step 7 of 7", counter === "Step 7 of 7", counter);
  await page
    .waitForFunction(
      () =>
        [...document.querySelectorAll("[data-sonner-toast]")].some((t) =>
          (t.textContent || "").includes("Simulation Complete!")
        ),
      { timeout: 6000 }
    )
    .catch(() => {});
  check(
    'toast "Simulation Complete!" fires for the sandbox ping',
    (await toastText()).includes("Simulation Complete!"),
    await toastText()
  );
  const finalNarr = await sandbox.evaluate(
    (el) => el.querySelector(".nl-narration")?.textContent || ""
  );
  // The reply arrives back at the SOURCE — the narration names PC-A.
  check("final narration shows the reply arriving", finalNarr.includes("PC-A"), finalNarr);

  console.log("stage: B5 cable delete");
  // ---- Delete a cable → ping drops with a readable reason ----
  const edgePoint = await sandbox.evaluate((el) => {
    const p = el.querySelector("path.nl-edge-hit"); // first cable (pc-a → sw1)
    if (!p) return null;
    const len = p.getTotalLength();
    const pt = p.getPointAtLength(len / 2);
    const m = p.getScreenCTM();
    return { x: m.a * pt.x + m.c * pt.y + m.e, y: m.b * pt.x + m.d * pt.y + m.f };
  });
  check("cable hit area located", !!edgePoint, JSON.stringify(edgePoint));
  if (edgePoint) await page.mouse.click(edgePoint.x, edgePoint.y);
  await sleep(300);
  const selectedEdges = await countIn(sandbox, ".react-flow__edge.selected");
  check("clicking a cable selects it", selectedEdges === 1, String(selectedEdges));

  await page.keyboard.press("Backspace");
  await sleep(500);
  check("Backspace deletes the selected cable", (await edgeCount(sandbox)) === 2, String(await edgeCount(sandbox)));
  const dropNarr = await sandbox.evaluate(
    (el) => el.querySelector(".nl-narration")?.textContent || ""
  );
  check("UI shows WHY the ping dropped", /dropped/i.test(dropNarr), dropNarr);

  await page.screenshot({ path: `${SHOTS}sandbox-dropped.png`, fullPage: true });
  console.log("shot: sandbox-dropped.png");

  console.log("stage: B6 node delete");
  // ---- Delete a node with the visible ✕ button ----
  // Clicking a node opens its config sheet (by design) — close it first;
  // the node stays selected, so its delete button is reachable.
  const pcBox2 = await nodeBox("PC-C");
  if (pcBox2) await page.mouse.click(pcBox2.x, pcBox2.y);
  await page.waitForSelector("#device-ip", { visible: true, timeout: 5000 }).catch(() => {});
  check("clicking a node opens its sheet before deleting", await page.evaluate(() => !!document.querySelector("#device-ip")));
  await page.keyboard.press("Escape");
  await sleep(400);
  const deleteBtn = await page.$('button[aria-label="Delete PC-C"]');
  check("selected node shows its delete button", !!deleteBtn);
  if (deleteBtn) await deleteBtn.click();
  await sleep(400);
  check("delete button removes the node (and its cable)", (await nodeCount(sandbox)) === 4, String(await nodeCount(sandbox)));
  check("the deleted node's cable is gone too", (await edgeCount(sandbox)) === 1, String(await edgeCount(sandbox)));

  // ---- Delete a node with the Delete key ----
  const swBox = await nodeBox("Switch 2");
  if (swBox) await page.mouse.click(swBox.x, swBox.y);
  await page.waitForSelector("#device-name", { visible: true, timeout: 5000 }).catch(() => {});
  await page.keyboard.press("Escape");
  await sleep(400);
  await page.keyboard.press("Delete");
  await sleep(400);
  check("Delete key removes the selected node", (await nodeCount(sandbox)) === 3, String(await nodeCount(sandbox)));

  console.log("stage: B7 clear");
  // ---- Clear Canvas ----
  const clearBtn = await page.$('button[aria-label="Clear Canvas"]');
  check("Clear Canvas button present", !!clearBtn);
  if (clearBtn) await clearBtn.click();
  await sleep(500);
  check("Clear Canvas empties the canvas", (await nodeCount(sandbox)) === 0 && (await edgeCount(sandbox)) === 0,
    `nodes=${await nodeCount(sandbox)} edges=${await edgeCount(sandbox)}`);
  body = await sandbox.evaluate((el) => el.textContent || "");
  check("empty-canvas hint appears", body.includes("Drag a Computer or Switch"));
  const fromOpts = await page.evaluate(() =>
    [...document.querySelectorAll("#ping-from option")].map((o) => o.textContent)
  );
  check("selectors show 'No computers yet' after clear", fromOpts.join(",") === "No computers yet", fromOpts.join(","));

  await page.screenshot({ path: `${SHOTS}sandbox-cleared.png`, fullPage: true });
  console.log("shot: sandbox-cleared.png");

  console.log("stage: B8 rebuild");
  // ---- Rebuild after clear: drag two PCs + a switch, connect, ping ----
  await dragToolToCanvas("Add Computer"); // PC-A
  await dragToolToCanvas("Add Computer"); // PC-B
  await dragToolToCanvas("Add Switch"); // Switch 1
  check("canvas can be rebuilt after clearing", (await nodeCount(sandbox)) === 3, String(await nodeCount(sandbox)));

  // ---- Drag an existing node (Phase 3A: nodes are movable) ----
  const dragBox1 = await nodeBox("PC-A");
  if (dragBox1) {
    await page.mouse.move(dragBox1.x, dragBox1.y);
    await page.mouse.down();
    await page.mouse.move(dragBox1.x + 130, dragBox1.y + 55, { steps: 10 });
    await page.mouse.up();
    await sleep(400);
  }
  const dragBox2 = await nodeBox("PC-A");
  const nodeMoved =
    !!dragBox1 &&
    !!dragBox2 &&
    (Math.abs(dragBox2.x - dragBox1.x) > 60 || Math.abs(dragBox2.y - dragBox1.y) > 30);
  check("existing devices can be dragged around", nodeMoved, JSON.stringify({ dragBox1, dragBox2 }));
  const f1 = await handlePoint("PC-A", "source");
  const t1 = await handlePoint("Switch 1", "target");
  if (f1 && t1) {
    await page.mouse.move(f1.x, f1.y);
    await page.mouse.down();
    await page.mouse.move((f1.x + t1.x) / 2, (f1.y + t1.y) / 2, { steps: 6 });
    await page.mouse.move(t1.x, t1.y, { steps: 6 });
    await page.mouse.up();
    await sleep(400);
  }
  const f2 = await handlePoint("Switch 1", "source");
  const t2 = await handlePoint("PC-B", "target");
  if (f2 && t2) {
    await page.mouse.move(f2.x, f2.y);
    await page.mouse.down();
    await page.mouse.move((f2.x + t2.x) / 2, (f2.y + t2.y) / 2, { steps: 6 });
    await page.mouse.move(t2.x, t2.y, { steps: 6 });
    await page.mouse.up();
    await sleep(400);
  }
  check("two cables connect the rebuilt network", (await edgeCount(sandbox)) === 2, String(await edgeCount(sandbox)));

  // Fresh PCs have no IPs → ping must drop with an explanation.
  const pingBtn = await sandbox.evaluateHandle(() =>
    [...document.querySelectorAll("section[aria-label='Network simulation'] button")].find(
      (b) => (b.textContent || "").includes("Send Ping")
    )
  );
  await pingBtn.asElement().click();
  await sleep(600);
  const noIpNarr = await sandbox.evaluate(
    (el) => el.querySelector(".nl-narration")?.textContent || ""
  );
  check("ping without IPs is explained in the narration", noIpNarr.trim().length > 20, noIpNarr);
} catch (err) {
  console.error("E2E ERROR:", err);
  failures += 1;
  try {
    const pages = await browser.pages();
    const p = pages[pages.length - 1];
    if (p) {
      console.log("URL:", p.url());
      console.log("TEXT:", ((await p.evaluate(() => document.body.innerText)) || "").slice(0, 500));
    }
  } catch {
    /* ignore */
  }
} finally {
  await browser.close();
}

console.log(failures === 0 ? "\nE2E Phase 3A: ALL CHECKS PASSED" : `\nE2E Phase 3A: ${failures} FAILURES`);
process.exit(failures === 0 ? 0 : 1);
