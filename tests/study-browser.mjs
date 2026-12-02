import assert from "node:assert/strict";
import { writeFile } from "node:fs/promises";
import { resolve } from "node:path";

const MIC = "ebc5b5676affb2d87d38a09a";
const HOS = "7c0fba0bc21ddb94b5cc8723";
const JER = "8917e40ebac4878537e36d1e";
const NUM = "b469d897c536725d2aaee3b7";

export async function verifyStudy(browser, base, output, axePath) {
  const context = await browser.createBrowserContext();
  const page = await context.newPage();
  const requests = [];
  const errors = [];
  page.on("request", request => requests.push(new URL(request.url()).pathname));
  page.on("pageerror", error => errors.push(error.message));
  page.on("response", response => {
    if (response.url().startsWith(base) && response.status() >= 400 &&
        ["script", "stylesheet", "fetch", "xhr", "document"].includes(response.request().resourceType())) {
      errors.push(response.status() + " " + response.url());
    }
  });
  const route = (chapter, verse) => base + "#/read/eng-web-c/" + chapter + (verse ? "/" + verse : "");
  const card = id => `[data-relationship="${id}"]`;
  const marker = verse => `.reference-marker[data-refverse="${verse}"]`;
  const shot = name => page.screenshot({path: resolve(output, `context-${name}.png`)});
  const text = selector => page.$eval(selector, element => element.textContent);
  const ready = title => page.waitForFunction(title =>
    document.querySelector("h1")?.textContent === title && document.querySelector("[data-verse]"), {}, title);
  const open = url => page.goto(url);
  const label = title => `#study-panel [aria-label="Go to ${title}"]`;
  const position = verse => page.$eval("#verse-" + verse, anchor => anchor.getBoundingClientRect().top);
  const moveTo = (verse, offset) => page.evaluate((verse, offset) => {
    const anchor = document.querySelector("#verse-" + verse);
    window.scrollTo(0, anchor.getBoundingClientRect().top + scrollY - offset);
  }, verse, offset);
  const highlight = verse => page.waitForFunction(verse => {
    const anchor = document.getElementById("verse-" + verse);
    return anchor?.dataset.highlighted && anchor.getBoundingClientRect().top >=
      document.querySelector(".site-header").getBoundingClientRect().bottom;
  }, {}, verse);
  const press = async (scope, title) => {
    const handle = await page.evaluateHandle((scope, title) => [...document.querySelectorAll(scope + " button")]
      .find(button => button.textContent === title), scope, title);
    const button = handle.asElement();
    assert.ok(button, "Missing button " + title);
    await button.click();
    await handle.dispose();
  };
  const first = id => page.waitForFunction(id =>
    document.querySelector(".reference-list > li")?.dataset.relationship === id, {}, id);

  try {
    await page.setViewport({width: 1440, height: 760});
    await open(route("MAT/2"));
    await ready("Matthew 2");
    const startup = requests.filter(path => path.includes("/bible/") || path.includes("/references/"));
    assert.equal(startup.length, 2);
    assert.ok(startup.every(path => path.includes("/bible/")));
    const beforeStudy = requests.length;
    await page.click(".study-toggle");
    for (const id of [MIC, HOS, JER]) await page.waitForSelector(card(id) + " blockquote");
    const discovery = requests.slice(beforeStudy).filter(path => path.includes("/references/"));
    assert.equal(discovery.filter(path => path.includes("/relationships/")).length, 3);
    assert.equal(discovery.filter(path => path.includes("/index/")).length, 1);
    assert.match(await text(card(HOS) + " blockquote"), /When Israel was a child.*called my son out of Egypt/s);
    assert.doesNotMatch(await text(card(HOS) + " blockquote"), /death of Herod/);
    assert.match(await text(card(HOS) + " .connection-current"), /Matthew 2:15/);
    assert.match(await text(card(HOS) + " h4"), /Hosea 11:1/);
    await first(MIC);
    await shot("desktop");

    await moveTo(15, 105);
    await first(JER);
    await page.focus(marker(15));
    await page.keyboard.press("Enter");
    await page.waitForFunction(() => document.activeElement.id === "study-panel");
    await first(HOS);
    await page.waitForFunction(() => document.querySelector("#study-heading")?.textContent === "Matthew 2:15");
    await moveTo(6, 155);
    await page.waitForFunction(() => window.scrollY < 650);
    await new Promise(resolve => setTimeout(resolve, 240)); // Exceeds the reader's 180 ms scroll debounce.
    assert.match(await text("#study-heading"), /Matthew 2:15/);
    assert.ok(await page.$(card(HOS) + " blockquote"));
    assert.equal(await page.$(card(MIC)), null);
    await press(".study-tabs", "Old Testament");
    await page.waitForSelector(card(HOS) + " blockquote");
    await press(".study-tabs", "New Testament");
    await page.waitForFunction(() => document.querySelector(".reference-list li") && !document.querySelector('[data-relationship="7c0fba0bc21ddb94b5cc8723"]'));
    await press(".study-tabs", "All references");
    await page.waitForFunction(() => document.querySelector(".reference-count")?.textContent.match(/^\d+ connections/)
      && document.querySelector('[data-relationship="7c0fba0bc21ddb94b5cc8723"]'));
    await press(".study-tabs", "Connections");
    await first(HOS);
    await press("#study-panel", "Follow reading");
    await first(MIC);
    await press("#study-panel", "Pin context");
    const pinned = await text("#study-heading");
    await moveTo(18, 112);
    assert.equal(await text("#study-heading"), pinned);
    await press("#study-panel", "Follow reading");
    await page.click(".desktop-books-toggle");
    assert.equal(await page.$("#book-sidebar"), null);
    assert.ok(await page.$("#study-panel"));
    await page.click(".study-toggle");
    assert.equal(await page.$("#study-panel"), null);
    await page.click(".desktop-books-toggle");
    assert.ok(await page.$("#book-sidebar"));
    await page.click(".study-toggle");
    await page.waitForSelector(card(HOS) + " blockquote");

    await moveTo(15, 122);
    const origin = await position(15);
    await page.click(label("Hosea 11:1"));
    await ready("Hosea 11");
    await highlight(1);
    await page.waitForSelector(card(HOS) + " blockquote");
    assert.match(await text(card(HOS) + " blockquote"), /death of Herod/);
    assert.match(await text(card(HOS) + " h4"), /Matthew 2:15/);
    await shot("reverse");
    await page.goBack();
    await ready("Matthew 2");
    await page.goForward();
    await ready("Hosea 11");
    await page.reload();
    await ready("Hosea 11");
    await page.click(".study-trail button:last-child");
    await ready("Matthew 2");
    await page.waitForSelector(marker(15));
    const restored = await position(15);
    assert.ok(Math.abs(restored - origin) <= 1, `Expected original offset ${origin}, got ${restored}`);

    await open(route("NUM/21", "9"));
    await ready("Numbers 21");
    await page.waitForSelector(card(NUM) + " blockquote");
    assert.match(await text(card(NUM) + " blockquote"), /Moses lifted up the serpent/);
    await page.click(label("John 3:14–15"));
    await ready("John 3");
    await highlight(14);
    await page.waitForSelector(card(NUM) + " blockquote");
    assert.match(await text(card(NUM) + " blockquote"), /serpent of bronze/);
    await page.click(label("Numbers 21:9"));
    await ready("Numbers 21");
    await highlight(9);
    await page.click(".study-trail button:first-child");
    await ready("John 3");
    await page.click(".study-trail button:last-child");
    await ready("Numbers 21");
    assert.equal(await page.$(".study-trail"), null);

    await open(route("MAT/1", "25-2~2"));
    await ready("Matthew 1");
    await page.waitForSelector('#verse-25[data-highlighted="true"]');
    await page.click(".passage-continue");
    await ready("Matthew 2");
    await page.waitForSelector('#verse-2[data-highlighted="true"]');

    await page.setViewport({width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2});
    await open(route("MAT/2", "15"));
    await ready("Matthew 2");
    await page.waitForSelector(card(HOS) + " blockquote");
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await shot("mobile");
    await page.addScriptTag({path: axePath});
    assert.deepEqual(await page.evaluate(async () => (await window.axe.run()).violations.map(item => item.id)), []);
    await page.tap(".study-toggle");
    assert.equal(await page.$("#study-panel"), null);
    await page.tap(".study-toggle");
    await page.waitForSelector(card(HOS) + " blockquote");

    await open(route("TOB/1"));
    await ready("Tobit 1");
    await page.waitForFunction(() => document.querySelector(".study-body")?.textContent.includes("No related passages"));
    assert.equal(await page.$(".reference-marker"), null);
    assert.deepEqual(errors, []);
    const measurements = {startup, discovery, origin, restored, drift: Math.abs(restored - origin)};
    await writeFile(resolve(output, "context-measurements.json"), JSON.stringify(measurements, null, 2) + "\n");
    console.log("Contextual study", JSON.stringify(measurements));
  } finally {
    await context.close();
  }
}
