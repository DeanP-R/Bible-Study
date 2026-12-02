# Milestone 2 reader report

## Reader

The production reader opens the complete pinned Catholic canon. Choose a testament, book and chapter in the desktop navigation or the Books dialog on smaller screens. Previous and next links cross book boundaries. The passage field accepts a book or recognized abbreviation with chapter, verse or a range within one chapter. Verse numbers link to their own location. Native dialogs expose reading settings and editor notes. The interface has light, dark and parchment themes, adjustable type size, line spacing and reading width, and optional numbers and headings. The desktop sidebar can be collapsed.

Only the edition manifest and current chapter are fetched for reading. The reader restores the last visible verse and scroll offset on reopening the base URL and keeps explicit passage links shareable. Preferences and progress use browser-local storage. No account, service or external API is used by the reader. Edition attribution links to the publisher and identifies ecclesiastical approval as unestablished.

The desktop and mobile screenshot commands are part of the browser suite. A partial Chromium run reached the reader at a repository-prefixed URL, rendered Genesis 1, verified the two data requests, and exercised the keyboard skip link. It timed out after attempting the next chapter control. A sticky-header scroll adjustment followed. Subsequent Chromium launches terminated in the environment before opening a page, and the preview server was denied a listening socket. No screenshot or full post-fix browser pass was obtained. Escalated browser execution was rejected by the automatic approval policy.

## Dataset measurements

Byte totals are decimal. The original lossless importer and source verifier remain available for development. Production chapter blocks coalesce lexical tokens, exclude reconstruction fields and Strong’s attributes, and retain visible text, paragraph and poetry blocks, superscriptions, heading placement, verse labels and translator note anchors. Inline lexical and character markup is flattened for this reader. The source retains those annotations for later use.

| Component | Bytes |
|---|---:|
| Milestone 1 raw event payload strings, JSON encoded | 19,984,063 |
| Of the raw payload, lexical word attributes alone, UTF-8 | 10,040,820 |
| Milestone 1 duplicated text strings, JSON encoded | 8,316,673 |
| Milestone 1 event metadata, repeated keys and JSON framing | 66,606,993 |
| Milestone 1 manifest and validation metadata | 25,135 |
| **Milestone 1 total** | **94,932,864** |
| Milestone 2 Scripture text, UTF-8 | 4,737,573 |
| Milestone 2 translator notes and headings, UTF-8 | 115,392 |
| Milestone 2 block metadata, verse labels and JSON framing | 970,967 |
| Milestone 2 reader manifest | 14,151 |
| **Milestone 2 reader data total** | **5,838,083** |

The reduction is **93.85%**. The 1,328 production chapter files average 4,385 bytes and the largest is 21,440 bytes. Genesis 1 is 4,812 bytes raw and 1,480 bytes gzip. The entire production directory is **6,050,704 bytes** across 1,332 files. The HTML, CSS and JavaScript total **212,621 bytes raw** and **66,684 bytes gzip** when measured as separate files. Those gzip measurements describe local files. Live Pages transfer and loading latency remain unmeasured. [Machine-readable measurements](research/reader-build-measurements.json)

## Verification matrix

| Requirement | Results |
|---|---|
| READ-001 | DOM integration opened all 73 books. Independent source verification checked every chapter and all 35,408 verse labels. |
| READ-002 | DOM integration passed chapter link and direct verse navigation. The follow-up Chromium chapter-navigation run is pending. |
| READ-003 | Source comparison passed paragraph and poetry order. DOM integration passed poetry rendering and verse-number preference. Implemented theme, size, line spacing and width controls. Visual and mobile validation pending. |
| READ-004 | DOM integration passed persisted chapter and verse position with simulated geometry. Real viewport scroll restoration pending. |
| DATA-001 | Full-corpus independent check matched visible text, layout marker order, verse numbering and note anchor order to the publisher source. Comparison normalises whitespace as the browser does. |
| DATA-003 | Publisher, terms and provisional translation status are exposed in the edition dialog. |
| ACC-001 | Native links, buttons and dialogs, labelled controls, visible focus and a skip link implemented. Keyboard skip worked in the partial Chromium run. Sampled text and control colours passed 4.5:1 contrast in all themes. Complete browser keyboard, axe, zoom and screen-reader checks remain open. |
| HOST-001 | Production build passed. DOM integration checked asset paths at a repository prefix. Chromium loaded the initial production chapter under that prefix. Live Pages verification remains a release gate. |
| PERF-001 | Production size is measured below both project size budgets. Mobile loading performance is pending. |

Ten Python tests and four integration cases passed, along with TypeScript and the production build. Run the [README commands](../README.md#verify-and-build) on Ubuntu to reproduce the checks. The browser suite records screenshots and checks refresh, focus, touch layout, theme and automated accessibility.

## Gate and publication

The reader code and generated-data instructions are ready for Milestone 2 review. Complete browser and screenshot verification before treating the milestone as fully verified. Milestone 3 remains gated on owner review. The previous remote baseline was `1c6ba862d8c495ece97aad4ca10294bd6eae8dce`, confirmed by the owner. Find the local Milestone 2 commit in the Git log under `Build the Catholic Bible reader and compact chapter assets`.
