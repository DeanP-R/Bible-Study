/** On-demand access to generated reference assets. */
type Point = [book: string, chapter: number, verse: number];
export type Endpoint = [Point, Point][];
type Evidence = [sourceLine: number, reverse: 0 | 1, originalFrom: string, originalTo: string, votes: number];
type IndexEntry = [owner: string, offset: number, low: number, high: number, side: 0 | 1, crossTestament: 0 | 1];
export type Relationship = [id: string, a: Endpoint, b: Endpoint, evidence: Evidence[]];

export function matchingReferences(index: IndexEntry[], start: number, end = start, crossTestamentOnly = false) {
  const found = new Map<string, { owner: string; offset: number; sides: Set<0 | 1>; cross: boolean }>();
  for (const [owner, offset, low, high, side, crossTestament] of index) {
    if (low > end || high < start || (crossTestamentOnly && !crossTestament)) continue;
    const key = owner + "#" + offset;
    const hit = found.get(key);
    if (hit) hit.sides.add(side);
    else found.set(key, {owner, offset, sides: new Set([side]), cross: Boolean(crossTestament)});
  }
  return [...found.values()];
}

export function createReferenceReader(root: URL, signal?: AbortSignal) {
  const read = async <T>(path: string) => {
    const response = await fetch(new URL(path, root), {signal});
    if (!response.ok) throw new Error("Could not load reference asset: " + path);
    return response.json() as Promise<T>;
  };
  const manifests = new Map<string, Promise<{index_chapters: string[]}>>();
  const indexes = new Map<string, Promise<IndexEntry[]>>();
  const shards = new Map<string, Promise<Relationship[]>>();

  function cached<T>(cache: Map<string, Promise<T>>, path: string, limit: number) {
    const existing = cache.get(path);
    cache.delete(path);
    const value = existing ?? read<T>(path).catch(error => {
      if (cache.get(path) === value) cache.delete(path);
      throw error;
    });
    cache.set(path, value);
    if (cache.size > limit) cache.delete(cache.keys().next().value!);
    return value;
  }

  return async (book: string, chapter: number) => {
    const manifest = await cached(manifests, "manifest.json", 1);
    const locator = book + "/" + chapter;
    const index = manifest.index_chapters.includes(locator)
      ? await cached(indexes, "index/" + locator + ".json", 12) : [];
    const supported = new Set<number>();
    for (const [, , low, high] of index) {
      for (let verse = low; verse <= high; verse++) supported.add(verse);
    }
    return {
      supports: (start: number, end = start) => {
        for (let verse = start; verse <= end; verse++) if (supported.has(verse)) return true;
        return false;
      },
      match: (start: number, end = start, crossTestamentOnly = false) =>
        matchingReferences(index, start, end, crossTestamentOnly),
      async resolveId(owner: string, id: string) {
        const rows = await cached(shards, "relationships/" + owner + ".json", 32);
        const relationship = rows.find(row => row[0] === id);
        if (!relationship) throw new Error("Featured relationship is missing.");
        return relationship;
      },
      async resolve(owner: string, offset: number) {
        const rows = await cached(shards, "relationships/" + owner + ".json", 32);
        const relationship = rows[offset];
        if (!relationship) throw new Error("Reference index is inconsistent with its relationship shard.");
        return relationship;
      },
    };
  };
}

export async function loadReferences(root: URL, book: string, chapter: number, signal?: AbortSignal) {
  return createReferenceReader(root, signal)(book, chapter);
}

export type ChapterReferences = Awaited<ReturnType<ReturnType<typeof createReferenceReader>>>;
