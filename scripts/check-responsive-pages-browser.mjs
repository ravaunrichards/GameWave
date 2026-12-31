import assert from "node:assert/strict";
import { chromium } from "playwright";

const baseURL = process.env.GAMEWAVE_TEST_URL ?? "http://127.0.0.1:4173";
const routes = [
  ["Discover & play", "Command center"],
  ["Discover & play", "Game library"],
  ["Community", "Multiplayer"],
  ["Creator studio", "Broadcast studio"],
  ["Creator studio", "Layout editor"],
  ["System", "Preferences"]
];
const viewports = [
  { name: "mobile", width: 390, height: 844 },
  { name: "tablet", width: 768, height: 1024 },
  { name: "desktop", width: 1440, height: 900 }
];

const browser = await chromium.launch({ headless: true });
try {
  for (const viewport of viewports) {
    for (const embedded of [false, true]) {
      const page = await browser.newPage({ viewport: { width: viewport.width, height: viewport.height } });
      const errors = [];
      page.on("pageerror", error => errors.push(error.message));
      await page.goto(baseURL + (embedded ? "/?embedded=1" : "/"), { waitUntil: "domcontentloaded", timeout: 45000 });
      await page.locator(embedded ? ".app-shell.embedded-app" : ".app-shell:not(.embedded-app)").waitFor({ state: "visible", timeout: 15000 });

      for (const [group, route] of routes) {
      const groupButton = page.getByRole("button", { name: group });
      if (await groupButton.getAttribute("aria-expanded") !== "true") await groupButton.click();
      await page.locator(".nav-group-items").getByRole("button", { name: route, exact: true }).click();
      const expectedHeading = ({ "Command center": "Command center", "Game library": "Game library", "Multiplayer": "Multiplayer", "Broadcast studio": "Broadcast studio", "Layout editor": "Layout editor", "Preferences": "Preferences" })[route];
      await page.waitForFunction((expected) => document.querySelector(".main-content > .topbar h1")?.textContent?.trim() === expected, expectedHeading, { timeout: 10000 });

      const audit = await page.evaluate(() => {
        const shell = document.querySelector(".app-shell");
        const sidebar = shell?.querySelector(".sidebar");
        const main = shell?.querySelector(".main-content");
        const root = document.documentElement;
        const body = document.body;
        return {
          viewportWidth: window.innerWidth,
          rootWidth: root.scrollWidth,
          bodyWidth: body.scrollWidth,
          shellWidth: shell?.getBoundingClientRect().width ?? 0,
          sidebarWidth: sidebar?.getBoundingClientRect().width ?? 0,
          mainWidth: main?.getBoundingClientRect().width ?? 0,
          mainOverflowY: main ? getComputedStyle(main).overflowY : "missing",
          shellOverflow: shell ? getComputedStyle(shell).overflow : "missing",
          documentHeight: Math.max(root.scrollHeight, body.scrollHeight),
          viewportHeight: window.innerHeight,
          overflowElements: Array.from(document.querySelectorAll("body *")).map(element => {
            const rect = element.getBoundingClientRect();
            return { tag: element.tagName, className: typeof element.className === "string" ? element.className : "", id: element.id, left: Math.round(rect.left), right: Math.round(rect.right), width: Math.round(rect.width), scrollWidth: element.scrollWidth, clientWidth: element.clientWidth };
          }).filter(item => item.width > 0 && (item.left < -1 || item.right > window.innerWidth + 1 || item.scrollWidth > item.clientWidth + 1)).slice(0, 20)
        };
      });
      if (audit.rootWidth > viewport.width + 2 || audit.bodyWidth > viewport.width + 2) console.log("OVERFLOW_DIAGNOSTIC " + JSON.stringify({ viewport: viewport.name, mode: embedded ? "embedded" : "standalone", route, audit }));
      assert.ok(audit.shellWidth <= viewport.width + 2, viewport.name + " " + route + ": shell must fit viewport width");
      assert.ok(audit.rootWidth <= viewport.width + 2, viewport.name + " " + route + ": document must not overflow horizontally");
      assert.ok(audit.bodyWidth <= viewport.width + 2, viewport.name + " " + route + ": body must not overflow horizontally");
      assert.equal(audit.mainOverflowY, "visible", viewport.name + " " + route + ": page content must not be trapped in a clipped inner pane");
      assert.notEqual(audit.shellOverflow, "hidden", viewport.name + " " + route + ": app shell must not clip the document");
      if (audit.documentHeight > audit.viewportHeight + 2) {
        await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
        const scrollY = await page.evaluate(() => window.scrollY);
        assert.ok(scrollY > 0, viewport.name + " " + route + ": overflowing page content must be reachable by document scrolling");
        await page.evaluate(() => window.scrollTo(0, 0));
      }
      if (viewport.width <= 700) {
        assert.ok(audit.sidebarWidth >= viewport.width - 2, viewport.name + " " + route + ": navigation must use the full phone width");
        assert.ok(audit.mainWidth >= viewport.width - 2, viewport.name + " " + route + ": content must use the full phone width");
      }
      console.log(JSON.stringify({ viewport: viewport.name, mode: embedded ? "embedded" : "standalone", route, ...audit, fullWidth: true, documentScrollEnabled: true }));
      }

      assert.deepEqual(errors, [], viewport.name + (embedded ? " embedded" : " standalone") + " produced browser errors: " + errors.join("; "));
      await page.close();
    }
  }
  console.log("PASS: every standalone and embedded GameWave route fits phone, tablet and desktop widths and retains document scrolling.");
} finally {
  await browser.close();
}
