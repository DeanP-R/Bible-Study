# Milestone 2 reader report

## Reader

The production reader opens the complete pinned Catholic canon. Choose a testament, book and chapter in the desktop navigation or the Books dialog on smaller screens. Previous and next links cross book boundaries. The passage field accepts a book or recognized abbreviation with chapter, verse or a range within one chapter. Verse numbers link to their own location. Native dialogs expose reading settings and editor notes. The interface has light, dark and parchment themes, adjustable type size, line spacing and reading width, and optional numbers and headings. The desktop sidebar can be collapsed.

Only the edition manifest and current chapter are fetched for reading. The reader restores the last visible verse and scroll offset on reopening the base URL and keeps explicit passage links shareable. Preferences and progress use browser-local storage. No account, service or external API is used by the reader. Edition attribution links to the publisher and identifies ecclesiastical approval as unestablished.

## Browser verification follow-up

The earlier timeout occurred after activating the skip link, while the test waited for Genesis 2. The control selector pointed to the right link and the production manifest and Genesis 1 had loaded under the same repository prefix. The leading explanation is a pointer hit on the sticky header after focus-induced scrolling. The original run did not record the click hit target, so the cause cannot be proven retrospectively. The existing correction sets explicit scroll padding and focuses the main landmark without native focus-induced scrolling. The regression test now checks the link’s actual hit target before it clicks.

Chromium passed the desktop and mobile suite at `/Bible-Study/`. It verified chapter and book navigation, direct passages, reload, keyboard skip and dialog focus, themes, font-size controls, and the mobile picker. With a stable viewport and settings, the saved verse offset returned within one CSS pixel after chapter refresh and reopening. The mobile page returned zero axe violations. Screen-reader testing remains a separate release check.

Some attempts still fail before Chrome accepts a DevTools connection. This is independent of the app and the earlier in-page timeout. Run `npm run build && npm run test:browser` on Ubuntu. The suite writes `artifacts/reader-desktop.png` and `artifacts/reader-mobile.png`. For a manual check, open Genesis 1, use Tab and Enter to skip to Scripture, navigate Next and Previous, choose Tobit via Books at mobile width, reload a link to John 3:14–15, scroll and reopen the base URL, and confirm settings and the exact visible position persist.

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
| READ-002 | DOM integration passed chapter link and direct verse navigation. Chromium passed next/previous and mobile book navigation. |
| READ-003 | Source comparison passed paragraph and poetry order. DOM integration passed poetry rendering and verse-number preference. Implemented theme, size, line spacing and width controls. Desktop and mobile screenshots captured and inspected. |
| READ-004 | DOM integration passed persisted chapter and verse position with simulated geometry. Chromium verified exact restoration to within one CSS pixel. |
| DATA-001 | Full-corpus independent check matched visible text, layout marker order, verse numbering and note anchor order to the publisher source. Comparison normalises whitespace as the browser does. |
| DATA-003 | Publisher, terms and provisional translation status are exposed in the edition dialog. |
| ACC-001 | Native links, buttons and dialogs, labelled controls, visible focus and a skip link implemented. Chromium keyboard skip, dialog focus return and mobile axe passed. Sampled colours passed 4.5:1 in all themes. Manual zoom and screen-reader checks remain release work. |
| HOST-001 | Production build passed. DOM integration checked asset paths at a repository prefix. Chromium passed navigation and refresh under that prefix. Live Pages verification remains a release gate. |
| PERF-001 | Production size is measured below both project size budgets. Mobile loading performance is pending. |

Ten Python tests and four integration cases passed, along with TypeScript and the production build. Run the [README commands](../README.md#verify-and-build) on Ubuntu to reproduce the checks. The browser suite records screenshots and checks refresh, focus, touch layout, theme and automated accessibility.

## Gate and publication

The reader passed the critical browser verification gate for Milestone 3. The previous remote baseline was `1c6ba862d8c495ece97aad4ca10294bd6eae8dce`, confirmed by the owner. Find the local Milestone 2 commit in the Git log under `Build the Catholic Bible reader and compact chapter assets`.
