import { Fragment, useEffect, useLayoutEffect, useRef, useState } from "react";
import type { CSSProperties, FormEvent, ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { adjacent, covers, load, loadChapter, name, parseInput, parseRoute, passageUrl, readLocal, writeLocal } from "./reader";
import type { Book, Chapter, Manifest, Passage, Saved } from "./reader";
import { bounds, chapterReferences, describe, SOURCE_URL, StudyPanel } from "./study";
import type { Selection } from "./study";
import type { ChapterReferences } from "./references";
import "./styles.css";

type Preferences = { theme: "light" | "dark" | "parchment"; size: number; spacing: number; width: number; numbers: boolean; headings: boolean };
const defaults: Preferences = {theme: "light", size: 21, spacing: 1.65, width: 670, numbers: true, headings: true};
const restorationKey = "position-v1";

type StudyLocation = { position: Saved; selection: Selection | null; label: string };
type StudyTrail = { origin: StudyLocation; steps: StudyLocation[] };
type StudyEntry = { trail: StudyTrail | null; selection: Selection | null; position?: Saved };
const emptyStudy: StudyEntry = {trail: null, selection: null};

function entry(): StudyEntry {
  return history.state?.studyReader ?? emptyStudy;
}

function replaceStudy(study: StudyEntry) {
  history.replaceState({...history.state, studyReader: study}, "");
}


function preferences(): Preferences {
  const saved = readLocal<Partial<Preferences>>("preferences-v1", {});
  const bounded = (value: unknown, min: number, max: number, fallback: number) =>
    typeof value === "number" && Number.isFinite(value) && value >= min && value <= max ? value : fallback;
  return {
    theme: saved.theme === "dark" || saved.theme === "parchment" ? saved.theme : "light",
    size: bounded(saved.size, 16, 36, defaults.size),
    spacing: bounded(saved.spacing, 1.35, 2.2, defaults.spacing),
    width: bounded(saved.width, 480, 820, defaults.width),
    numbers: saved.numbers !== false,
    headings: saved.headings !== false,
  };
}

function Dialog({title, children, close}: {title: string; children: ReactNode; close: () => void}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const trigger = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const element = dialog.current!;
    element.showModal();
    element.querySelector<HTMLElement>("[data-initial-focus]")?.focus();
    return () => {
      element.close();
      trigger?.focus();
    };
  }, []);
  return <dialog ref={dialog} onCancel={close} aria-labelledby="dialog-title">
    <div className="dialog-heading"><h2 id="dialog-title">{title}</h2><button onClick={close}>Close</button></div>
    {children}
  </dialog>;
}

function Scripture({chapter, passage, settings, showNote, refs, openReferences, active}: {
  chapter: Chapter; passage: Passage; settings: Preferences; showNote: (value: string) => void;
  refs?: ChapterReferences; openReferences: (label: string, trigger: HTMLElement) => void; active?: string;
}) {
  let selected = false;
  return <div className="scripture" data-numbers={settings.numbers}>
    {chapter.map(([style, parts], block) => {
      const heading = /^(s\d*|ms\d*|mr|sr|r|cl|cp)$/.test(style);
      if (heading && !settings.headings) return null;
      const Tag = heading ? "h2" : "p";
      if (style === "b") return <div className="stanza-break" key={block} aria-hidden="true"/>;
      if (!parts.length) return null;
      return <Tag key={block} className={`line line-${style}`}>
        {parts.map((part, index) => {
          if (typeof part === "string") return <span key={index} className={selected && !heading ? "selected-text" : undefined}>{part}</span>;
          const [marker, value] = part;
          if (marker === "v") {
            selected = covers(value, passage.start, passage.endChapter ? "999" : passage.end);
            const [start, end] = value.split("-");
            const hasReferences = refs?.supports(...bounds(value));
            const number = <a id={"verse-" + value} data-verse={value} data-highlighted={selected || undefined}
                className="verse" aria-label={"Verse " + value + (selected ? ", highlighted passage" : "")}
                href={passageUrl({...passage, start, end, endChapter: undefined})}
                onClick={event => {
                  if (hasReferences && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) {
                    event.preventDefault(); openReferences(value, event.currentTarget);
                  }
                }}>{value}</a>;
            return hasReferences
              ? <span key={index} className="verse-tools">{number}<button className="reference-marker" data-refverse={value}
                  aria-expanded={active === value} aria-label={"Cross-references for verse " + value}
                  onClick={event => openReferences(value, event.currentTarget)}/></span>
              : <Fragment key={index}>{number}</Fragment>;
          }
          return <button key={index} className="note" aria-label={marker.startsWith("x") ? "Translator cross-reference note" : "Translator footnote"}
            onClick={() => showNote(value)}>†</button>;
        })}
      </Tag>;
    })}
  </div>;
}

function Reader({manifest}: {manifest: Manifest}) {
  const {books} = manifest;
  const [initialPosition] = useState(() => {
    const storedEntry = entry().position;
    if (storedEntry && parseRoute(storedEntry.route, books)) return storedEntry;
    const saved = readLocal<Saved | null>(restorationKey, null);
    if (!saved || typeof saved.route !== "string" || !parseRoute(saved.route, books) || !Number.isFinite(saved.offset)) return null;
    const reload = (performance.getEntriesByType?.("navigation")[0] as PerformanceNavigationTiming | undefined)?.type === "reload";
    return !location.hash || (reload && location.hash === saved.route) ? saved : null;
  });
  const initial = useRef(initialPosition);
  const [hash, setHash] = useState(location.hash);
  const [study, setStudy] = useState(entry);
  const [mode, setMode] = useState(() => readLocal<boolean>("cross-reference-mode", false) === true);
  const [referenceChapter, setReferenceChapter] = useState<{ key: string; refs?: ChapterReferences; error?: true }>();
  const [referenceAttempt, setReferenceAttempt] = useState(0);
  const [viewport, setViewport] = useState<{key: string; label: string}>();
  const [focusRequested, setFocusRequested] = useState(0);
  const studyButton = useRef<HTMLButtonElement>(null);
  const trigger = useRef<HTMLElement | null>(null);
  const focusDestination = useRef(false);
  const [settings, setSettings] = useState(preferences);
  const [navOpen, setNavOpen] = useState(true);
  const [mobileNav, setMobileNav] = useState(false);
  const [dialog, setDialog] = useState<"passage" | "settings" | "edition" | "note" | "sources" | null>(null);
  const [note, setNote] = useState("");
  const [message, setMessage] = useState("");
  const [query, setQuery] = useState("");
  const [loaded, setLoaded] = useState<{key: string; data: Chapter}>();
  const [errorKey, setErrorKey] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [jump, setJump] = useState(0);
  const body = useRef<HTMLElement>(null);
  const positioned = useRef("");
  const header = useRef<HTMLElement>(null);
  const panelReflow = useRef<Saved | null>(null);
  const resume = initial.current;
  const route = parseRoute(hash || resume?.route || "", books);
  const passage: Passage = route ?? {book: "GEN", chapter: 1};
  const current = books.find(book => book.book === passage.book)!;
  const key = passage.book + "/" + passage.chapter;
  const data = loaded?.key === key ? loaded.data : undefined;
  const refs = mode && referenceChapter?.key === key ? referenceChapter.refs : undefined;
  const selection = mode ? study.selection : null;
  const previous = adjacent(books, passage, -1);
  const next = adjacent(books, passage, 1);
  const [testament, setTestament] = useState(current.testament);
  const [expanded, setExpanded] = useState(current.book);

  useEffect(() => {
    const update = () => {
      const restored = entry();
      initial.current = restored.position ?? null;
      setHash(location.hash);
      setFocusRequested(0);
      setStudy(restored);
      setJump(value => value + 1);
    };
    const old = history.scrollRestoration;
    history.scrollRestoration = "manual";
    if (!location.hash && resume && parseRoute(resume.route, books)) history.replaceState(null, "", resume.route);
    window.addEventListener("hashchange", update);
    window.addEventListener("popstate", update);
    return () => {
      window.removeEventListener("hashchange", update);
      window.removeEventListener("popstate", update);
      history.scrollRestoration = old;
    };
  }, [books]);
  useLayoutEffect(() => {
    if (!header.current || !window.ResizeObserver) return;
    const measure = () => document.documentElement.style.setProperty("--masthead-height", header.current!.offsetHeight + "px");
    const observer = new ResizeObserver(measure);
    measure();
    observer.observe(header.current);
    return () => { observer.disconnect(); document.documentElement.style.removeProperty("--masthead-height"); };
  }, []);
  useEffect(() => {
    document.documentElement.dataset.theme = settings.theme;
    writeLocal("preferences-v1", settings);
  }, [settings]);
  useEffect(() => {
    setTestament(current.testament);
    setExpanded(current.book);
  }, [current]);
  useEffect(() => {
    let active = true;
    loadChapter(passage.book, passage.chapter)
      .then(chapter => { if (active) setLoaded({key, data: chapter}); })
      .catch(() => { if (active) setErrorKey(key); });
    return () => { active = false; };
  }, [key, attempt]);

  useEffect(() => {
    if (!mode) return;
    let active = true;
    chapterReferences(passage.book, passage.chapter).then(
      value => { if (active) setReferenceChapter({key, refs: value}); },
      () => { if (active) setReferenceChapter({key, error: true}); },
    );
    return () => { active = false; };
  }, [mode, key, referenceAttempt]);

  const routeUrl = passageUrl(passage);
  const scrollKey = routeUrl + "|" + jump;
  const waitingForMarkers = mode && referenceChapter?.key !== key;
  useLayoutEffect(() => {
    if (!data || !body.current || waitingForMarkers || positioned.current === scrollKey) return;
    positioned.current = scrollKey;
    const anchors = Array.from(body.current.querySelectorAll<HTMLElement>("[data-verse]"));
    const anchor = resume?.verse ? document.getElementById("verse-" + resume.verse)
      : anchors.find(element => covers(element.dataset.verse!, passage.start));
    const headerBottom = document.querySelector(".site-header")?.getBoundingClientRect().bottom ?? 70;
    const top = anchor ? anchor.getBoundingClientRect().top + window.scrollY - (resume?.offset ?? headerBottom + 24) : 0;
    window.scrollTo(0, top);
    if (focusDestination.current) {
      (anchor ?? body.current).focus({preventScroll: true});
      focusDestination.current = false;
    }
    if (passage.start && !anchor) setMessage("That verse is unavailable in this edition.");
    else setMessage("");
  }, [data, scrollKey, waitingForMarkers]);

  function currentPosition(): Saved {
    const anchors = Array.from(body.current?.querySelectorAll<HTMLElement>("[data-verse]") ?? []);
    const threshold = (document.querySelector(".site-header")?.getBoundingClientRect().bottom ?? 70) + 60;
    let first = anchors[0];
    for (const anchor of anchors) {
      if (anchor.getBoundingClientRect().top > threshold) break;
      first = anchor;
    }
    return {route: routeUrl, verse: first?.dataset.verse, offset: first?.getBoundingClientRect().top ?? 0};
  }

  useEffect(() => {
    if (!data || positioned.current !== scrollKey) return;
    function save() {
      const position = currentPosition();
      const active = entry();
      // Ignore a late scroll callback after a new browser entry was opened.
      if (location.hash && location.hash !== routeUrl) return;
      replaceStudy({...active, position});
      const original = active.trail?.origin.position ?? position;
      const parsed = parseRoute(original.route, books);
      writeLocal(restorationKey, {...original,
        route: parsed ? passageUrl({book: parsed.book, chapter: parsed.chapter}) : original.route});
    }
    let timer = 0;
    const schedule = () => { window.clearTimeout(timer); timer = window.setTimeout(save, 120); };
    window.addEventListener("scroll", schedule, {passive: true});
    window.addEventListener("pagehide", save);
    save();
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("pagehide", save);
    };
  }, [data, scrollKey, waitingForMarkers]);

  useEffect(() => {
    if (!mode || !data || selection || !body.current) return;
    let timer = 0;
    const anchors = Array.from(body.current.querySelectorAll<HTMLElement>("[data-verse]"));
    const update = () => {
      const top = header.current?.getBoundingClientRect().bottom ?? 70;
      const onScreen = anchors.filter(anchor => {
        const rect = anchor.getBoundingClientRect();
        return rect.bottom >= top && rect.top < window.innerHeight;
      });
      const first = onScreen[0]?.dataset.verse ?? passage.start ?? "1";
      const last = onScreen.at(-1)?.dataset.verse ?? first;
      const start = first.split("-")[0];
      const end = last.split("-").at(-1) ?? start;
      const label = start === end ? start : start + "-" + end;
      setViewport(previous => previous?.key === key && previous.label === label ? previous : {key, label});
    };
    const schedule = () => {clearTimeout(timer); timer = window.setTimeout(update, 180);};
    schedule();
    window.addEventListener("scroll", schedule, {passive: true});
    window.addEventListener("resize", schedule);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, [key, mode, data, refs, selection?.label]);

  useLayoutEffect(() => {
    const before = panelReflow.current;
    if (!before) return;
    panelReflow.current = null;
    const anchor = document.getElementById("verse-" + before.verse);
    if (anchor) window.scrollTo(0, window.scrollY + anchor.getBoundingClientRect().top - before.offset);
  }, [mode, navOpen]);

  function select(selection: Selection | null) {
    const next = {...entry(), selection};
    replaceStudy(next);
    setStudy(next);
  }

  function navigate(url: string, state: StudyEntry) {
    history.pushState({studyReader: state}, "", url);
    initial.current = state.position ?? null;
    focusDestination.current = true;
    setHash(url);
    setFocusRequested(0);
    setStudy(state);
    setJump(value => value + 1);
  }

  function openReferences(label: string, control: HTMLElement) {
    trigger.current = control;
    select({label, filter: "connections"});
    setFocusRequested(value => value + 1);
  }

  function closeReferences() {
    panelReflow.current = currentPosition();
    select(null);
    writeLocal("cross-reference-mode", false);
    setMode(false);
    const current = trigger.current?.isConnected && !trigger.current.matches(".reference-marker") ? trigger.current
      : [...(body.current?.querySelectorAll<HTMLElement>("[data-refverse]") ?? [])]
        .find(element => element.dataset.refverse === selection?.label);
    (current?.matches(".reference-marker") ? studyButton.current : current ?? studyButton.current)?.focus({preventScroll: true});
    trigger.current = null;
  }

  useEffect(() => {
    if (!mode) return;
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !document.querySelector("dialog[open]")) closeReferences();
    };
    window.addEventListener("keydown", escape);
    return () => window.removeEventListener("keydown", escape);
  }, [mode, key, selection?.label]);

  function follow(target: Passage, source: string) {
    const position = currentPosition();
    const from = {position, selection, label: source};
    const trail = study.trail;
    replaceStudy({...study, position});
    navigate(passageUrl(target), {selection: null,
      trail: {origin: trail?.origin ?? from, steps: [...(trail?.steps ?? []), from]}});
  }

  function returnTo(original: boolean) {
    const trail = study.trail;
    if (!trail) return;
    const steps = trail.steps.slice(0, -1);
    const wanted = original ? trail.origin : trail.steps[trail.steps.length - 1];
    if (!wanted) return;
    replaceStudy({...study, position: currentPosition()});
    navigate(wanted.position.route, {position: wanted.position,
      selection: original ? null : wanted.selection,
      trail: !original && steps.length ? {origin: trail.origin, steps} : null});
  }

  function toggleMode() {
    if (mode) { closeReferences(); return; }
    panelReflow.current = currentPosition();
    trigger.current = null;
    writeLocal("cross-reference-mode", true);
    setMode(true);
    setFocusRequested(value => value + 1);
  }

  function choose(event: FormEvent) {
    event.preventDefault();
    const destination = parseInput(query, books);
    if (!destination) {
      setMessage("Enter a book and chapter, such as John 3:14–15.");
      return;
    }
    setDialog(null);
    setMessage("");
    const url = passageUrl(destination);
    if (location.hash === url) { initial.current = null; replaceStudy(emptyStudy); setStudy(emptyStudy); setJump(value => value + 1); }
    else location.hash = url;
  }

  const chapterLink = (label: string, target?: Passage) => target
    ? <a className="control" href={passageUrl(target)} onClick={() => setMobileNav(false)}>{label}</a>
    : <span className="control unavailable" aria-disabled="true">{label}</span>;
  const open = (type: "passage" | "settings" | "edition" | "sources") => {
    setMessage("");
    setQuery("");
    setDialog(type);
  };
  const chapterGrid = (book: Book) => <div className="chapter-grid" aria-label={name(book) + " chapters"}>
    {Array.from({length: book.chapter_count}, (_, index) => index + 1).map(chapter =>
      <a key={chapter} href={passageUrl({book: book.book, chapter})}
        aria-label={name(book) + " chapter " + chapter}
        aria-current={current === book && chapter === passage.chapter ? "page" : undefined}
        onClick={() => { setMobileNav(false); setDialog(null); }}>{chapter}</a>)}
  </div>;
  const library = <Fragment>
    <div className="testaments" aria-label="Testament">
      {(["OT", "NT"] as const).map(value => <button key={value} aria-pressed={testament === value}
        onClick={() => setTestament(value)}>{value === "OT" ? "Old Testament" : "New Testament"}</button>)}
    </div>
    <ul className="book-list">
      {books.filter(book => book.testament === testament).map(book => <li key={book.book}>
        <button className="book-button" aria-expanded={expanded === book.book}
          onClick={() => setExpanded(expanded === book.book ? "" : book.book)}>
          {name(book)}<span aria-hidden="true">{expanded === book.book ? "−" : "+"}</span>
        </button>
        {expanded === book.book && chapterGrid(book)}
      </li>)}
    </ul>
  </Fragment>;
  const style = {"--text-size": settings.size + "px", "--text-leading": settings.spacing, "--reading-width": settings.width + "px"} as CSSProperties;

  return <div className="app" style={style}>
    <a href="#scripture-main" className="skip" onClick={event => {event.preventDefault(); body.current?.focus({preventScroll: true}); body.current?.scrollIntoView({block: "start"});}}>Skip to Scripture</a>
    <header ref={header} className="site-header">
      <div className="brand"><svg aria-hidden="true" width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4"><path d="M12 6c-2.6-2.4-6-3-10-2v14c4-1 7.4-.4 10 2 2.6-2.4 6-3 10-2V4c-4-1-7.4-.4-10 2v14"/><path d="M5 8c1.7-.1 3 .2 4.3.8M15 8.8c1.3-.6 2.6-.9 4.3-.8"/></svg><span>Catholic Bible Study</span></div>
      <div className="header-actions">
        <button className="desktop-books-toggle" aria-expanded={navOpen} aria-controls="book-sidebar"
          onClick={() => {panelReflow.current = currentPosition(); setNavOpen(!navOpen);}}>Books</button>
        <button className="mobile-books" onClick={() => setMobileNav(true)}>Books</button>
        <button className="passage-control" onClick={() => open("passage")} aria-label={"Go to passage, current " + name(current) + " " + passage.chapter}>{name(current)} {passage.chapter} <span aria-hidden="true">⌄</span></button>
        <button ref={studyButton} className="study-toggle" aria-expanded={mode} onClick={toggleMode}>Study</button>
        <button onClick={() => open("settings")} aria-label="Reading settings" className="settings-button"><span aria-hidden="true">Aa</span><span className="settings-label">Reading settings</span></button>
      </div>
      {study.trail && <nav className="study-trail" aria-label="Reference history">
        <button onClick={() => returnTo(false)}>Previous reference</button>
        <button onClick={() => returnTo(true)}>Return to reading · {study.trail.origin.label}</button>
      </nav>}
    </header>
    <div className="shell" data-navigation={navOpen} data-study-open={mode}>
      {navOpen && <aside className="desktop-library" id="book-sidebar">
        <div className="library-heading"><h2>Books</h2></div>
        <nav aria-label="Bible books">{library}</nav>
      </aside>}
      <main ref={body} tabIndex={-1} id="scripture-main">
        <div className="reading-column">
          <nav className="chapter-nav" aria-label="Chapter navigation">
            {chapterLink("Previous chapter", previous)}
            <button className="edition" onClick={() => open("edition")}>World English Bible</button>
            {chapterLink("Next chapter", next)}
          </nav>
          <header className="chapter-heading">
            <p>{current.testament === "OT" ? "Old Testament" : "New Testament"}</p>
            <h1>{name(current)} {passage.chapter}</h1>
          </header>
          {passage.start && <p className="highlight-label">Highlighted · {describe(passage, books)}</p>}
          {!route && hash && <p role="status">That passage link is unavailable. Genesis 1 is open.</p>}
          {message && !dialog && <p role="status">{message}</p>}
          {data ? <Scripture chapter={data} passage={passage} settings={settings}
            refs={refs} active={selection?.label} openReferences={openReferences}
            showNote={text => {setNote(text); setDialog("note");}}/>
            : errorKey === key ? <p role="alert">This chapter could not be loaded. <button onClick={() => {setErrorKey(""); setAttempt(attempt + 1);}}>Try again</button></p>
            : <p role="status">Loading chapter…</p>}
          {data && passage.endChapter && <button className="passage-continue" onClick={() => {
            const nextChapter = passage.chapter + 1;
            replaceStudy({...study, position: currentPosition()});
            navigate(passageUrl({...passage, chapter: nextChapter, start: "1",
              endChapter: nextChapter === passage.endChapter ? undefined : passage.endChapter}), {...study, selection: null, position: undefined});
          }}>Continue highlighted passage</button>}
          {data && <nav className="chapter-nav chapter-end" aria-label="Continue reading">
            {chapterLink("Previous chapter", previous)}{chapterLink("Next chapter", next)}
          </nav>}
          <footer><button onClick={() => open("edition")}>World English Bible (Catholic)</button>
            <button onClick={() => open("sources")}>Reference sources</button></footer>
        </div>
      </main>
      {mode && <StudyPanel key={key} selection={selection} visible={viewport?.key === key ? viewport.label : passage.start ?? "1"}
        update={select} refs={refs} passage={passage} books={books} close={closeReferences} follow={follow}
        focusRequested={focusRequested} retryReferences={referenceChapter?.key === key && referenceChapter.error
          ? () => {setReferenceChapter(undefined); setReferenceAttempt(value => value + 1);} : undefined}/>}
    </div>
    {mobileNav && <Dialog title="Books" close={() => setMobileNav(false)}><nav aria-label="Bible books">{library}</nav></Dialog>}
    {dialog && <Dialog title={{passage:"Go to passage", settings:"Reading settings", edition:"Bible edition", note:"Translator note", sources:"Reference sources"}[dialog]} close={() => setDialog(null)}>
      {dialog === "passage" && <><form onSubmit={choose}><label htmlFor="passage-input">Book, chapter or verse</label><div className="passage-field">
        <input id="passage-input" value={query} onChange={event => setQuery(event.target.value)} placeholder="John 3:14–15" data-initial-focus/>
        <button type="submit">Go</button></div>{message && <p role="alert">{message}</p>}</form>
        <h3>{name(current)} chapters</h3>{chapterGrid(current)}</>}
      {dialog === "settings" && <div className="preferences">
        <fieldset><legend>Theme</legend>{(["light", "parchment", "dark"] as const).map(theme =>
          <label key={theme}><input type="radio" name="theme" checked={settings.theme === theme} onChange={() => setSettings({...settings, theme})}/>{theme}</label>)}</fieldset>
        <label>Text size <output>{settings.size} px</output><input type="range" min="16" max="36" value={settings.size} onChange={event => setSettings({...settings, size: Number(event.target.value)})}/></label>
        <label>Line spacing <output>{settings.spacing.toFixed(2)}</output><input type="range" min="1.35" max="2.2" step=".05" value={settings.spacing} onChange={event => setSettings({...settings, spacing: Number(event.target.value)})}/></label>
        <label>Reading width <output>{settings.width} px</output><input type="range" min="480" max="820" step="10" value={settings.width} onChange={event => setSettings({...settings, width: Number(event.target.value)})}/></label>
        <label><input type="checkbox" checked={settings.numbers} onChange={event => setSettings({...settings, numbers: event.target.checked})}/> Show verse numbers</label>
        <label><input type="checkbox" checked={settings.headings} onChange={event => setSettings({...settings, headings: event.target.checked})}/> Show section headings</label>
        <button onClick={() => setSettings(defaults)}>Reset settings</button>
      </div>}
      {dialog === "edition" && <div className="edition-info"><p>{manifest.source.attribution}. Public-domain text, Catholic book order.</p>
        <p>Ecclesiastical approval for this edition is unestablished. This is an independent educational project.</p>
        <a href={manifest.source.terms_url}>Publisher and redistribution terms</a></div>}
      {dialog === "sources" && <div className="edition-info">
        <p><a href={SOURCE_URL}>OpenBible.info</a> supplies the reference coordinates and reader votes. The approved September 2026 dataset is distributed under <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>.</p>
        <p>335,480 mapped directional rows form 306,295 unique relationships, including 66,983 between Testaments. Both passages link to the same record.</p>
        <p>The import covers 65 books. All 73 Catholic books remain readable. We held 9,319 source rows for alignment review.</p>
        <p>These are ordinary study cross-references. Votes help order the results. Theological classifications require separate evidence.</p>
      </div>}
      {dialog === "note" && <p className="edition-info">{note}</p>}
    </Dialog>}
  </div>;
}

function App() {
  const [manifest, setManifest] = useState<Manifest>();
  const [error, setError] = useState(false);
  useEffect(() => {
    load<Manifest>("manifest.json").then(setManifest).catch(() => setError(true));
  }, []);
  return manifest ? <Reader manifest={manifest}/> : <main className="startup">
    <h1>Catholic Bible Study</h1><p role="status">{error ? "The Bible data could not be loaded." : "Opening the Bible…"}</p>
    {error && <button onClick={() => location.reload()}>Try again</button>}
  </main>;
}

createRoot(document.getElementById("root")!).render(<App/>);
