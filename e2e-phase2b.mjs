// End-to-end test for Phase 2B (simulator embedded in lessons & labs).
//
// Run:
//   1. npm run dev            (dev server on :3000)
//   2. npm i --no-save puppeteer-core @sparticuz/chromium
//   3. node e2e-phase2b.mjs
//
// The sandbox blocks supabase.co, so every Supabase request is answered
// with canned data that mirrors the real seed (6 modules, 4 labs).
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
const M5 = "00000000-0000-4000-8000-000000000005"; // OSI (no simulator)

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
    how_it_works: "Devices on a network agree on shared rules and connect through cables or radio waves.\n\nEach device gets a way to identify itself, and messages are split into small envelopes, addressed, and delivered.",
    difficulty_level: "beginner",
    order_index: 1,
  },
  {
    id: "00000000-0000-4000-8000-000000000002",
    title: "IP Addresses: The Home Addresses of Devices",
    what_is_it: "An IP address is a unique number assigned to every device on a network.",
    why_we_need_it: "Without IP addresses the network would have no idea where to deliver a message.",
    how_it_works: "When a device joins a network it asks for an IP address, usually from a router.",
    difficulty_level: "beginner",
    order_index: 2,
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
  {
    id: "00000000-0000-4000-8000-000000000004",
    title: "Routers & Switches: The Traffic Directors",
    what_is_it: "Switches connect devices in one network; routers connect networks together.",
    why_we_need_it: "Without them every message would have to be shouted to everyone.",
    how_it_works: "Switches forward frames by MAC address. Routers rewrite MACs but keep IPs.",
    difficulty_level: "beginner",
    order_index: 4,
  },
  {
    id: M5,
    title: "The OSI Model: Networking's Seven-Layer Map",
    what_is_it: "The OSI model splits networking into seven layers.",
    why_we_need_it: "It gives engineers a shared language for where a problem lives.",
    how_it_works: "Each layer adds its own header as the data travels down the stack.",
    difficulty_level: "intermediate",
    order_index: 5,
  },
  {
    id: "00000000-0000-4000-8000-000000000006",
    title: "DNS: The Internet's Phonebook",
    what_is_it: "DNS turns website names into IP addresses.",
    why_we_need_it: "You cannot memorize every number on the internet.",
    how_it_works: "Your device asks a DNS server which IP belongs to the name.",
    difficulty_level: "beginner",
    order_index: 6,
  },
];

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
    success_criteria:
      "Watch the ARP request find PC-B's address.\nSend the ping and see the reply come all the way back.",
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
    success_criteria:
      "Count how many times the MAC addresses change at the routers.\nNotice the IP addresses never change.",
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
    initial_topology_json: {
      devices: [
        { id: "pc-a", kind: "pc", name: "PC-A", ip: "192.168.1.10", subnetMask: "255.255.255.0", mac: "02:00:00:00:00:0a" },
        { id: "pc-b", kind: "pc", name: "PC-B", ip: "192.168.1.20", subnetMask: "255.255.255.0", mac: "02:00:00:00:00:0b" },
        { id: "sw1", kind: "switch", name: "Switch 1", mac: "02:00:00:00:00:cc" },
      ],
      links: [
        { id: "l-a", source: "pc-a", target: "sw1" },
        { id: "l-b", source: "sw1", target: "pc-b" },
      ],
    },
    success_criteria: "Add at least 2 devices to the canvas.\nConnect them with a cable by dragging between handles.\nOpen a device and set its IP address.\nSend a ping from one PC to another and read the narration.",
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
  const email = `p2b-${Date.now()}@example.com`;
  const fakeJwt = [
    b64url({ alg: "HS256", typ: "JWT" }),
    b64url({ sub: userId, aud: "authenticated", role: "authenticated", email, exp: now + 3600, iat: now }),
    "sig",
  ].join(".");
  const fakeUser = { id: userId, aud: "authenticated", role: "authenticated", email, created_at: new Date().toISOString(), app_metadata: {}, user_metadata: {} };
  const fakeSession = { access_token: fakeJwt, token_type: "bearer", expires_in: 3600, refresh_token: "r", user: fakeUser };

  const progressWrites = [];

  await page.setRequestInterception(true);
  page.on("request", (req) => {
    const url = req.url();
    const method = req.method();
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
        if (method === "POST") {
          try {
            progressWrites.push(JSON.parse(req.postData() ?? "{}"));
          } catch {
            progressWrites.push({ parseError: true, raw: req.postData() });
          }
          return respond({}, 201);
        }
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

  // ============ TEST A: lesson WITH a simulator (module 1) ============
  await page.goto(`${BASE}/dashboard/learn/${M1}`, { waitUntil: "networkidle2" });
  await page.waitForFunction(
    () =>
      document.body.innerText
        .toLowerCase()
        .includes("interactive simulation:"),
    { timeout: 15000 }
  );
  let body = await page.evaluate(() => document.body.innerText);
  check(
    "lesson shows 'Interactive Simulation:' header",
    includesCI(body, "Interactive Simulation:")
  );
  check(
    'lesson shows the instruction "Click Send Ping..."',
    body.includes('Click "Send Ping" and watch how the packet moves!')
  );
  let flowCount = await page.evaluate(
    () => document.querySelectorAll(".react-flow").length
  );
  check("lesson embeds a React Flow canvas", flowCount === 1, String(flowCount));
  check(
    "lesson does NOT show the old placeholder",
    !body.includes("Interactive visualization")
  );

  // Walk the embedded simulation to its final step (7 steps).
  const lessonSection = (await page.$$('section[aria-label="Network simulation"]'))[0];
  check("lesson simulator section found", !!lessonSection);
  const stepForward = async (sec) => {
    for (let i = 0; i < 3; i++) {
      const before = await sec.evaluate(
        (el) => [...el.querySelectorAll("span")].map((s) => s.textContent).find((t) => /Step \d+ of \d+/.test(t)) || ""
      );
      const btn = await sec.$('button[aria-label="Step forward"]');
      if (!btn) throw new Error("no step-forward button");
      await btn.click();
      await sleep(200);
      const after = await sec.evaluate(
        (el) => [...el.querySelectorAll("span")].map((s) => s.textContent).find((t) => /Step \d+ of \d+/.test(t)) || ""
      );
      if (after !== before) return after;
    }
    throw new Error("step forward did not advance");
  };
  let counter = "";
  for (let i = 0; i < 6; i++) counter = await stepForward(lessonSection);
  check("lesson simulation reached step 7 of 7", counter === "Step 7 of 7", counter);

  // Celebration toast + reveal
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
    'toast "Simulation Complete!" fires at the final step',
    (await toastText()).includes("Simulation Complete!"),
    await toastText()
  );

  await page
    .waitForFunction(
      () =>
        [...document.querySelectorAll("button")].some((b) =>
          (b.textContent || "").includes("Mark as Complete")
        ),
      { timeout: 6000 }
    )
    .catch(() => {});
  const hasMarkButton = await page.evaluate(() =>
    [...document.querySelectorAll("button")].some((b) =>
      (b.textContent || "").includes("Mark as Complete")
    )
  );
  check('"Mark as Complete" reveals after the finished run', hasMarkButton);

  // Click it → user_progress upsert
  if (hasMarkButton) {
    await page.evaluate(() => {
      const btn = [...document.querySelectorAll("button")].find((b) =>
        (b.textContent || "").includes("Mark as Complete")
      );
      btn?.click();
    });
    for (let i = 0; i < 40 && progressWrites.length === 0; i++) await sleep(100);
    check("clicking writes to user_progress", progressWrites.length > 0);
    if (progressWrites.length > 0) {
      const w = progressWrites[progressWrites.length - 1];
      check(
        "progress write marks module 1 completed",
        w.module_id === M1 && w.is_completed === true,
        JSON.stringify(w)
      );
    }
    await page.waitForFunction(
      () => document.body.innerText.includes("Lesson marked as complete."),
      { timeout: 6000 }
    ).catch(() => {});
    body = await page.evaluate(() => document.body.innerText);
    check(
      "UI confirms the lesson is marked complete",
      body.includes("Lesson marked as complete.")
    );
  }
  await page.screenshot({ path: `${SHOTS}lesson-simulator.png` });
  console.log("shot: lesson-simulator.png");

  // ============ TEST B: lesson WITHOUT a simulator (module 5 OSI) ============
  await page.goto(`${BASE}/dashboard/learn/${M5}`, { waitUntil: "networkidle2" });
  await page.waitForFunction(
    () => document.body.innerText.includes("Interactive visualization"),
    { timeout: 15000 }
  );
  body = await page.evaluate(() => document.body.innerText);
  flowCount = await page.evaluate(
    () => document.querySelectorAll(".react-flow").length
  );
  check("unmapped lesson keeps the placeholder", includesCI(body, "Interactive visualization"));
  check("unmapped lesson has NO simulator header", !includesCI(body, "Interactive Simulation:"));
  check("unmapped lesson renders no React Flow canvas", flowCount === 0, String(flowCount));

  // ============ TEST C: labs page reads JSON from Supabase ============
  await page.goto(`${BASE}/dashboard/labs`, { waitUntil: "networkidle2" });
  await page.waitForFunction(
    () => document.querySelectorAll('section[aria-label="Network simulation"]').length === 4,
    { timeout: 15000 }
  );
  body = await page.evaluate(() => document.body.innerText);
  const labSections = await page.$$(
    'section[aria-label="Network simulation"]'
  );
  check("labs page renders 4 simulations", labSections.length === 4, String(labSections.length));
  check("lab 1 title shown", body.includes("Lab 1: First Ping"));
  check("lab 2 title shown", body.includes("Lab 2: Cross the Router"));
  check("lab 3 title shown", body.includes("Lab 3: Find the Broken Cable"));
  check(
    "checklist shows lab 1 criteria line",
    body.includes("Watch the ARP request find PC-B's address.")
  );
  check(
    "checklist shows lab 3 criteria",
    body.includes("Understand why the packet dropped")
  );
  check("header badge counts live simulations", includesCI(body, "4 live simulations"));

  // Lab 3 = broken cable → single drop step, no celebration toast
  const lab3 = labSections[2];
  const dropNarr = await lab3.evaluate(
    (el) => el.querySelector(".nl-narration")?.textContent || ""
  );
  check(
    "lab 3 starts on a drop step (broken cable)",
    /dropped/i.test(dropNarr),
    dropNarr
  );
  await sleep(600);
  check(
    "no completion toast for a dropped packet",
    !(await toastText()).includes("Simulation Complete!"),
    await toastText()
  );

  // Sanity: lab 1's first step is the broadcast ARP (JSON parsed correctly)
  const lab1 = labSections[0];
  const arp = await lab1.evaluate((el) => {
    const flashes = [...el.querySelectorAll(".nl-flash")].map((f) => f.textContent.trim());
    return { ethDst: flashes[1], counter: [...el.querySelectorAll("span")].map((s) => s.textContent).find((t) => /Step \d+ of \d+/.test(t)) };
  });
  check(
    "lab 1 parses topology JSON → ARP broadcast step 1 of 7",
    arp.counter === "Step 1 of 7" && arp.ethDst === "ff:ff:ff:ff:ff:ff",
    JSON.stringify(arp)
  );

  await page.screenshot({ path: `${SHOTS}labs-page.png`, fullPage: true });
  console.log("shot: labs-page.png");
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

console.log(failures === 0 ? "\nE2E Phase 2B: ALL CHECKS PASSED" : `\nE2E Phase 2B: ${failures} FAILURES`);
process.exit(failures === 0 ? 0 : 1);
