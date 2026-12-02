# Proposed architecture

## Software and build

Use React, TypeScript and Vite for a stateful reader, plain CSS with design tokens, and Python for deterministic source conversion. A React static build minimises framework routing and deployment configuration. Astro or pre-rendered chapter HTML merit comparison if search engine discovery or no-JavaScript reading becomes a requirement. Vanilla TypeScript lowers startup overhead but shifts focus and state coordination into project code. Start without Tailwind, a graph store, server rendering or an API.

Keep acquisition metadata and curated content in `content/`, import and validation logic in `scripts/`, generated data in ignored `public/data/`, functionality in `src/`, and unit and browser fixtures in `tests/`. Use Vitest, Python standard-library tests and Playwright. Keep an immutable validated dataset release available to CI if direct upstream fetches are unreliable. Pin dependencies and production actions.

## Scripture and references

Use stable USFM-style canonical book identifiers and map source identifiers including ESG → EST and DAG → DAN for WEBC. Use a versioned project versification seeded from the pinned WEBC edition for its initial coverage. Extend it by explicitly adding stable locators where future translations segment material differently. Encode a passage as an ordered set of intervals with typed chapter and verse boundaries, keeping labels as strings and ordering through the edition manifest. Cross-book endpoints require explicit ordering and mapping evidence. Translation adapters resolve one-to-many, many-to-one and unmapped spans without changing text.

Persist edition manifests, structured chapter blocks, edition labels, optional notes, headings and poetry indentation. Preserve source punctuation and typography. Compare a maintained [USFM parser](https://docs.usfm.bible/usfm/3.1.1/index.html) with standard-library XML parsing of eBible USFX using the same fixtures and fidelity checks. Select the adapter in Milestone 1 after measuring unsupported markers and loss. Avoid a verse-per-line source for the primary edition because it loses formatting.

Store stable relationship ID, schema/revision, normalised endpoint pair, original directed statements from each source, optional citation and interpretive directions, editorial and evidence records, and sources. Source direction, chronology, interpretive direction and navigation have independent semantics. Link multiple grouped study relationships by ID without inventing single edges for every pair in a teaching group. Keep dense manuscript provenance and editorial notes off the startup path. Generate a chapter index containing lightweight marker intervals and IDs for both endpoints. For details, fetch the owner shard assigned at build time. This keeps a single relationship record while supporting local lookup. Serve previews from chapter assets.

## Navigation and storage

Use deep links such as `/#/read/eng-web-c/JHN/3/14-15` relative to the project base. Static path generation increases artefacts and deployment complexity. A custom 404 fallback gives unreliable first-load status. The hash route works at the project root document on refresh. Use Vite base-relative asset URLs and explicit route validation. Confirm both root and repository-prefix builds.

One navigation controller owns scroll restoration. Keep a history entry ID, route, verse anchor, intra-verse offset and reference chain. Take the snapshot before navigating. Use browser history state for traversal and a bounded session copy for reload. Use manual scroll restoration and wait for chapter render and stable layout before restoring focus and position. Normal navigation closes reference exploration. An internal Return targets the prior chain entry, with a direct route fallback for stale entries. Preserve browser forward semantics on normal history traversal. Keep cross-chapter scrolling optional with bounded chapter windows after chapter reading is stable.

Keep preferences and last reading anchor in small validated localStorage entries. Version personal data in IndexedDB for bookmarks, favourites, notes, highlights, history, saved relationships and progress. Provide validated JSON export and a transactional import that previews merges and handles collisions predictably. Use a repository-specific storage namespace because project URLs share an origin. Explain loss after clearing storage. Keep personal data out of all requests and telemetry.

## Search, deployment and measurement

Parse canonical names and aliases before full-text search. Compare [MiniSearch](https://github.com/lucaong/minisearch) and [FlexSearch](https://github.com/nextapps-de/flexsearch) for worker import time, memory, cold download and exact phrase verification. MiniSearch is the simpler first benchmark. Compare with a custom compact inverted index if serialised sizes are high. Prebuild bounded shards, load only on demand, and check candidate phrases against real text, including across verse boundaries where supported. Keep notes searched separately inside the browser.

Use GitHub Actions to run tests, generate a static Pages artifact and deploy production via the Pages Actions deployment workflow. Use HTTPS and the default GitHub domain. Cache immutable assets using versioned paths. Evaluate the host's actual cache and compression headers and avoid assuming configurable CDN behaviour. Release reports should track build time, deployed raw size, transfer bytes, app and data sizes, first reading paint and cold/warm search on a throttled mobile profile. Budget <200 MB deployed and <1 MB initial app transfer. Track chapter payload separately and test direct routes on a project-path preview and production. Review bandwidth scenarios using measured transfer per visit. Defer a service worker until reader and navigation regression tests pass.

## Milestone 2 reader projection

The Vite project copies only `reader-public/` into the static build. This directory contains a compact manifest and one JSON file per chapter. The production projection derives from the pinned archive and the validated milestone 1 data model. It groups text into paragraph and poetry blocks, retains verse labels and translator note anchors, and leaves lossless reconstruction assets under the validation path. The reader saves a chapter, visible verse and offset in namespaced local storage. Hash routes retain their existing stable canonical book identifiers.

The reader uses TypeScript, React, Vite and system fonts. A Python verifier independently compares the complete display-text projection, layout markers and anchors to the original archive. The DOM test layer runs the real built client with controlled data loading and scroll geometry. Puppeteer drives system Chromium for actual browser coverage and screenshots.

## Milestone 3 record and lookup separation

The reference snapshot is partitioned separately from the Bible in `references/eng-web-c/`. A chapter index entry is `[ownerChapter, offset, firstVerse, lastVerse, endpointSide, crossTestament]`. Owner shards hold `[id, endpointAIntervals, endpointBIntervals, evidenceRows]`. Each provenance row holds the TSV line, orientation, original endpoints and votes. The manifest gives source notice, schema and mapping version and identifies available chapter indexes. The client loads the chapter index and fetches each required owner shard on demand. Verse lookup and range overlap are independent of chapter rendering. Future editorial records can refer to stable pair IDs without annotating imported records in place.

## Milestone 4 study state

Cross-reference mode loads availability and a chapter index after opt-in. Explicit verse selection resolves matching owner shards, with bounded caches and a bounded number of parallel requests. The panel supplies ordinary cross-references with Testament filters. Preview text and normal reading share the chapter cache. The default reading path requests the Bible manifest and one chapter.

The browser history entry owns its trail, selected verse, filter and reading snapshot. A trail retains an origin separately from its latest source stack. Link jumps add an entry and restore after both chapter and marker geometry settle. Return actions enter a shorter trail, and native browser traversal recovers the respective entry state. Ordinary navigation creates a fresh entry. URL fragments identify chapter-local verse ranges and optionally a final chapter and verse using `start-endChapter~end`. The continuation control advances the highlight chapter by chapter.

## Contextual study redesign

A debounced viewport range drives the persistent contextual pane. An explicit verse selection or a pinned range takes precedence over viewport movement. Notes in `src/connection-notes.ts` bind existing relationship IDs to limited, linked textual observations. Chapter-context discovery resolves those owner shards first. Imported records remain the source of both endpoints and the study panel always derives excerpts from the endpoint opposite the reading locus. The previous browser-entry history and restoration model remains the authority for passage jumps and returns. See the [contextual study review](docs/CONTEXTUAL_STUDY.md).
