/** On-demand access to generated reference assets. The Milestone 2 reader does not call it. */
type Point = [book: string, chapter: number, verse: number];
type Endpoint = [Point, Point][];
type Evidence = [sourceLine: number, reverse: 0 | 1, originalFrom: string, originalTo: string, votes: number];
type IndexEntry = [owner: string, offset: number, low: number, high: number, side: 0 | 1, crossTestament: 0 | 1];
export type Relationship = [id: string, a: Endpoint, b: Endpoint, evidence: Evidence[]];

export function matchingReferences(index: IndexEntry[], start: number, end = start, crossTestamentOnly = false) {
  const found = new Map<string, { owner: string; offset: number; sides: Set<0 | 1> }>();
  for (const [owner, offset, low, high, side, crossTestament] of index) {
    if (low > end || high < start || (crossTestamentOnly && !crossTestament)) continue;
    const key = owner + "#" + offset;
    const hit = found.get(key);
    if (hit) hit.sides.add(side);
    else found.set(key, {owner, offset, sides: new Set([side])});
  }
  return [...found.values()];
}

export async function loadReferences(root: URL, book: string, chapter: number, signal?: AbortSignal) {
  const read = async <T>(path: string) => {
    const response = await fetch(new URL(path, root), {signal});
    if (!response.ok) throw new Error("Could not load reference asset: " + path);
    return response.json() as Promise<T>;
  };
  const manifest = await read<{ index_chapters: string[] }>("manifest.json");
  const locator = book + "/" + chapter;
  const index = manifest.index_chapters.includes(locator) ? await read<IndexEntry[]>("index/" + locator + ".json") : [];
  const shards = new Map<string, Promise<Relationship[]>>();
  return {
    match: (start: number, end = start, crossTestamentOnly = false) =>
      matchingReferences(index, start, end, crossTestamentOnly),
    async resolve(owner: string, offset: number) {
      let shard = shards.get(owner);
      if (!shard) {
        shard = read<Relationship[]>("relationships/" + owner + ".json").catch(error => {
          shards.delete(owner);
          throw error;
        });
        shards.set(owner, shard);
      }
      const relationship = (await shard)[offset];
      if (!relationship) throw new Error("Reference index is inconsistent with its relationship shard.");
      return relationship;
    },
  };
}
