# Milestone 4 interactive study review

## Reading experience

Reading is the default mode. Cross-reference mode persists locally and adds a small keyboard- and touch-accessible diamond next to eligible verse numbers. The verse number also opens study in that mode, while ordinary Scripture text remains selectable. A relationship covering a range can be found from each verse in that range. The contextual panel sits beside the text at wide desktop widths and becomes a bottom sheet on phones. It shows the selected locus, unique relationship count, source and licence, filters, passage actions and authentic on-demand excerpts.

All, Old Testament, New Testament and cross-testament views operate on unique relationships. The opposite Testament has a convenient position in the filter menu. Results begin with six items and can expand in groups of six. Ordering uses the maximum recorded OpenBible vote score, with cross-testament preference, shorter target spans and canonical order as tie-breakers. The imported scores are popularity signals. Ordinary study pointers remain labelled cross-references. The Reference sources dialog explains the import counts, its coverage and editorial distinction.

## Navigation and persistence

A reference jump saves the source route, visible verse, pixel offset, and the selected panel verse and filter. The destination is entered through browser history, loads its chapter and study markers as needed, and then scrolls and focuses below the measured sticky header. Highlighted anchors have a visible underline and an accessible label. The return controls stay visible during exploration.

Each browser entry carries its own reference trail and reading snapshot in history state. Back and Forward restore those entries and their active study context. Previous reference restores the last source position and filter. Return to reading restores the separately retained origin and dismisses the panel. Using either application return action adds a browser entry with the shortened trail, so the browser can retrace that action. Reloading the active tab retains the trail. The local resume slot preserves the origin during exploration. Regular book or chapter navigation starts a new reading entry and ends the active trail. Browser Back can still recover the earlier entries.

Cross-chapter links highlight the first chapter's portion and offer Continue highlighted passage. The continuation retains the active reference trail. Discontinuous imported endpoints show separate passage actions. Preview text is drawn directly from compact WEBC chapter assets, with verse identifiers and incremental expansion. Translator notes remain in the reader. Preview locations and list expansion are temporary. The stable study selection and filter are restored.

## Measured performance

The imported data is unchanged from Milestone 3. The complete Bible has 73 books and 1,328 chapters. It links to 335,480 mapped directional rows, 306,295 unique pairs, and 66,983 cross-testament pairs. The recorded unresolved count remains 9,319.

The production site is **61,723,015 bytes**, an increase of 16,230 bytes from the 61,706,785-byte baseline. The HTML, CSS and JavaScript total 228,851 bytes raw and 71,305 bytes when each file is compressed locally with gzip. The browser used the production site under a GitHub Pages-style project path on loopback.

| Numbers 21:9 browser action | Requests | Raw bytes | Local gzip equivalent |
|---|---:|---:|---:|
| Open the chapter in reading mode | 2 Bible assets, 0 reference assets | 19,897 | 4,960 |
| Activate study mode | 1 reference manifest, 1 chapter index | 22,085 | 5,008 |
| Open the verse panel | 1 matching relationship owner shard | 53,107 | 14,261 |
| Preview John 3:14–15 | 1 Bible chapter | 5,108 | 2,040 |
| Close and reopen that preview | 0 | 0 | 0 |

The chapter preview and navigation share a bounded 24-chapter cache. Reference indexes and owner shards have bounded caches. Resolution loads only the owner shards represented in the selected verse's matching windows, in batches of at most six. The initial list renders six results even if many are available. Other verses can require multiple owner shards. Live GitHub Pages transfer sizes and network latency were outside these loopback measurements. [Machine-readable measurement](research/study-browser-measurements.json)

## Requirements and verification matrix

| Scenario | Verified result |
|---|---|
| A · REF-001 / REF-003 | Numbers 21:9 opened the John 3:14–15 relationship, previewed verses 14 and 15, and reached the highlighted destination. Verse 9 returned to **144.5 CSS px**, exactly matching its original offset. |
| B · REF-002 | John 3:14 returned to Numbers 21:9 using the same stable relationship ID. A separate overlapping relationship in the source remains distinct. |
| C · REF-003 | Completed Numbers 21:9 → John 3:14–15 → John 12:32 → Isaiah 60:3 with the approved records. Both individual returns and return to origin worked. Browser Back restored the panel and its filter, Forward restored the destination, and reload preserved the return controls. Same-chapter, cross-chapter and ordinary chapter navigation also passed. |
| D · ACC-001 | The mobile panel previewed and followed the destination, then returned to Numbers 21. The viewport had no horizontal overflow. |
| E · READ-001 | Tobit 1 remained readable in study mode, without markers, errors or a missing-index request. |
| F · PERF-001 | Actual browser requests matched the table. Only source-matching owner shards were requested for the measured panel. The second preview used the cached chapter. |
| G · ACC-001 | Enter opened the panel. Escape returned focus to the marker. Tab and Enter reached the related passage, and the highlighted target was visible below the header. Axe reported zero violations on the mobile reference panel in light, dark and parchment themes. Manual screen-reader review remains release work. |
| H · DATA-001 / TEST-001 | Fifteen Python tests, four reader integration cases, the reference-client test, the full Chromium suite, TypeScript, and the production build passed. Independent Scripture verification checked all 1,328 chapters and 35,408 verse labels. |

## Screenshots and review gate

The Chromium suite writes nine `artifacts/study-*.png` screenshots covering desktop reading and study modes, the panel, a preview, the highlighted destination and return controls, the mobile panel, and dark and parchment themes. The rendered review identified desktop text occlusion. The final layout reserves room for the panel on wide screens, and the final browser run passed after that adjustment.

Run `npm run data:references && npm run build && npm run test:browser` with both pinned ZIPs in `data/raw/`. Some Chromium launches previously terminated during DevTools startup. The final run completed successfully with the full production build.

The interactive reader is ready for the Milestone 4 review gate. Milestone 5 waits for owner approval. The known import and display limitations above carry forward.
