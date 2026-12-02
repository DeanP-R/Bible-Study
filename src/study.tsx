import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { covers, loadChapter, name, rank } from "./reader";
import type { Book, Passage } from "./reader";
import { createReferenceReader } from "./references";
import type { ChapterReferences, Endpoint } from "./references";

export type Filter = "all" | "OT" | "NT" | "cross";
export type Selection = { label: string; filter: Filter };
type Result = { id: string; target: Endpoint; score: number; cross: boolean; order: number };

const root = new URL(import.meta.env.BASE_URL + "references/eng-web-c/", window.location.href);
export const chapterReferences = createReferenceReader(root);
export const SOURCE_URL = "https://www.openbible.info/labs/cross-references/";

export function bounds(label: string): [number, number] {
  const [start, end = start] = label.split("-");
  return [Math.floor(rank(start) / 100), Math.floor(rank(end) / 100)];
}

export function destination([first, last]: Endpoint[number]): Passage {
  const [book, chapter, start] = first;
  const [, endChapter, end] = last;
  return {book, chapter, start: String(start), end: end !== start || chapter !== endChapter ? String(end) : undefined,
    endChapter: chapter !== endChapter ? endChapter : undefined};
}

export function describe(passage: Passage, books: Book[]) {
  const book = books.find(book => book.book === passage.book);
  return (book ? name(book) : passage.book) + " " + passage.chapter + (passage.start ? ":" + passage.start : "")
    + (passage.end ? "–" + (passage.endChapter ? passage.endChapter + ":" : "") + passage.end : "");
}

async function related(refs: ChapterReferences, label: string) {
  const hits = refs.match(...bounds(label));
  const groups = new Map<string, typeof hits>();
  for (const hit of hits) {
    const group = groups.get(hit.owner) ?? [];
    if (!groups.has(hit.owner)) groups.set(hit.owner, group);
    group.push(hit);
  }
  const results: Result[] = [];
  const owners = [...groups.values()];
  // Limit parallel network requests even when a verse has many remote owner shards.
  for (let i = 0; i < owners.length; i += 6) {
    const batch = await Promise.all(owners.slice(i, i + 6).map(async group => {
      const rows = await Promise.all(group.map(async hit => {
        const [id, a, b, evidence] = await refs.resolve(hit.owner, hit.offset);
        const aSelected = hit.sides.has(0);
        const score = Math.max(...evidence.map(row => row[4]));
        return {id, target: aSelected ? b : a, score, cross: hit.cross};
      }));
      return rows.flat();
    }));
    for (const row of batch.flat()) results.push({...row, order: results.length});
  }
  return results;
}

type Excerpt = { chapter: number; label: string; text: string };

async function excerpt(passage: Passage, limit: number) {
  const lines: Excerpt[] = [];
  const lastChapter = passage.endChapter ?? passage.chapter;
  let more = false;
  for (let chapter = passage.chapter; chapter <= lastChapter; chapter++) {
    const blocks = await loadChapter(passage.book, chapter);
    let line: Excerpt | undefined;
    const start = chapter === passage.chapter ? passage.start! : "1";
    const end = chapter === lastChapter ? (passage.end ?? passage.start!) : "999";
    for (const [style, parts] of blocks) {
      if (/^(s\d*|ms\d*|mr|sr|r|cl|cp|d|sp)$/.test(style)) continue;
      for (const part of parts) {
        if (typeof part === "string") {
          if (line) line.text += part;
        } else if (part[0] === "v") {
          line = undefined;
          if (covers(part[1], start, end)) {
            if (lines.length === limit) { more = true; break; }
            line = {chapter, label: part[1], text: ""};
            lines.push(line);
          }
        }
      }
      if (more) break;
    }
    if (more) break;
    if (lines.length === limit && chapter < lastChapter) { more = true; break; }
  }
  return { lines, more };
}

function Preview({passage}: {passage: Passage}) {
  const [limit, setLimit] = useState(3);
  const [result, setResult] = useState<Awaited<ReturnType<typeof excerpt>>>();
  const [failed, setFailed] = useState(false);
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    let active = true;
    excerpt(passage, limit).then(value => { if (active) {setResult(value); setFailed(false);} },
      () => { if (active) setFailed(true); });
    return () => { active = false; };
  }, [passage.book, passage.chapter, passage.start, passage.end, passage.endChapter, limit, retry]);
  return <div className="passage-preview">
    {failed ? <p role="alert">Scripture preview unavailable. <button onClick={() => {setFailed(false); setRetry(value => value + 1);}}>Retry preview</button></p>
      : !result ? <p role="status">Loading Scripture…</p>
      : <blockquote>{result.lines.map(line => <p key={line.chapter + ":" + line.label}>
          <sup>{passage.endChapter ? line.chapter + ":" : ""}{line.label}</sup> {line.text}</p>)}</blockquote>}
    {result?.more && <button onClick={() => setLimit(limit + 6)}>Show more Scripture</button>}
  </div>;
}

function ReferenceResult({result, books, follow}: {result: Result; books: Book[]; follow: (passage: Passage) => void}) {
  const [preview, setPreview] = useState<number | null>(null);
  return <li className="reference-result" data-relationship={result.id}>
    <div className="result-label">Cross-reference</div>
    {result.target.map((interval, index) => {
      const passage = destination(interval);
      return <div key={index}>
        <h3>{describe(passage, books)}</h3>
        <div className="reference-actions">
          <button aria-expanded={preview === index} onClick={() => setPreview(preview === index ? null : index)}>{preview === index ? "Hide preview" : "Preview"}</button>
          <button onClick={() => follow(passage)} aria-label={"Go to " + describe(passage, books)}>Go to passage</button>
        </div>
        {preview === index && <Preview passage={passage}/>}
      </div>;
    })}
  </li>;
}

export function StudyPanel({selection, update, refs, passage, books, close, follow}: {
  selection: Selection; update: (selection: Selection) => void; refs: ChapterReferences;
  passage: Passage; books: Book[]; close: () => void; follow: (passage: Passage) => void;
}) {
  const panel = useRef<HTMLElement>(null);
  const [values, setValues] = useState<Result[]>();
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [limit, setLimit] = useState(6);
  useLayoutEffect(() => { panel.current?.focus({preventScroll: true}); }, []);
  useEffect(() => {
    let active = true;
    related(refs, selection.label).then(results => { if (active) {setValues(results); setFailed(false);} },
      () => { if (active) setFailed(true); });
    return () => { active = false; };
  }, [refs, selection.label, attempt]);

  const bookOrder = new Map(books.map((book, index) => [book.book, index]));
  const scope = books.find(book => book.book === passage.book)?.testament;
  const chosen = (values ?? []).filter(result => {
    if (selection.filter === "all") return true;
    if (selection.filter === "cross") return result.cross;
    return books.find(book => book.book === result.target[0][0][0])?.testament === selection.filter;
  }).sort((a, b) => {
    const [ap] = a.target[0], [bp] = b.target[0];
    const span = (item: Result) => item.target.reduce((length, [start, end]) =>
      length + (start[1] === end[1] ? end[2] - start[2] : (end[1] - start[1]) * 200 + end[2]), 0);
    return b.score - a.score || Number(b.cross) - Number(a.cross) || span(a) - span(b)
      || (bookOrder.get(ap[0])! - bookOrder.get(bp[0])!) || ap[1] - bp[1] || ap[2] - bp[2] || a.order - b.order;
  });
  const [start, end] = selection.label.split("-");
  const heading = describe({...passage, start, end, endChapter: undefined}, books);
  return <aside ref={panel} id="study-panel" className="study-panel" tabIndex={-1} aria-labelledby="study-heading"
    onKeyDown={event => {if (event.key === "Escape") {event.stopPropagation(); close();}}}>
    <header className="study-heading"><div><div className="result-label">Cross-references</div><h2 id="study-heading">{heading}</h2></div>
      <button onClick={close} aria-label="Close cross-references">Close</button></header>
    <div className="study-body">
      <p className="reference-source">Source <a href={SOURCE_URL}>OpenBible.info</a> · <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a></p>
      {failed ? <p role="alert">References could not be loaded. <button onClick={() => {setFailed(false); setAttempt(attempt + 1);}}>Try again</button></p>
        : !values ? <p role="status">Loading cross-references…</p>
        : <>
          <label className="reference-filter">Filter references
            <select value={selection.filter} onChange={event => {setLimit(6); update({...selection, filter: event.target.value as Filter});}}>
              <option value="all">All references</option>
              {scope === "OT" ? <><option value="NT">New Testament</option><option value="OT">Old Testament</option></>
                : <><option value="OT">Old Testament</option><option value="NT">New Testament</option></>}
              <option value="cross">Cross-testament</option>
            </select>
          </label>
          <p className="reference-count" role="status">{chosen.length} of {values.length} unique relationships</p>
          {!chosen.length && <p>No references in this view.</p>}
          <ul className="reference-list">{chosen.slice(0, limit).map(result => <ReferenceResult key={result.id} result={result} books={books} follow={follow}/>)}</ul>
          {chosen.length > limit && <button onClick={() => setLimit(limit + 6)}>Show more references</button>}
        </>}

    </div>
  </aside>;
}
