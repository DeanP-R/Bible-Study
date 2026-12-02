import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import { test } from "node:test";
import { setTimeout as sleep } from "node:timers/promises";
import { JSDOM, VirtualConsole } from "jsdom";

const prefix = "/Bible-Study/";
const fromBuild = path => new URL("../dist/" + path, import.meta.url);
const edition = "bible/eng-web-c/";
const manifest = JSON.parse(await readFile(fromBuild(edition + "manifest.json"), "utf8"));
const [bundle] = (await readdir(fromBuild("assets"))).filter(name => name.endsWith(".js"));
const code = await readFile(fromBuild("assets/" + bundle), "utf8");

async function waitFor(condition) {
  for (let count = 0; count < 400; count++) {
    if (condition()) return;
    await sleep(5);
  }
  assert.fail("Timed out waiting for reader state");
}

function open(hash = "", saved) {
  const errors = [];
  const virtualConsole = new VirtualConsole();
  virtualConsole.on("jsdomError", error => errors.push(error));
  const dom = new JSDOM('<div id="root"></div>', {
    url: "https://example.test" + prefix + hash, runScripts: "outside-only", pretendToBeVisual: true, virtualConsole,
  });
  const {window} = dom;
  const requests = [];
  window.fetch = async url => {
    const path = new URL(url).pathname;
    requests.push(path);
    assert.ok(path.startsWith(prefix));
    try {
      const data = await readFile(fromBuild(path.slice(prefix.length)), "utf8");
      return {ok: true, json: async () => JSON.parse(data)};
    } catch { return {ok: false}; }
  };
  window.scrollTo = (_x, y) => { Object.defineProperty(window, "scrollY", {value: y, configurable: true}); };
  window.HTMLElement.prototype.scrollIntoView = function () {};
  window.HTMLElement.prototype.getBoundingClientRect = function () {
    const anchors = Array.from(window.document.querySelectorAll("[data-verse]"));
    const index = anchors.indexOf(this);
    return {top: index * 44 + 200 - window.scrollY, bottom: 70};
  };
  window.HTMLDialogElement.prototype.showModal ??= function () { this.open = true; };
  window.HTMLDialogElement.prototype.close ??= function () { this.open = false; };
  for (const [key, value] of Object.entries(saved ?? {})) window.localStorage.setItem(key, value);
  window.eval(code);
  return {dom, window, document: window.document, requests, errors};
}

function close(view) {
  view.dom.window.close();
  assert.deepEqual(view.errors, []);
}
const route = (book, chapter, verse = "") => "#/read/eng-web-c/" + book + "/" + chapter + (verse ? "/" + verse : "");
const button = (document, label) => [...document.querySelectorAll("button")].find(element => element.getAttribute("aria-label") === label || element.textContent === label);

test("production opens every book and loads only the requested chapters", async () => {
  const view = open();
  try {
    await waitFor(() => view.document.querySelector("[data-verse]"));
    assert.deepEqual(view.requests, [prefix + edition + "manifest.json", prefix + edition + "GEN/1.json"]);
    assert.equal(manifest.books.length, 73);
    assert.equal(manifest.books.reduce((n, b) => n + b.chapter_count, 0), 1328);
    for (const book of manifest.books.slice(1)) {
      view.window.location.hash = route(book.book, 1);
      await waitFor(() => view.document.querySelector("[data-verse]")?.getAttribute("href")?.startsWith(route(book.book, 1) + "/"));
    }
    assert.equal(view.requests.length, 74);
  } finally { close(view); }
});

test("direct passage, fresh reload, selected verses, adjacent chapters and poetry", async () => {
  const hash = route("JHN", 3, "14-15");
  for (let attempt = 0; attempt < 2; attempt++) {
    const view = open(hash);
    try {
      await waitFor(() => view.document.querySelector(".selected-text"));
      assert.equal(view.document.querySelector("h1").textContent, "John 3");
      assert.ok(view.document.getElementById("verse-14"));
      assert.ok(view.window.scrollY > 0);
      assert.match(view.document.querySelector("nav[aria-label='Chapter navigation'] a:last-child").href, /JHN\/4$/);
      assert.match(view.document.querySelector("nav[aria-label='Chapter navigation'] a:first-child").href, /JHN\/2$/);
      const skip = view.document.querySelector(".skip");
      skip.click();
      assert.equal(view.document.activeElement.id, "scripture-main");
      view.document.querySelector("nav[aria-label='Chapter navigation'] a:last-child").click();
      await waitFor(() => view.document.querySelector("[data-verse]")?.getAttribute("href").startsWith(route("JHN", 4) + "/"));
      view.window.location.hash = route("PSA", 23);
      await waitFor(() => view.document.querySelector(".line-q2"));
      assert.match(view.document.querySelector(".line-d").textContent, /Psalm by David/);
    } finally { close(view); }
  }
});

test("preferences and reading position persist across reader sessions", async () => {
  const view = open(route("NUM", 21, "9"));
  let saved;
  try {
    await waitFor(() => view.document.querySelector(".selected-text"));
    button(view.document, "Reading settings").click();
    await waitFor(() => view.document.querySelector("dialog"));
    const dialog = view.document.querySelector("dialog");
    dialog.querySelectorAll("input[type=radio]")[2].click();
    await waitFor(() => view.document.documentElement.dataset.theme === "dark");
    const numbers = dialog.querySelector('input[type=checkbox]');
    numbers.click();
    await waitFor(() => view.document.querySelector(".scripture").dataset.numbers === "false");
    saved = {...view.window.localStorage};
    assert.match(saved["catholic-bible-study:position-v1"], /NUM\/21/);
  } finally { close(view); }
  const reopened = open("", saved);
  try {
    await waitFor(() => reopened.document.querySelector("[data-verse]"));
    assert.equal(reopened.document.querySelector("h1").textContent, "Numbers 21");
    assert.equal(reopened.document.documentElement.dataset.theme, "dark");
    assert.equal(reopened.document.querySelector(".scripture").dataset.numbers, "false");
    assert.ok(reopened.window.scrollY > 0);
    assert.match(reopened.window.location.hash, /NUM\/21$/);
  } finally { close(reopened); }
});

test("all themes meet 4.5:1 contrast for reading text and active controls", async () => {
  const [cssFile] = (await readdir(fromBuild("assets"))).filter(name => name.endsWith(".css"));
  const css = await readFile(fromBuild("assets/" + cssFile), "utf8");
  const tokens = section => Object.fromEntries([...section.matchAll(/--([\w-]+):\s*(#[0-9a-f]{6})\b/gi)]
    .map(([, key, value]) => [key, value]));
  const light = tokens(css.match(/:root\s*\{([^}]+)\}/)[1]);
  const luminance = color => {
    const channels = color.slice(1).match(/../g).map(hex => parseInt(hex, 16) / 255)
      .map(value => value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4);
    return channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722;
  };
  for (const theme of ["light", "dark", "parchment"]) {
    const section = css.match(new RegExp(':root\\[data-theme=["\']?' + theme + '["\']?\\]\\s*\\{([^}]+)\\}'));
    const palette = {...light, ...tokens(section?.[1] ?? "")};
    if (theme !== "light") assert.ok(section, "Missing " + theme + " palette");
    for (const [foreground, background] of [["ink", "paper"], ["muted", "paper"], ["accent", "paper"], ["accent", "library"], ["accent-text", "accent"], ["ink", "selection"]]) {
      const pair = [luminance(palette[foreground]), luminance(palette[background])].sort((a, b) => a - b);
      assert.ok((pair[1] + 0.05) / (pair[0] + 0.05) >= 4.5, theme + " " + foreground + "/" + background);
    }
  }
});
