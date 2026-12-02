export interface Book {
  book: string;
  names: { h?: string; toc1?: string; toc2?: string; toc3?: string };
  chapter_count: number;
  testament: "OT" | "NT";
}

export interface Manifest {
  schema_version: number;
  source: { name: string; terms_url: string; attribution: string; ecclesiastical_approval: string };
  books: Book[];
}

export interface Passage {
  book: string;
  chapter: number;
  start?: string;
  end?: string;
  endChapter?: number;
}

export type Segment = string | [marker: string, value: string];
export type Chapter = [style: string, segments: Segment[]][];
export type Saved = { route: string; verse?: string; offset: number };

const edition = "eng-web-c";
const routePrefix = "#/read/" + edition + "/";
const dataRoot = new URL(import.meta.env.BASE_URL + "bible/" + edition + "/", window.location.href);

export function passageUrl(passage: Passage) {
  const verse = passage.start && (passage.end ? passage.start + "-" + (passage.endChapter ? passage.endChapter + "~" : "") + passage.end : passage.start);
  return routePrefix + passage.book + "/" + passage.chapter + (verse ? "/" + verse : "");
}

export function parseRoute(hash: string, books: Book[]): Passage | undefined {
  if (!hash.startsWith(routePrefix)) return;
  const match = /^([A-Z0-9]{3})\/([1-9]\d*)(?:\/([1-9]\d*[a-z]?)(?:-(?:([1-9]\d*)~)?([1-9]\d*[a-z]?))?)?$/.exec(hash.slice(routePrefix.length));
  if (!match) return;
  const [, book, chapter, start, lastChapter, end] = match;
  const endChapter = lastChapter ? Number(lastChapter) : undefined;
  if (!books.some(item => item.book === book && Math.max(Number(chapter), endChapter ?? 0) <= item.chapter_count)) return;
  if (endChapter ? endChapter <= Number(chapter) : end && rank(start) > rank(end)) return;
  return { book, chapter: Number(chapter), start, end, endChapter };
}

export function rank(verse: string) {
  const [number] = verse.match(/\d+/) ?? ["0"];
  const suffix = /[a-z]$/.test(verse) ? verse.charCodeAt(verse.length - 1) - 96 : 0;
  return Number(number) * 100 + suffix;
}

export function covers(label: string, start?: string, end = start) {
  if (!start || !end) return false;
  const [first, last = first] = label.split("-");
  return rank(first) <= rank(end) + (/^[0-9]+$/.test(end) ? 99 : 0) && rank(last) >= rank(start);
}

export function name(book: Book) {
  return book.names.toc2 || book.names.h || book.book;
}

const simplify = (value: string) => value.toLowerCase().replace(/[^a-z0-9]/g, "");
const aliases: Record<string, string> = { psalm: "PSA", psalms: "PSA", jn: "JHN", romans: "ROM", numbers: "NUM", songofsongs: "SNG", songofsolomon: "SNG", esther: "EST", daniel: "DAN" };

export function parseInput(input: string, books: Book[]): Passage | undefined {
  const match = /^(.*?)\s+(\d+)(?:\s*:\s*([1-9]\d*[a-z]?)(?:\s*[-–—]\s*(?:([1-9]\d*)\s*:\s*)?([1-9]\d*[a-z]?))?)?$/i.exec(input.trim());
  if (!match) return;
  const [, query, chapter, start, lastChapter, end] = match;
  const key = simplify(query);
  const book = books.find(item => aliases[key] === item.book || [item.book, ...Object.values(item.names)].some(label => simplify(label) === key));
  if (!book) return;
  return parseRoute(passageUrl({book: book.book, chapter: Number(chapter), start: start?.toLowerCase(), end: end?.toLowerCase(), endChapter: lastChapter ? Number(lastChapter) : undefined}), books);
}

export function adjacent(books: Book[], passage: Passage, direction: -1 | 1): Passage | undefined {
  const index = books.findIndex(book => book.book === passage.book);
  const chapter = passage.chapter + direction;
  if (chapter >= 1 && chapter <= books[index].chapter_count) return {book: passage.book, chapter};
  const book = books[index + direction];
  return book ? {book: book.book, chapter: direction > 0 ? 1 : book.chapter_count} : undefined;
}

export async function load<T>(path: string, signal?: AbortSignal): Promise<T> {
  const response = await fetch(new URL(path, dataRoot), { signal });
  if (!response.ok) throw new Error("Data could not be loaded.");
  return response.json() as Promise<T>;
}

export function readLocal<T>(key: string, fallback: T): T {
  try { return JSON.parse(localStorage.getItem("catholic-bible-study:" + key) ?? "null") ?? fallback; }
  catch { return fallback; }
}

export function writeLocal(key: string, value: unknown) {
  try { localStorage.setItem("catholic-bible-study:" + key, JSON.stringify(value)); }
  catch { /* Reading still works when local storage is unavailable. */ }
}

const chapters = new Map<string, Promise<Chapter>>();

export function loadChapter(book: string, chapter: number) {
  const key = book + "/" + chapter;
  const pending = chapters.get(key) ?? load<Chapter>(key + ".json").catch(error => {
    if (chapters.get(key) === pending) chapters.delete(key);
    throw error;
  });
  chapters.delete(key);
  chapters.set(key, pending);
  if (chapters.size > 24) chapters.delete(chapters.keys().next().value!);
  return pending;
}
