import assert from "node:assert/strict";
import { readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";

const matchId = "b469d897c536725d2aaee3b7";

export async function verifyStudy(browser, base, output, axePath, publicSite = false) {
  const context = await browser.createBrowserContext();
  const page = await context.newPage();
  const errors = [];
  const requests = [];
  page.on("pageerror", error => errors.push(error.message));
  page.on("request", request => requests.push(new URL(request.url()).pathname));
  const route = (chapter, verse) => base + "#/read/eng-web-c/" + chapter + (verse ? "/" + verse : "");
  const marker = verse => '.reference-marker[data-refverse="' + verse + '"]';
  const byLabel = label => '#study-panel button[aria-label="Go to ' + label + '"]';
  const screen = name => page.screenshot({path: resolve(output, "study-" + name + ".png")});
  const ready = title => page.waitForFunction(title =>
    document.querySelector("h1")?.textContent === title && document.querySelector("[data-verse]"), {}, title);
  const refReady = verse => page.waitForSelector(marker(verse));
  const panelReady = () => page.waitForSelector("#study-panel .reference-count");
  const filter = value => page.select("#study-panel select", value);
  const close = () => page.keyboard.press("Escape");
  const show = async verse => { await page.click(marker(verse)); await panelReady(); };
  async function find(label) {
    const selector = byLabel(label);
    for (let pageNumber = 0; pageNumber < 50; pageNumber++) {
      if (await page.$(selector)) return selector;
      const more = await page.evaluateHandle(() => [...document.querySelectorAll("#study-panel button")]
        .find(button => button.textContent === "Show more references"));
      const button = more.asElement();
      assert.ok(button, "Missing source relationship to " + label);
      await button.click();
      await page.evaluate(() => new Promise(requestAnimationFrame));
    }
    assert.fail("Relationship result list did not converge");
  }
  const highlighted = async verse => {
    await page.waitForFunction(verse => {
      const anchor = document.getElementById("verse-" + verse);
      if (!anchor?.dataset.highlighted) return false;
      const top = anchor.getBoundingClientRect().top;
      return top >= document.querySelector(".site-header").getBoundingClientRect().bottom && top < innerHeight;
    }, {}, verse);
    assert.match(await page.$eval('#verse-' + verse, anchor => anchor.getAttribute("aria-label")), /highlighted passage/);
  };
  const distance = verse => page.$eval('#verse-' + verse, anchor => anchor.getBoundingClientRect().top);
  const historyClick = isOriginal => page.click('.study-trail button:' + (isOriginal ? 'last-child' : 'first-child'));
  const countSince = start => requests.slice(start).filter(path => path.includes("/bible/") || path.includes("/references/"));

  try {
    await page.setViewport({width: 1440, height: 1000});
    await page.goto(route("NUM/21"));
    await ready("Numbers 21");
    const startup = countSince(0);
    assert.equal(startup.length, 2);
    assert.ok(startup.every(path => path.includes("/bible/")));
    await screen("desktop-reading");
    let mark = requests.length;
    await page.click(".study-controls button");
    await refReady(9);
    const modeRequests = countSince(mark);
    assert.deepEqual(modeRequests.map(path => path.split("/references/eng-web-c/")[1]), ["manifest.json", "index/NUM/21.json"]);
    await screen("desktop-references");
    await page.evaluate(() => {
      const marker = document.querySelector("#verse-9");
      scrollTo(0, marker.getBoundingClientRect().top + scrollY - 145);
    });
    const initialOffset = await distance(9);

    // Enter and Escape exercise focus handling without using a pointer.
    await page.focus(marker(9));
    mark = requests.length;
    await page.keyboard.press("Enter");
    await panelReady();
    assert.equal(await page.evaluate(() => document.activeElement.id), "study-panel");
    const panelRequests = countSince(mark);
    const indexPath = "references/eng-web-c/index/NUM/21.json";
    const referenceIndex = publicSite
      ? await (await fetch(new URL(indexPath, base))).json()
      : JSON.parse(await readFile(new URL("../dist/" + indexPath, import.meta.url), "utf8"));
    const owners = new Set(referenceIndex.filter(([, , start, end]) => start <= 9 && end >= 9).map(([owner]) => owner));
    assert.equal(panelRequests.length, owners.size);
    assert.ok(panelRequests.every(path => owners.has(path.split("/relationships/")[1]?.replace(/\.json$/, ""))));
    await close();
    assert.equal(await page.evaluate(() => document.activeElement.dataset.refverse), "9");
    await page.keyboard.press("Enter");
    await panelReady();
    await filter("cross");
    assert.match(await page.$eval(".reference-count", node => node.textContent), /^18 of 28/);
    await filter("NT");
    const john = await find("John 3:14–15");
    const result = '#study-panel li[data-relationship="' + matchId + '"]';
    assert.ok(await page.$(result + " " + john.replace("#study-panel ", "")));
    await screen("desktop-panel");
    mark = requests.length;
    await page.click(result + ' button[aria-expanded]');
    await page.waitForSelector(result + " blockquote");
    assert.match(await page.$eval(result + " blockquote", value => value.textContent), /Moses lifted up the serpent/);
    assert.deepEqual(countSince(mark).map(path => path.split("/bible/eng-web-c/")[1]), ["JHN/3.json"]);
    await screen("preview");
    await page.click(result + ' button[aria-expanded]');
    mark = requests.length;
    await page.click(result + ' button[aria-expanded]');
    await page.waitForSelector(result + " blockquote");
    assert.deepEqual(countSince(mark), []);

    // Continue using only Tab and Enter after focusing the panel landmark.
    await page.focus("#study-panel");
    let reached = false;
    for (let tab = 0; tab < 70; tab++) {
      await page.keyboard.press("Tab");
      if (await page.evaluate(label => document.activeElement.getAttribute("aria-label") === label, "Go to John 3:14–15")) {
        reached = true; break;
      }
    }
    assert.ok(reached);
    await page.keyboard.press("Enter");
    await ready("John 3");
    await highlighted(14);
    await highlighted(15);
    await page.waitForFunction(() => document.activeElement.id === "verse-14");
    await screen("destination");
    assert.match(await page.$eval(".study-trail", node => node.textContent), /Return to reading · Numbers 21:9/);
    await screen("return-control");

    // Browser history reopens the source panel with its filter and keeps the destination forward entry.
    await page.goBack();
    await ready("Numbers 21");
    await panelReady();
    assert.equal(await page.$eval("#study-panel select", field => field.value), "NT");
    await page.goForward();
    await ready("John 3");
    await highlighted(14);
    await page.reload();
    await ready("John 3");
    await page.waitForSelector(".study-trail");
    await historyClick(true);
    await ready("Numbers 21");
    assert.equal(await page.$(".study-trail"), null);
    await refReady(9);
    const returnedOffset = await distance(9);
    assert.ok(Math.abs(returnedOffset - initialOffset) <= 1, `Study return shifted verse 9 from ${initialOffset} to ${returnedOffset}`);

    await refReady(9);
    await show(9);
    await filter("NT");
    await page.click(await find("John 3:14–15"));
    await ready("John 3");
    await refReady(14);
    await show(14);
    await filter("OT");
    const back = await find("Numbers 21:9");
    assert.ok(await page.$(result + " " + back.replace("#study-panel ", "")));
    await page.click(result + " " + back.replace("#study-panel ", ""));
    await ready("Numbers 21");
    await highlighted(9);
    await historyClick(true);
    await refReady(9);
    await show(9);
    await filter("NT");
    await page.click(await find("John 3:14–15"));
    await ready("John 3");
    await refReady(14);
    await show(14);
    await filter("NT");
    await page.click(await find("John 12:32"));
    await ready("John 12");
    await refReady(32);
    await show(32);
    await filter("OT");
    await page.click(await find("Isaiah 60:3"));
    await ready("Isaiah 60");
    await historyClick(false);
    await ready("John 12");
    await panelReady();
    assert.equal(await page.$eval("#study-panel select", field => field.value), "OT");
    await historyClick(false);
    await ready("John 3");
    await historyClick(true);
    await ready("Numbers 21");
    assert.equal(await page.$(".study-trail"), null);

    await page.goto(route("JHN/3", "14"));
    await ready("John 3");
    await refReady(14);
    await show(14);
    await filter("NT");
    await page.click(await find("John 3:12"));
    await ready("John 3");
    await highlighted(12);
    await historyClick(true);
    await ready("John 3");
    await highlighted(14);
    await show(14);
    await page.click(await find("John 12:32"));
    await ready("John 12");
    await page.click('.chapter-nav a:last-child');
    await ready("John 13");
    assert.equal(await page.$(".study-trail"), null);

    // Real cross-chapter URL highlights the first page and continues into the same interval.
    await page.goto(route("MAT/1", "25-2~2"));
    await ready("Matthew 1");
    await page.waitForSelector('#verse-25[data-highlighted="true"]');
    await page.click(".passage-continue");
    await ready("Matthew 2");
    await page.waitForSelector('#verse-2[data-highlighted="true"]');
    assert.equal(await page.$('#verse-3[data-highlighted="true"]'), null);

    await page.setViewport({width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2});
    await page.goto(route("NUM/21", "9"));
    await ready("Numbers 21");
    await refReady(9);
    await show(9);
    await filter("NT");
    await find("John 3:14–15");
    await page.click(result + ' button[aria-expanded]');
    await page.waitForSelector(result + " blockquote");
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await screen("mobile-panel");
    await page.addScriptTag({path: axePath});
    assert.deepEqual(await page.evaluate(async () => (await window.axe.run()).violations.map(item => item.id)), []);
    await page.click(result + ' button[aria-label="Go to John 3:14–15"]');
    await ready("John 3");
    await highlighted(14);
    await historyClick(true);
    await ready("Numbers 21");

    for (const [theme, ordinal] of [["dark", 3], ["parchment", 2]]) {
      await page.click(".settings-button");
      await page.click("fieldset label:nth-of-type(" + ordinal + ") input");
      await page.waitForFunction(theme => document.documentElement.dataset.theme === theme, {}, theme);
      await close();
      await refReady(9);
      await show(9);
      await screen(theme);
      assert.deepEqual(await page.evaluate(async () => (await window.axe.run()).violations.map(item => item.id)), []);
      await close();
    }

    mark = requests.length;
    await page.goto(route("TOB/1"));
    await ready("Tobit 1");
    await page.waitForFunction(() => !document.body.textContent.includes("Loading reference markers"));
    assert.equal(await page.$(".reference-marker"), null);
    assert.doesNotMatch(await page.$eval("main", node => node.textContent), /Cross-references unavailable/);
    assert.ok(countSince(mark).every(path => !path.includes("/index/TOB/")));
    assert.deepEqual(errors, []);
    const measurements = {startup, modeRequests, panelRequests, previewRequests: 1, repeatPreviewRequests: 0,
      originVerseOffset: initialOffset, restoredVerseOffset: returnedOffset, offsetError: Math.abs(returnedOffset - initialOffset)};
    await writeFile(resolve(output, "study-measurements.json"), JSON.stringify(measurements, null, 2) + "\n");
    console.log("Study browser measurements", JSON.stringify(measurements));
  } finally {
    await context.close();
  }
}
