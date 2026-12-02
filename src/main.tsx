import { Fragment, useEffect, useLayoutEffect, useRef, useState } from "react";
import type { CSSProperties, FormEvent, ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { adjacent, covers, load, name, parseInput, parseRoute, passageUrl, readLocal, writeLocal } from "./reader";
import type { Book, Chapter, Manifest, Passage, Saved } from "./reader";
import "./styles.css";

type Preferences = { theme: "light" | "dark" | "parchment"; size: number; spacing: number; width: number; numbers: boolean; headings: boolean };
const defaults: Preferences = {theme: "light", size: 21, spacing: 1.65, width: 670, numbers: true, headings: true};
const restorationKey = "position-v1";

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

function Scripture({chapter, passage, settings, showNote}: {chapter: Chapter; passage: Passage; settings: Preferences; showNote: (value: string) => void}) {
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
            selected = covers(value, passage.start, passage.end);
            const [start, end] = value.split("-");
            return <a key={index} id={"verse-" + value} data-verse={value}
              className="verse" aria-label={"Verse " + value} href={passageUrl({...passage, start, end})}>{value}</a>;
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
    const saved = readLocal<Saved | null>(restorationKey, null);
    if (!saved || typeof saved.route !== "string" || !parseRoute(saved.route, books) || !Number.isFinite(saved.offset)) return null;
    const reload = (performance.getEntriesByType?.("navigation")[0] as PerformanceNavigationTiming | undefined)?.type === "reload";
    return !location.hash || (reload && location.hash === saved.route) ? saved : null;
  });
  const initial = useRef(initialPosition);
  const [hash, setHash] = useState(location.hash);
  const [settings, setSettings] = useState(preferences);
  const [navOpen, setNavOpen] = useState(true);
  const [mobileNav, setMobileNav] = useState(false);
  const [dialog, setDialog] = useState<"passage" | "settings" | "edition" | "note" | null>(null);
  const [note, setNote] = useState("");
  const [message, setMessage] = useState("");
  const [query, setQuery] = useState("");
  const [loaded, setLoaded] = useState<{key: string; data: Chapter}>();
  const [errorKey, setErrorKey] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [jump, setJump] = useState(0);
  const body = useRef<HTMLElement>(null);
  const resume = initial.current;
  const route = parseRoute(hash || resume?.route || "", books);
  const passage: Passage = route ?? {book: "GEN", chapter: 1};
  const current = books.find(book => book.book === passage.book)!;
  const key = passage.book + "/" + passage.chapter;
  const data = loaded?.key === key ? loaded.data : undefined;
  const previous = adjacent(books, passage, -1);
  const next = adjacent(books, passage, 1);
  const [testament, setTestament] = useState(current.testament);
  const [expanded, setExpanded] = useState(current.book);

  useEffect(() => {
    const update = () => {
      initial.current = null;
      setHash(location.hash);
    };
    const old = history.scrollRestoration;
    history.scrollRestoration = "manual";
    if (!location.hash && resume && parseRoute(resume.route, books)) history.replaceState(null, "", resume.route);
    window.addEventListener("hashchange", update);
    return () => {
      window.removeEventListener("hashchange", update);
      history.scrollRestoration = old;
    };
  }, [books]);
  useEffect(() => {
    document.documentElement.dataset.theme = settings.theme;
    writeLocal("preferences-v1", settings);
  }, [settings]);
  useEffect(() => {
    setTestament(current.testament);
    setExpanded(current.book);
  }, [current]);
  useEffect(() => {
    const controller = new AbortController();
    load<Chapter>(key + ".json", controller.signal)
      .then(chapter => { if (!controller.signal.aborted) setLoaded({key, data: chapter}); })
      .catch(() => { if (!controller.signal.aborted) setErrorKey(key); });
    return () => controller.abort();
  }, [key, attempt]);

  const routeUrl = passageUrl(passage);
  useLayoutEffect(() => {
    if (!data || !body.current) return;
    const anchors = Array.from(body.current.querySelectorAll<HTMLElement>("[data-verse]"));
    const anchor = resume?.verse ? document.getElementById("verse-" + resume.verse)
      : anchors.find(element => covers(element.dataset.verse!, passage.start));
    const headerBottom = document.querySelector(".site-header")?.getBoundingClientRect().bottom ?? 70;
    const top = anchor ? anchor.getBoundingClientRect().top + window.scrollY - (resume?.offset ?? headerBottom + 24) : 0;
    window.scrollTo(0, top);
    if (passage.start && !anchor) setMessage("That verse is unavailable in this edition.");
    else setMessage("");
  }, [data, routeUrl, jump]);

  useEffect(() => {
    if (!data) return;
    function save() {
      const anchors = body.current?.querySelectorAll<HTMLElement>("[data-verse]");
      if (!anchors?.length) return;
      let first = anchors[0];
      const threshold = (document.querySelector(".site-header")?.getBoundingClientRect().bottom ?? 70) + 60;
      for (const anchor of anchors) {
        if (anchor.getBoundingClientRect().top > threshold) break;
        first = anchor;
      }
      writeLocal(restorationKey, {
        route: passageUrl({book: passage.book, chapter: passage.chapter}),
        verse: first.dataset.verse,
        offset: first.getBoundingClientRect().top,
      } satisfies Saved);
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
  }, [data, routeUrl]);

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
    if (location.hash === url) { initial.current = null; setJump(value => value + 1); }
    else location.hash = url;
  }

  const chapterLink = (label: string, target?: Passage) => target
    ? <a className="control" href={passageUrl(target)} onClick={() => setMobileNav(false)}>{label}</a>
    : <span className="control unavailable" aria-disabled="true">{label}</span>;
  const open = (type: "passage" | "settings" | "edition") => {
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
    <header className="site-header">
      <div className="brand"><svg aria-hidden="true" width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4"><path d="M12 6c-2.6-2.4-6-3-10-2v14c4-1 7.4-.4 10 2 2.6-2.4 6-3 10-2V4c-4-1-7.4-.4-10 2v14"/><path d="M5 8c1.7-.1 3 .2 4.3.8M15 8.8c1.3-.6 2.6-.9 4.3-.8"/></svg><span>Catholic Bible Study</span></div>
      <div className="header-actions">
        <button className="mobile-books" onClick={() => setMobileNav(true)}>Books</button>
        <button className="passage-control" onClick={() => open("passage")} aria-label={"Go to passage, current " + name(current) + " " + passage.chapter}>{name(current)} {passage.chapter} <span aria-hidden="true">⌄</span></button>
        <button onClick={() => open("settings")} aria-label="Reading settings" className="settings-button"><span aria-hidden="true">Aa</span><span className="settings-label">Reading settings</span></button>
      </div>
    </header>
    <div className="shell" data-navigation={navOpen}>
      <aside className="desktop-library">
        <div className="library-heading"><h2>Books</h2><button onClick={() => setNavOpen(!navOpen)} aria-expanded={navOpen}>{navOpen ? "Hide" : "Show"}</button></div>
        {navOpen && <nav aria-label="Bible books">{library}</nav>}
      </aside>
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
          {!route && hash && <p role="status">That passage link is unavailable. Genesis 1 is open.</p>}
          {message && !dialog && <p role="status">{message}</p>}
          {data ? <Scripture chapter={data} passage={passage} settings={settings}
            showNote={text => {setNote(text); setDialog("note");}}/>
            : errorKey === key ? <p role="alert">This chapter could not be loaded. <button onClick={() => {setErrorKey(""); setAttempt(attempt + 1);}}>Try again</button></p>
            : <p role="status">Loading chapter…</p>}
          {data && <nav className="chapter-nav chapter-end" aria-label="Continue reading">
            {chapterLink("Previous chapter", previous)}{chapterLink("Next chapter", next)}
          </nav>}
          <footer><button onClick={() => open("edition")}>World English Bible (Catholic)</button></footer>
        </div>
      </main>
    </div>
    {mobileNav && <Dialog title="Books" close={() => setMobileNav(false)}><nav aria-label="Bible books">{library}</nav></Dialog>}
    {dialog && <Dialog title={{passage:"Go to passage", settings:"Reading settings", edition:"Bible edition", note:"Translator note"}[dialog]} close={() => setDialog(null)}>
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
