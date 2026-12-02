import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { loadReferences } from "../src/references.ts";

const prefix = "/Bible-Study/references/eng-web-c/";
const root = new URL(prefix, "https://example.test");
const assets = new URL("../dist/references/eng-web-c/", import.meta.url);

test("chapter and owner shards are lazy, range lookup works from both sides", async () => {
  const original = globalThis.fetch;
  const requests = [];
  globalThis.fetch = async url => {
    assert.equal(url.origin, root.origin);
    assert.ok(url.pathname.startsWith(prefix));
    const path = url.pathname.slice(prefix.length);
    requests.push(path);
    return new Response(await readFile(new URL(path, assets)));
  };
  try {
    const from = await loadReferences(root, "NUM", 21);
    const to = await loadReferences(root, "JHN", 3);
    assert.deepEqual(requests, ["manifest.json", "index/NUM/21.json", "manifest.json", "index/JHN/3.json"]);
    const reciprocal = to.match(14, 15, true);
    const shared = from.match(9, 9, true).filter(hit => hit.owner === "NUM/21" && hit.sides.has(0) &&
      reciprocal.some(other => other.owner === hit.owner && other.offset === hit.offset && other.sides.has(1)));
    const records = await Promise.all(shared.map(async hit => ({hit, record: await from.resolve(hit.owner, hit.offset)})));
    const source = "Num.21.9";
    const target = "John.3.14-John.3.15";
    const found = records.find(({record}) => record[3].some(evidence =>
      evidence[2] === source && evidence[3] === target && evidence[4] === 24));
    assert.ok(found);
    const {hit, record} = found;
    assert.equal(record, await from.resolve(hit.owner, hit.offset));
    assert.deepEqual(await to.resolve(hit.owner, hit.offset), record);
    assert.equal(requests.filter(path => path.startsWith("relationships/")).length, 2);
    const empty = await loadReferences(root, "TOB", 1);
    assert.deepEqual(empty.match(1, 3), []);
    assert.equal(requests.at(-1), "manifest.json");
  } finally { globalThis.fetch = original; }
});
