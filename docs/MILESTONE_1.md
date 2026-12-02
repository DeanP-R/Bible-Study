# Milestone 1 checkpoint

**Status: blocked on acquisition.** WEBC is provisionally approved for development. Ecclesiastical approval is unestablished. The final public-release translation remains open.

## Acquisition and build

The publisher offers an [official USFM ZIP](https://ebible.org/Scriptures/eng-web-c_usfm.zip) and an [official USFX ZIP](https://ebible.org/Scriptures/eng-web-c_usfx.zip). Shell requests to eBible and its www hostname failed DNS resolution. The publisher's web reader and directory were accessible for research. The browse tool did not deliver a downloadable archive in Milestone 0. USFX is a candidate fallback, with its own adapter required. EPUB and HTML retain some formatting, but should only be used after comparison with structured source or if an independent integrity audit is possible. Verse-per-line text omits layout and ancillary matter. No complete source file was obtained or substituted. [Publisher formats and terms](https://ebible.org/details.php?id=eng-web-c)

To supply the source manually, download the official USFM ZIP and place the **unmodified ZIP** at `data/raw/eng-web-c_usfm.zip` in this repository, or attach the ZIP to the project conversation. Include the download date and publisher release date if visible. Keep the file outside Git history. Once available, record the version, retrieval date, byte count and SHA-256 in the source manifest and compare the generated inventory with the official edition before locking it.

```sh
sha256sum data/raw/eng-web-c_usfm.zip
python3 scripts/import_bible.py data/raw/eng-web-c_usfm.zip --inventory-candidate > /tmp/webc-inventory-candidate.json
python3 scripts/import_bible.py data/raw/eng-web-c_usfm.zip --inventory content/sources/eng-web-c-inventory.json --output public/data/bible/eng-web-c
```

The last command requires the reviewed inventory and completed source pin. It writes a fresh edition directory after all in-memory checks. Measure and compare two independently generated trees before advancing the milestone.

## Canon and additions

The code declares the complete expected Catholic inventory in Catholic book order. The publisher edition lists 46 OT and 27 NT books. Full archive validation and chapter and verse totals are pending.

| | Expected inventory |
|---|---|
| Old Testament | Genesis, Exodus, Leviticus, Numbers, Deuteronomy, Joshua, Judges, Ruth, 1 Samuel, 2 Samuel, 1 Kings, 2 Kings, 1 Chronicles, 2 Chronicles, Ezra, Nehemiah, Tobit, Judith, Esther, 1 Maccabees, 2 Maccabees, Job, Psalms, Proverbs, Ecclesiastes, Song of Songs, Wisdom, Sirach, Isaiah, Jeremiah, Lamentations, Baruch, Ezekiel, Daniel, Hosea, Joel, Amos, Obadiah, Jonah, Micah, Nahum, Habakkuk, Zephaniah, Haggai, Zechariah, Malachi |
| New Testament | Matthew, Mark, Luke, John, Acts, Romans, 1 Corinthians, 2 Corinthians, Galatians, Ephesians, Philippians, Colossians, 1 Thessalonians, 2 Thessalonians, 1 Timothy, 2 Timothy, Titus, Philemon, Hebrews, James, 1 Peter, 2 Peter, 1 John, 2 John, 3 John, Jude, Revelation |

- Greek Esther (`ESG` → `EST`) integrates the additions rather than placing them in Vulgate chapters 11–16. Publisher samples show the dream (A) in chapter 1, prayers (C) in chapter 4, royal audience (D) in chapter 5, counter-edict (E) in chapter 8, and dream interpretation (F) in chapter 10. The first edict (B), expected in chapter 3, still needs direct inspection. Establish exact start/end anchors and test all six in the archive. [Esther 1](https://ebible.org/eng-web-c/ESG01.htm) · [Esther 4](https://ebible.org/eng-web-c/ESG04.htm) · [Esther 5](https://ebible.org/eng-web-c/ESG05.htm) · [Esther 8](https://ebible.org/eng-web-c/ESG08.htm) · [Esther 10](https://ebible.org/eng-web-c/ESG10.htm)
- The Letter of Jeremiah is Baruch 6, not an extra book. Daniel (`DAG` → `DAN`) includes Prayer of Azariah and Song of the Three in the 3:24–90 insertion, Susanna in chapter 13, and Bel and the Dragon in chapter 14. The current checks use chapter counts and text witnesses. Verify exact ranges and source integrity throughout against the pinned archive. [Baruch 6](https://ebible.org/eng-web-c/BAR06.htm) · [Daniel 3](https://ebible.org/eng-web-c/DAG03.htm) · [Daniel 13](https://ebible.org/eng-web-c/DAG13.htm) · [Daniel 14](https://ebible.org/eng-web-c/DAG14.htm)

## Translation comparison

| Dimension | WEBC | Douay–Rheims, Challoner tradition |
|---|---|---|
| Heritage and readability | Modern US English, ASV revision lineage and Greek additions | Traditional Vulgate-derived English with historic Catholic translation heritage, more archaic forms and names |
| Approval | Unestablished, despite Catholic canon | Gibbons imprimatur attested for Murphy's 1899 print edition. Check exact digital fidelity before tying this approval to a digital artefact |
| Data and rights | Public-domain USFM and USFX, faithful-use trademark condition | eBible labels the 1899 American edition public domain and supplies USFM and USFX. Modern reprints and site extras have their own rights |
| Canon and text | Publisher index counts 73. Full structured source integrity pending | Nominal Catholic canon including integrated or appended additions. Audit selected transcriptions against a print witness and verify poetry, notes and headings separately |
| Alignment | Nearer English reference schemes in many places. Greek Esther and Daniel need substantial mapping | Vulgate Psalm order, chapter and verse shifts, alternative book names and placement of additions require dedicated alignment |

[eBible WEBC](https://ebible.org/details.php?id=eng-web-c) · [eBible Douay–Rheims](https://ebible.org/find/show.php?id=engDRA) · [Digital Bible Society edition history](https://luna.dbs.org/bibles/ENGDRV/html_chapterized/about.html) · [DRBO edition statement](https://drbo.org/about.htm)

## Format and versification

Chapter JSON carries ordered, typed USFM events. It retains original lexical payloads for integrity and exposes verse labels and reading text fragments where the marker semantics permit. Notes, headings and alternate numbering have distinct event types. The importer decodes UTF-8, removes the BOM and optional leading blank material, normalises book IDs, and partitions events at chapter boundaries. It checks that original marker payloads reconstruct the source book in memory. Rendering from these events and a post-serialization full-source comparison still need integration testing. Unknown chapter markers fail closed and await an explicit disposition. Generated files are edition-scoped so a second adapter can target the same reader contract.

OpenBible remains approved subject to mapping. Preserve 344,799 directional rows, 314,921 unique pairs, 69,292 cross-testament pairs and coverage of 66 books as raw baseline figures. No deployed total exists. Four-edition Catholic merge stays in quarantine. The historic Douay margin seed described in the source register remains a deuterocanonical candidate, with edition alignment and provenance review required.

Treat Psalm number, superscription and verse offset as independent mapping decisions. In the WEBC reader Joel has three chapters and Malachi four. Other traditions move boundary material, so verify ranges and NT citation context even where chapters appear to agree. KJV Daniel 3:24–30 aligns with the resumed WEBC narrative at 3:91–97 per the publisher note. Greek and Hebrew Esther require pericope alignment. Treat bridges, split verses, verse suffixes and unsupplied main-text readings as explicit intervals or unresolved entries. Do not manufacture text or target IDs. A versioned mapping record will contain source scheme, source interval, target scheme, zero or more target intervals, evidence, reviewer and state. Direct numeric identity requires a validated rule. Neither the example Daniel alignment nor a potential STEP TVTMS mapping has been deployed. [Joel 3](https://ebible.org/eng-web-c/JOL03.htm) · [Malachi 4](https://ebible.org/eng-web-c/MAL04.htm) · [Daniel 3 source notes](https://ebible.org/eng-web-c/DAG03.htm) · [STEPBible mapping source](https://github.com/STEPBible/STEPBible-Data)

## Actual measurements and verification

| Requirement | Evidence and status |
|---|---|
| READ-001 | Publisher contents count and expected inventory. Actual archive chapters and verses unmeasured. |
| DATA-001 | Seven fixture tests cover IDs, chapters, bridges, paragraphs, poetry, notes, rejects, canonical slots, round-trip and deterministic fixture bytes. Full-source comparison and addition checks pending acquisition. |
| DATA-002 | OpenBible baseline unchanged. Milestone 3 mapping pending. |
| DATA-003 | Terms, attribution and edition manifest present. Acquisition version, date, size and checksum still unset. |
| HOST-001 and PERF-001 | Chapter-partitioned asset contract and size calculations implemented. Raw archive, chapter count, total, average, maximum and metadata sizes unmeasured. No Pages deployment. |
| THEO-001 | Publication and human review workflow specified. Reviewer appointment pending. |

Tests ran with `python3 -m unittest discover -s tests -v` on Python 3.10. All seven passed. The fixtures contain synthetic test strings and are never generated as publisher Scripture. Open risks include unexpected publisher markers, false numeric alignment, missing Esther boundaries, print/digital differences and absent local source pin.

## Git and review gate

The repository uses local `main` tracking `origin/main`, with origin set to `git@github.com:DeanP-R/Bible-Study.git`. Milestone 0 is `2424ba9c4b403c24c5bf9bbd2e61042b255bbd5b`. The connected GitHub API reported a public repository with default branch `main` and returned an empty-repository response for that commit. Git push over SSH and ref lookup over HTTPS failed DNS. The connector cannot upload the existing local root commit object. Reconstructing a new remote commit would not satisfy the requested history. The existing root commit also contains the configured personal author email in Git metadata. Confirm disclosure is authorised or agree on a history change before publishing that history. This checkpoint is a descendant of the root commit and is discoverable in the local log by its subject, `Prepare Catholic Bible ingestion and record acquisition blocker`.

Milestone 1 remains incomplete and Milestone 2 is gated on publisher archive acquisition, full-canon validation and owner review.
