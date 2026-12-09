// End-to-end test for the Visual Network Simulator (Phase 2A).
// Uses @sparticuz/chromium (binary ships inside the npm tarball) + puppeteer-core.
//
// Run:
//   1. npm run dev            (dev server on :3000)
//   2. npm i --no-save puppeteer-core @sparticuz/chromium
//   3. node e2e-simulator.mjs
//
// Note: the sandbox blocks supabase.co, so the script answers every
// Supabase request with a canned session (request interception).
import { inflate, setupLambdaEnvironment } from "@sparticuz/chromium";
import chromium from "@sparticuz/chromium";
import puppeteer from "puppeteer-core";
import { fileURLToPath } from "node:url";

// This box is not Amazon Linux, so @sparticuz/chromium skips extracting its
// bundled shared libraries (libnss3, libnspr4, ...). Do it by hand.
const binDir = fileURLToPath(
  new URL("./node_modules/@sparticuz/chromium/bin/", import.meta.url)
);
await inflate(`${binDir}al2023.tar.br`);
setupLambdaEnvironment("/tmp/al2023/lib");

const BASE = "http://localhost:3000";
const SHOTS = new URL("./e2e-shots/", import.meta.url).pathname;

let failures = 0;
function check(name, cond, extra = "") {
  console.log(`${cond ? "PASS" : "FAIL"}  ${name}${cond ? "" : `  :: ${extra}`}`);
  if (!cond) failures += 1;
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function readSection(sec) {
  return sec.evaluate((el) => {
    const counter = [...el.querySelectorAll("span")]
      .map((s) => s.textContent || "")
      .find((t) => /Step \d+ of \d+/.test(t)) || "";
    const narration = el.querySelector(".nl-narration")?.textContent || "";
    const flashes = [...el.querySelectorAll(".nl-flash")].map((f) =>
      (f.textContent || "").trim()
    );
    const playLabel =
      [...el.querySelectorAll("button")]
        .map((b) => (b.textContent || "").trim())
        .find((t) => /Send Ping|Resume|Pause/.test(t)) || "";
    return {
      counter,
      narration,
      ethSrc: flashes[0] ?? "",
      ethDst: flashes[1] ?? "",
      ipSrc: flashes[2] ?? "",
      ipDst: flashes[3] ?? "",
      playLabel,
    };
  });
}

async function stepForward(sec) {
  // CDP mouse clicks are intermittently dropped in headless — verify and retry.
  for (let i = 0; i < 3; i++) {
    const before = (await readSection(sec)).counter;
    const btn = await sec.$('button[aria-label="Step forward"]');
    if (!btn) throw new Error("no step-forward button");
    await btn.click();
    await sleep(200);
    const after = (await readSection(sec)).counter;
    if (after !== before) return after;
  }
  throw new Error("step forward did not advance");
}

async function clickByText(sec, re) {
  const handles = await sec.$$("button");
  for (const h of handles) {
    const text = (await h.evaluate((b) => b.textContent)) || "";
    if (re.test(text.trim())) {
      await h.click();
      return true;
    }
  }
  return false;
}

// Element screenshot with our own scroll math: visualViewport.pageTop can be
// stale in headless Chromium, which sent earlier captures to the wrong place.
async function shot(page, handle, path) {
  // Make the viewport as tall as the whole document so nothing needs to
  // scroll — Chrome's captureBeyondViewport mis-captures scrolled clips.
  const original = page.viewport();
  const docH = await page.evaluate(
    () => document.documentElement.scrollHeight
  );
  await page.setViewport({
    ...original,
    height: Math.min(docH + 40, 8000),
  });
  await sleep(350);
  const clip = await handle.evaluate((el) => {
    const r = el.getBoundingClientRect();
    const counter = [...el.querySelectorAll("span")]
      .map((s) => s.textContent || "")
      .find((t) => /Step \d+ of \d+/.test(t));
    return {
      x: r.x + window.scrollX,
      y: r.y + window.scrollY,
      width: r.width,
      height: r.height,
      counter,
      heading: (el.closest("div")?.querySelector("h2")?.textContent || "").slice(0, 30),
      scrollY: window.scrollY,
    };
  });
  console.log("shot debug:", path.split("/").pop(), JSON.stringify(clip));
  await page.screenshot({ path, clip });
  await page.setViewport(original);
  await sleep(250);
}

async function resetToStart(sec, expected) {
  for (let i = 0; i < 3; i++) {
    const btn = await sec.$('button[aria-label="Reset to the beginning"]');
    if (!btn) break;
    await btn.click();
    await sleep(220);
    if ((await readSection(sec)).counter === expected) return true;
  }
  return false;
}

const browser = await puppeteer.launch({
  args: [...chromium.args, "--no-sandbox", "--disable-setuid-sandbox"],
  executablePath: await chromium.executablePath(),
  headless: true,
  defaultViewport: { width: 1440, height: 900 },
});

try {
  const page = await browser.newPage();
  page.on("pageerror", (err) => console.log("PAGE ERROR:", err.message));

  // The sandbox blocks outbound traffic to supabase.co, so answer every
  // Supabase request with canned responses (fake but well-formed session).
  const email = `e2e-${Date.now()}@example.com`;
  const b64url = (obj) => Buffer.from(JSON.stringify(obj)).toString("base64url");
  const now = Math.floor(Date.now() / 1000);
  const userId = crypto.randomUUID();
  const fakeJwt = [
    b64url({ alg: "HS256", typ: "JWT" }),
    b64url({
      sub: userId,
      aud: "authenticated",
      role: "authenticated",
      email,
      exp: now + 3600,
      iat: now,
      session_id: "e2e-session",
      iss: "https://supabase.co",
      app_metadata: { provider: "email", providers: ["email"] },
      user_metadata: {},
      phone: "",
    }),
    "e2e-signature",
  ].join(".");
  const fakeUser = {
    id: userId,
    aud: "authenticated",
    role: "authenticated",
    email,
    email_confirmed_at: new Date().toISOString(),
    confirmed_at: new Date().toISOString(),
    phone: "",
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    app_metadata: { provider: "email", providers: ["email"] },
    user_metadata: {},
    identities: [],
    is_sso_user: false,
  };
  const fakeSession = {
    access_token: fakeJwt,
    token_type: "bearer",
    expires_in: 3600,
    refresh_token: "e2e-refresh-token",
    user: fakeUser,
  };

  await page.setRequestInterception(true);
  page.on("request", (req) => {
    const url = req.url();
    const respond = (body) =>
      req
        .respond({
          status: 200,
          headers: { "content-type": "application/json" },
          body: JSON.stringify(body),
        })
        .catch(() => {});
    if (url.includes(".supabase.co/")) {
      if (url.includes("/auth/v1/signup")) return respond(fakeSession);
      if (url.includes("/auth/v1/token")) return respond(fakeSession);
      if (url.includes("/auth/v1/user")) return respond(fakeUser);
      if (url.includes("/rest/v1/")) return respond([]);
      return respond({});
    }
    return req.continue().catch(() => {});
  });

  // ---- Sign up (autoconfirned by Supabase config) ----
  await page.goto(`${BASE}/signup`, { waitUntil: "networkidle2" });
  await page.type("#email", email);
  await page.type("#password", "e2e-test-pw-123");
  await Promise.all([
    page.waitForFunction(
      () => location.pathname.startsWith("/dashboard"),
      { timeout: 30000 }
    ),
    page.click('button[type="submit"]'),
  ]);
  console.log(`signed up as ${email} -> ${page.url()}`);

  // ---- Open the simulator ----
  await page.goto(`${BASE}/dashboard/simulator`, {
    waitUntil: "networkidle2",
  });
  await page.waitForSelector('section[aria-label="Network simulation"]');
  const sections = await page.$$(
    'section[aria-label="Network simulation"]'
  );
  check("two simulator labs render", sections.length === 2, String(sections.length));
  const [lab1, lab2] = sections;

  // ---- Lab 1: initial state ----
  let r = await readSection(lab1);
  check("lab1 starts at step 1 of 7", r.counter === "Step 1 of 7", r.counter);
  check("lab1 play button says Send Ping", r.playLabel === "Send Ping", r.playLabel);
  const backDisabled = await lab1.$eval(
    'button[aria-label="Step back"]',
    (b) => b.disabled
  );
  const resetDisabled = await lab1.$eval(
    'button[aria-label="Reset to the beginning"]',
    (b) => b.disabled
  );
  check("step back disabled at start", backDisabled === true);
  check("reset disabled at start", resetDisabled === true);

  // ---- Keyboard: ArrowRight steps forward ----
  await lab1.$eval('button[aria-label="Step forward"]', (b) => b.focus());
  await page.keyboard.press("ArrowRight");
  await sleep(200);
  r = await readSection(lab1);
  check("ArrowRight steps forward", r.counter === "Step 2 of 7", r.counter);

  // ---- Reset returns to start ----
  const resetOk = await resetToStart(lab1, "Step 1 of 7");
  r = await readSection(lab1);
  check("reset returns to step 1", resetOk && r.counter === "Step 1 of 7", r.counter);

  // ---- Walk all 7 steps and record ----
  const lab1Reads = [await readSection(lab1)];
  for (let i = 1; i < 7; i++) {
    await stepForward(lab1);
    lab1Reads.push(await readSection(lab1));
  }
  check(
    "lab1 ARP request is broadcast to ff:ff:ff:ff:ff:ff",
    lab1Reads[0].ethDst === "ff:ff:ff:ff:ff:ff",
    lab1Reads[0].ethDst
  );
  check(
    "lab1 walk reaches step 7 of 7",
    lab1Reads[6].counter === "Step 7 of 7",
    lab1Reads[6].counter
  );
  check(
    "lab1 reply starts at PC-B on its way back",
    /sends the reply on its way back to PC-A/.test(lab1Reads[5].narration),
    lab1Reads[5].narration
  );
  check(
    "lab1 last step hands the frame to PC-A",
    /hands the frame to PC-A/.test(lab1Reads[6].narration),
    lab1Reads[6].narration
  );
  check(
    "lab1 ICMP request goes to PC-B's MAC",
    lab1Reads[3].ethDst === "02:00:00:00:00:0b",
    JSON.stringify(lab1Reads[3])
  );

  // ---- Auto-play + pause ----
  await resetToStart(lab1, "Step 1 of 7");
  const clickedPlay = await clickByText(lab1, /^Send Ping$/);
  await sleep(3100); // one step at 1x = 2600ms
  r = await readSection(lab1);
  check(
    "auto-play advances steps",
    clickedPlay && r.counter === "Step 2 of 7",
    r.counter
  );
  const clickedPause = await clickByText(lab1, /^Pause$/);
  await sleep(150);
  const paused = (await readSection(lab1)).counter;
  await sleep(1400);
  r = await readSection(lab1);
  check(
    "pause stops playback",
    clickedPause && r.counter === paused,
    `${paused} -> ${r.counter}`
  );

  // ---- Speed selector ----
  const speedClicked = await lab1.evaluate(() => {
    const btn = [...document.querySelectorAll("button")].find(
      (b) => b.textContent.trim() === "2×"
    );
    if (btn) btn.click();
    return !!btn;
  });
  await sleep(120);
  const speedState = await lab1.evaluate(() => {
    const btns = [...document.querySelectorAll("button")].filter((b) =>
      /×$/.test(b.textContent.trim())
    );
    return btns.map((b) => `${b.textContent.trim()}:${b.getAttribute("aria-pressed")}`);
  });
  check("speed button clickable", speedClicked === true);
  check(
    "2x speed becomes pressed",
    speedState.includes("2×:true") && speedState.includes("1×:false"),
    JSON.stringify(speedState)
  );

  // ---- Lab 1 screenshot at an ICMP step ----
  await resetToStart(lab1, "Step 1 of 7");
  for (let i = 0; i < 3; i++) await stepForward(lab1);
  await shot(page, lab1, `${SHOTS}lab1-same-subnet.png`);
  console.log("shot: lab1-same-subnet.png");

  // ---- Lab 2: walk all 13 steps ----
  const lab2Reads = [await readSection(lab2)];
  check("lab2 starts at step 1 of 13", lab2Reads[0].counter === "Step 1 of 13", lab2Reads[0].counter);
  for (let i = 1; i < 13; i++) {
    await stepForward(lab2);
    lab2Reads.push(await readSection(lab2));
  }
  check(
    "lab2 reaches step 13 of 13",
    lab2Reads[12].counter === "Step 13 of 13",
    lab2Reads[12].counter
  );

  // IP invariance: every ICMP request hop keeps 192.168.1.10 -> 192.168.2.20
  // (the ARP steps use gateway IPs, so the pair uniquely identifies ICMP).
  const reqHops = lab2Reads.filter(
    (x) => x.ipSrc === "192.168.1.10" && x.ipDst === "192.168.2.20"
  );
  check("lab2 has 5 ICMP request hops", reqHops.length === 5, String(reqHops.length));
  check(
    "lab2 request IPs NEVER change across all hops",
    reqHops.length === 5 &&
      reqHops.every((x) => x.ipSrc === "192.168.1.10" && x.ipDst === "192.168.2.20"),
    JSON.stringify(reqHops.map((x) => [x.ipSrc, x.ipDst]))
  );

  // Reply hops: 192.168.2.20 -> 192.168.1.10
  const repHops = lab2Reads.filter(
    (x) => x.ipSrc === "192.168.2.20" && x.ipDst === "192.168.1.10"
  );
  check("lab2 has 5 ICMP reply hops", repHops.length === 5, String(repHops.length));
  check(
    "lab2 reply IPs NEVER change across all hops",
    repHops.length === 5 &&
      repHops.every((x) => x.ipSrc === "192.168.2.20" && x.ipDst === "192.168.1.10"),
    JSON.stringify(repHops.map((x) => [x.ipSrc, x.ipDst]))
  );

  // MAC rewrite at the router hop (narration: IP addresses stay exactly the same)
  const routerHopIndex = lab2Reads.findIndex((x) =>
    /IP addresses stay exactly the same/.test(x.narration)
  );
  check("lab2 router hop narration found", routerHopIndex > 0, String(routerHopIndex));
  if (routerHopIndex > 0) {
    const prev = lab2Reads[routerHopIndex - 1];
    const hop = lab2Reads[routerHopIndex];
    check(
      "lab2 router REWRITES the MACs",
      hop.ethSrc !== prev.ethSrc || hop.ethDst !== prev.ethDst,
      `${prev.ethSrc}->${hop.ethSrc}, ${prev.ethDst}->${hop.ethDst}`
    );
    check(
      "lab2 router keeps IPs identical",
      hop.ipSrc === prev.ipSrc && hop.ipDst === prev.ipDst,
      `${prev.ipSrc}/${prev.ipDst} -> ${hop.ipSrc}/${hop.ipDst}`
    );
    // Screenshot the money shot: reset lab2 and re-walk to the router hop
    await resetToStart(lab2, "Step 1 of 13");
    for (let i = 0; i < routerHopIndex; i++) await stepForward(lab2);
    await shot(page, lab2, `${SHOTS}lab2-router-hop.png`);
    console.log("shot: lab2-router-hop.png");
  }

  // ---- Desktop layout: inspector to the right of the canvas ----
  const desktopLayout = await lab1.evaluate(() => {
    const sec = document.querySelectorAll(
      'section[aria-label="Network simulation"]'
    )[0];
    const canvas = sec.querySelector(".react-flow")?.closest("div")?.parentElement;
    const inspector = [...sec.querySelectorAll("h3")].find((h) =>
      /Packet inspector/.test(h.textContent)
    )?.parentElement;
    if (!canvas || !inspector) return null;
    const c = canvas.getBoundingClientRect();
    const i = inspector.getBoundingClientRect();
    return { canvas: { x: c.x, y: c.y, w: c.width }, insp: { x: i.x, y: i.y } };
  });
  check(
    "desktop: inspector sits right of canvas",
    desktopLayout && desktopLayout.insp.x > desktopLayout.canvas.x + desktopLayout.canvas.w - 20,
    JSON.stringify(desktopLayout)
  );

  // ---- Mobile layout: inspector stacks below the canvas ----
  await page.setViewport({ width: 390, height: 844, isMobile: true });
  await page.reload({ waitUntil: "networkidle2" });
  await page.waitForSelector('section[aria-label="Network simulation"]');
  const mobileLayout = await page.evaluate(() => {
    const sec = document.querySelectorAll(
      'section[aria-label="Network simulation"]'
    )[0];
    const canvas = sec.querySelector(".react-flow")?.closest("div")?.parentElement;
    const inspector = [...sec.querySelectorAll("h3")].find((h) =>
      /Packet inspector/.test(h.textContent)
    )?.parentElement;
    if (!canvas || !inspector) return null;
    const c = canvas.getBoundingClientRect();
    const i = inspector.getBoundingClientRect();
    return {
      canvasBottom: c.bottom,
      inspTop: i.top,
      canvasX: c.x,
      inspX: i.x,
    };
  });
  check(
    "mobile: inspector stacks below canvas",
    mobileLayout && mobileLayout.inspTop >= mobileLayout.canvasBottom - 5,
    JSON.stringify(mobileLayout)
  );
  const mobSections = await page.$$(
    'section[aria-label="Network simulation"]'
  );
  await shot(page, mobSections[0], `${SHOTS}lab1-mobile.png`);
  console.log("shot: lab1-mobile.png");

  // ---- Dark theme screenshot ----
  await page.setViewport({ width: 1440, height: 900 });
  await page.emulateMediaFeatures([
    { name: "prefers-color-scheme", value: "dark" },
  ]);
  await page.reload({ waitUntil: "networkidle2" });
  await page.waitForSelector('section[aria-label="Network simulation"]');
  await sleep(400);
  const darkSections = await page.$$(
    'section[aria-label="Network simulation"]'
  );
  await shot(page, darkSections[1], `${SHOTS}lab2-dark.png`);
  console.log("shot: lab2-dark.png");
} catch (err) {
  console.error("E2E ERROR:", err);
  failures += 1;
  try {
    const pages = await browser.pages();
    const p = pages[pages.length - 1];
    if (p) {
      console.log("URL:", p.url());
      console.log(
        "TEXT:",
        ((await p.evaluate(() => document.body.innerText)) || "")
          .slice(0, 600)
      );
    }
  } catch {
    /* ignore */
  }
} finally {
  await browser.close();
}

console.log(failures === 0 ? "\nE2E: ALL CHECKS PASSED" : `\nE2E: ${failures} FAILURES`);
process.exit(failures === 0 ? 0 : 1);
