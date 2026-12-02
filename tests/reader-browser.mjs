import assert from "node:assert/strict";
import { readFile, mkdir } from "node:fs/promises";
import { createServer } from "node:http";
import { once } from "node:events";
import { extname, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import puppeteer from "puppeteer-core";
import { verifyStudy } from "./study-browser.mjs";

const dist = fileURLToPath(new URL("../dist/", import.meta.url));
const output = fileURLToPath(new URL("../artifacts/", import.meta.url));
const prefix = "/Bible-Study/";
const contentTypes = {".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json"};
const server = createServer(async (request, response) => {
  try {
    const path = new URL(request.url, "http://localhost").pathname;
    const file = resolve(dist, path.slice(prefix.length) || "index.html");
    if (!path.startsWith(prefix) || !file.startsWith(resolve(dist) + sep)) {
      response.writeHead(404).end();
      return;
    }
    const data = await readFile(file);
    response.writeHead(200, {"Content-Type": contentTypes[extname(file)] || "application/octet-stream"}).end(data);
  } catch { response.writeHead(404).end(); }
});

let browser;
try {
  browser = await puppeteer.launch({executablePath: process.env.CHROME_BIN || "/usr/bin/google-chrome", pipe: true, headless: true, timeout: 10000});
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const base = "http://127.0.0.1:" + server.address().port + prefix;
  const route = (book, chapter, verse) => base + "#/read/eng-web-c/" + book + "/" + chapter + (verse ? "/" + verse : "");
  const page = await browser.newPage();
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  const requests = [];
  page.on("request", request => requests.push(request.url()));
  const text = selector => page.$eval(selector, element => element.textContent);
  const expectChapter = async (book, chapter, title) => {
    await page.waitForFunction((locator, expected) =>
      document.querySelector("h1")?.textContent === expected &&
      document.querySelector("[data-verse]")?.getAttribute("href").includes(locator),
    {}, "/read/eng-web-c/" + book + "/" + chapter + "/", title);
  };
  await page.setViewport({width: 1440, height: 1000});
  await mkdir(output, {recursive: true});
  await page.goto(base);
  await expectChapter("GEN", 1, "Genesis 1");
  assert.equal(requests.filter(url => url.includes("/bible/")).length, 2);
  await page.screenshot({path: resolve(output, "reader-desktop.png")});
  await page.keyboard.press("Tab");
  assert.equal(await page.evaluate(() => document.activeElement.textContent), "Skip to Scripture");
  await page.keyboard.press("Enter");
  assert.equal(await page.evaluate(() => document.activeElement.id), "scripture-main");
  const nextControl = 'nav[aria-label="Chapter navigation"] a:last-child';
  const hittable = await page.$eval(nextControl, element => {
    const rect = element.getBoundingClientRect();
    return element.contains(document.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2));
  });
  assert.ok(hittable, "The sticky header covers Next chapter after using the skip link");
  await page.click(nextControl);
  try {
    await expectChapter("GEN", 2, "Genesis 2");
  } catch (error) {
    console.error({url: page.url(), heading: await text("h1"), errors});
    throw error;
  }
  await page.click('nav[aria-label="Chapter navigation"] a:first-child');
  await expectChapter("GEN", 1, "Genesis 1");

  await page.click(".passage-control");
  await page.type("#passage-input", "Jn 3:14–15");
  await page.keyboard.press("Enter");
  await expectChapter("JHN", 3, "John 3");
  await page.waitForSelector(".selected-text");
  assert.equal(await text("#verse-14"), "14");
  await page.reload();
  await expectChapter("JHN", 3, "John 3");
  const anchorVisible = await page.$eval("#verse-14", element =>
    element.getBoundingClientRect().top >= document.querySelector(".site-header").getBoundingClientRect().bottom &&
    element.getBoundingClientRect().top < innerHeight);
  assert.ok(anchorVisible);

  await page.click(".settings-button");
  await page.click("fieldset label:nth-of-type(3) input");
  await page.waitForFunction(() => document.documentElement.dataset.theme === "dark");
  const before = await page.$eval(".scripture", element => getComputedStyle(element).fontSize);
  await page.focus(".preferences input[type=range]");
  await page.keyboard.press("ArrowRight");
  await page.waitForFunction(size => getComputedStyle(document.querySelector(".scripture")).fontSize !== size, {}, before);
  await page.keyboard.press("Escape");
  assert.equal(await page.evaluate(() => document.activeElement.getAttribute("aria-label")), "Reading settings");
  await page.goto(route("JHN", 3));
  await expectChapter("JHN", 3, "John 3");
  await page.evaluate(() => {
    const verse = document.getElementById("verse-18");
    window.scrollTo(0, verse.getBoundingClientRect().top + window.scrollY - 113);
  });
  await page.waitForFunction(() => {
    const saved = JSON.parse(localStorage.getItem("catholic-bible-study:position-v1"));
    return saved?.verse === "18" && Math.abs(saved.offset - 113) <= 1;
  });
  await page.reload();
  await expectChapter("JHN", 3, "John 3");
  const restoredOffset = await page.$eval("#verse-18", verse => verse.getBoundingClientRect().top);
  assert.ok(Math.abs(restoredOffset - 113) <= 1, "Reading offset changed on chapter refresh");
  await page.goto(base);
  await expectChapter("JHN", 3, "John 3");
  const reopenedOffset = await page.$eval("#verse-18", verse => verse.getBoundingClientRect().top);
  assert.ok(Math.abs(reopenedOffset - 113) <= 1, "Reading offset changed when reopening the reader");
  assert.equal(await page.evaluate(() => document.documentElement.dataset.theme), "dark");

  await page.goto(route("PSA", 23));
  await expectChapter("PSA", 23, "Psalms 23");
  assert.ok(await page.$(".line-q2"));
  assert.match(await text(".line-d"), /Psalm by David/);
  await page.click(".settings-button");
  await page.click("fieldset label:nth-of-type(2) input");
  await page.waitForFunction(() => document.documentElement.dataset.theme === "parchment");
  await page.keyboard.press("Escape");
  await mkdir(output, {recursive: true});
  await page.screenshot({path: resolve(output, "reader-desktop.png")});

  await page.setViewport({width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2});
  await page.goto(route("TOB", 1));
  await expectChapter("TOB", 1, "Tobit 1");
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await page.click(".mobile-books");
  await page.waitForSelector("dialog[open] .book-list");
  await page.click('dialog [aria-label="Tobit chapter 2"]');
  await expectChapter("TOB", 2, "Tobit 2");
  await page.goto(route("JHN", 3, "14-15"));
  await expectChapter("JHN", 3, "John 3");
  await page.screenshot({path: resolve(output, "reader-mobile.png")});

  await page.addScriptTag({path: fileURLToPath(new URL("../node_modules/axe-core/axe.min.js", import.meta.url))});
  const violations = await page.evaluate(async () => (await window.axe.run()).violations.map(({id, impact}) => ({id, impact})));
  assert.deepEqual(violations, []);
  assert.deepEqual(errors, []);
  if (process.env.READER_ONLY !== "1") {
    await verifyStudy(browser, base, output, fileURLToPath(new URL("../node_modules/axe-core/axe.min.js", import.meta.url)));
  }
  console.log("Passed Chromium navigation, reload, persistence, responsive layout, keyboard and axe checks.");
} finally {
  if (browser) await browser.close();
  if (server.listening) server.close();
}
