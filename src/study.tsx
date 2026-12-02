import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { covers, loadChapter, name, rank } from "./reader";
import type { Book, Passage } from "./reader";
import { createReferenceReader } from "./references";
import type { ChapterReferences, Endpoint, Relationship } from "./references";

import { connectionNotes } from "./connection-notes";
import type { ConnectionNote } from "./connection-notes";

export type Filter = "connections" | "all" | "OT" | "NT";
export type Selection = { label: string; filter: Filter };
type Result = { id: string; current: Endpoint; target: Endpoint; score: number; cross: boolean; note?: ConnectionNote };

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

function overlaps(endpoint: Endpoint, passage: Passage, low: number, high: number) {
  return endpoint.some(([a, b]) => a[0] === passage.book && a[1] <= passage.chapter && b[1] >= passage.chapter
    && (a[1] !== passage.chapter || a[2] <= high) && (b[1] !== passage.chapter || b[2] >= low));
}

function result([id, a, b, evidence]: Relationship, side: boolean, cross: boolean): Result {
  return {id, current: side ? a : b, target: side ? b : a, cross,
    score: Math.max(...evidence.map(row => row[4])), note: connectionNotes.find(note => note.id === id)};
}

async function related(refs: ChapterReferences, label: string, passage: Passage, filter: Filter, pinned: boolean, active: () => boolean) {
  const [low, high] = bounds(label);
  if (filter === "connections") {
    const featured = connectionNotes.filter(note => note.contexts.includes(passage.book + "/" + passage.chapter));
    const rows = await Promise.all(featured.map(note => refs.resolveId(note.owner, note.id)));
    const found = rows.filter(([, a, b]) => overlaps(a, passage, pinned ? low : 1, pinned ? high : Infinity)
      || overlaps(b, passage, pinned ? low : 1, pinned ? high : Infinity))
      .map(row => result(row, overlaps(row[1], passage, 1, Infinity), true));
    if (found.length || !active()) return found;
  }
  const hits = refs.match(low, high);
  if (filter !== "all") hits.sort((a, b) => Number(b.cross) - Number(a.cross));
  const groups = new Map<string, typeof hits>();
  for (const hit of hits) {
    const group = groups.get(hit.owner) ?? [];
    if (!groups.has(hit.owner)) groups.set(hit.owner, group);
    group.push(hit);
  }
  const results: Result[] = [];
  const owners = filter === "connections" ? [...groups.values()].slice(0, 8) : [...groups.values()];
  // Limit parallel network requests even when a verse has many remote owner shards.
  for (let i = 0; i < owners.length && active(); i += 6) {
    const batch = await Promise.all(owners.slice(i, i + 6).map(group =>
      Promise.all(group.map(async hit => result(await refs.resolve(hit.owner, hit.offset), hit.sides.has(0), hit.cross)))));
    results.push(...batch.flat());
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
  const [limit, setLimit] = useState(2);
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

function ReferenceResult({row, books, follow}: {row: Result; books: Book[]; follow: (passage: Passage, source: string) => void}) {
  const current = row.current.map(interval => describe(destination(interval), books)).join("; ");
  return <li className="reference-result" data-relationship={row.id}>
    <div className="result-label">{row.note?.category ?? "Cross-reference"}</div>
    {row.note && <h3>{row.note.title}</h3>}
    <p className="connection-current"><span>Reading</span> {current}</p>
    {row.target.map((interval, index) => {
      const passage = destination(interval);
      const heading = describe(passage, books);
      return <div key={index}>
        <h4><span>Related passage</span> {heading}</h4>
        <Preview passage={passage}/>
        <div className="reference-actions">
          <button onClick={() => follow(passage, current)} aria-label={"Go to " + heading}>Go to passage</button>
        </div>
      </div>;
    })}
    {row.note && <details open className="connection-evidence">
      <summary>Explanation and evidence</summary>
      <p>{row.note.explanation}</p>
      <p className="result-label">Scripture evidence · {row.note.evidence.map(([label, file], index) =>
        <span key={file}>{index > 0 && " · "}<a href={"https://ebible.org/eng-web-c/" + file + ".htm"}>{label}</a></span>)}</p>
      <p className="result-label">Source checked · AI-assisted textual note</p>
    </details>}
  </li>;
}

const tabs: [Filter, string][] = [["connections", "Connections"], ["OT", "Old Testament"],
  ["NT", "New Testament"], ["all", "All references"]];

export function StudyPanel({selection, visible, update, refs, passage, books, close, follow, focusRequested, retryReferences}: {
  selection: Selection | null; visible: string; update: (selection: Selection | null) => void; refs?: ChapterReferences;
  passage: Passage; books: Book[]; close: () => void; follow: (passage: Passage, source: string) => void; focusRequested: number;
  retryReferences?: () => void;
}) {
  const panel = useRef<HTMLElement>(null);
  const [filter, setFilter] = useState<Filter>("connections");
  const view = selection?.filter === "OT" || selection?.filter === "NT" || selection?.filter === "all" ? selection.filter : selection ? "connections" : filter;
  const label = selection?.label ?? visible;
  const [state, setState] = useState<{key: string; values?: Result[]}>();
  const [attempt, setAttempt] = useState(0);
  const [limit, setLimit] = useState(4);
  const request = label + "|" + view + "|" + Boolean(selection);
  useLayoutEffect(() => {
    if (focusRequested && panel.current) {
      panel.current.scrollTop = 0;
      panel.current.focus({preventScroll: true});
    }
  }, [focusRequested]);
  useEffect(() => {
    if (!refs) return;
    let active = true;
    setLimit(4);
    related(refs, label, passage, view, Boolean(selection), () => active).then(
      values => {if (active) setState({key: request, values});},
      () => {if (active) setState({key: request});},
    );
    return () => {active = false;};
  }, [refs, request, attempt]);

  const values = state?.values ?? [];
  const pending = state?.key !== request;
  const failed = !pending && !state?.values;
  const order = new Map(books.map((book, index) => [book.book, index]));
  const testaments = new Map(books.map(book => [book.book, book.testament]));
  const [low, high] = bounds(label);
  const chosen = values.filter(row => view === "connections" || view === "all"
      || testaments.get(row.target[0][0][0]) === view)
    .sort((a, b) => {
      const [ap] = a.target[0], [bp] = b.target[0];
      return Number(Boolean(b.note)) - Number(Boolean(a.note))
        || Number(overlaps(b.current, passage, low, high)) - Number(overlaps(a.current, passage, low, high))
        || Number(b.cross) - Number(a.cross) || b.score - a.score
        || (order.get(ap[0])! - order.get(bp[0])!) || ap[1] - bp[1] || ap[2] - bp[2];
    });
  const [start, end] = label.split("-");
  const heading = describe({...passage, start, end, endChapter: undefined}, books);
  return <aside ref={panel} id="study-panel" className="study-panel" tabIndex={-1} aria-labelledby="study-heading"
    onKeyDown={event => {if (event.key === "Escape") {event.stopPropagation(); close();}}}>
    <header className="study-heading">
      <div><div className="result-label">{selection ? "Pinned context" : "Following your reading"}</div>
        <h2 id="study-heading">{heading}</h2></div>
      <button onClick={close} aria-label="Close study sidebar">Close</button>
    </header>
    <div className="study-body">
      <div className="context-controls">
        <button onClick={() => {setFilter(view); update(selection ? null : {label, filter: view});}}>
          {selection ? "Follow reading" : "Pin context"}
        </button>
        <a className="reference-source" href={SOURCE_URL}>OpenBible.info</a>
      </div>
      <nav className="study-tabs" aria-label="Study views">
        {tabs.map(([id, title]) => <button key={id} aria-pressed={view === id} onClick={() => {
          setFilter(id); if (selection) update({...selection, filter: id});
        }}>{title}</button>)}
      </nav>
      {retryReferences ? <p role="alert">This chapter’s reference index could not be loaded. <button onClick={retryReferences}>Retry</button></p>
        : failed ? <p role="alert">References could not be loaded. <button onClick={() => {setState(undefined); setAttempt(value => value + 1);}}>Retry</button></p>
        : !state || (pending && !values.length) ? <p role="status">Loading connections…</p>
        : <>
          <p className="reference-count">{pending ? "Updating context…" : chosen.length + (chosen.length === 1 ? " connection" : " connections") + " in this view"}</p>
          {!chosen.length && <p>No related passages in this view. Try another view or choose a different verse.</p>}
          <ul className="reference-list">{chosen.slice(0, limit).map(row =>
            <ReferenceResult key={row.id} row={row} books={books} follow={follow}/>)}</ul>
          {chosen.length > limit && <button onClick={() => setLimit(limit + 4)}>Show more references</button>}
        </>}
    </div>
  </aside>;
}
