# Milestone 1 validation report

**Status: complete locally and ready for the Milestone 1 review gate.** WEBC is provisionally approved for development. Ecclesiastical approval is unestablished. The final public-release translation remains open.

## Acquisition and build

The complete official USFM export was supplied as a local ZIP on 2026-12-02 and moved to the ignored directory `data/raw/`. Its filename, version and size match eBible’s published listing. The archive’s signature verified as coming from the WEBC editors’ key, whose fingerprint was checked against the publisher maintainer’s public listing. The signed manifest’s 76 SHA-256 member checksums also verified. The canonical file contributes 73 books. Front matter and non-Scripture packaging files are excluded from the chapter assets. The [source pin](../content/sources/eng-web-c.json) records the archive SHA-256, 3,091,027-byte size, version 2026-11-24 and redistribution terms. Shell DNS remained unavailable for direct download. [Official USFM ZIP](https://ebible.org/Scriptures/eng-web-c_usfm.zip) · [Publisher fingerprint](https://mljohnson.org/gpg.htm)

```sh
python3 -m unittest discover -s tests -v
python3 scripts/import_bible.py data/raw/eng-web-c_usfm.zip --inventory content/sources/eng-web-c-inventory.json --output public/data/bible/eng-web-c
python3 scripts/verify_bible_assets.py data/raw/eng-web-c_usfm.zip public/data/bible/eng-web-c
```

Run the importer only into a new directory. The pinned [chapter and verse inventory](../content/sources/eng-web-c-inventory.json) was cross-checked against independent line-based extraction from the signed archive. Two generated builds in separate directories matched byte for byte.

## Canon and additions

The publisher archive validated against all 73 Catholic book identifiers, with 46 OT and 27 NT books, 1,328 chapters and 35,408 verse labels. Verse-label totals count each bridge as one source label. Per-book counts are in the [generated validation report](research/webc-validation-2026-11-24.json).

| | Expected inventory |
|---|---|
| Old Testament | Genesis, Exodus, Leviticus, Numbers, Deuteronomy, Joshua, Judges, Ruth, 1 Samuel, 2 Samuel, 1 Kings, 2 Kings, 1 Chronicles, 2 Chronicles, Ezra, Nehemiah, Tobit, Judith, Esther, 1 Maccabees, 2 Maccabees, Job, Psalms, Proverbs, Ecclesiastes, Song of Songs, Wisdom, Sirach, Isaiah, Jeremiah, Lamentations, Baruch, Ezekiel, Daniel, Hosea, Joel, Amos, Obadiah, Jonah, Micah, Nahum, Habakkuk, Zephaniah, Haggai, Zechariah, Malachi |
| New Testament | Matthew, Mark, Luke, John, Acts, Romans, 1 Corinthians, 2 Corinthians, Galatians, Ephesians, Philippians, Colossians, 1 Thessalonians, 2 Thessalonians, 1 Timothy, 2 Timothy, Titus, Philemon, Hebrews, James, 1 Peter, 2 Peter, 1 John, 2 John, 3 John, Jude, Revelation |

- Greek Esther (`ESG` → `EST`) integrates the additions rather than placing them in Vulgate chapters 11–16. Publisher samples show the dream (A) in chapter 1, prayers (C) in chapter 4, royal audience (D) in chapter 5, counter-edict (E) in chapter 8, and dream interpretation (F) in chapter 10. The first edict (B) was located in the archive after 3:13, with an unnumbered paragraph before 3:14. All six pass chapter text witness checks, with the original USFM sequence preserved. Exact cross-edition range mapping remains Milestone 3 work. [Esther 1](https://ebible.org/eng-web-c/ESG01.htm) · [Esther 4](https://ebible.org/eng-web-c/ESG04.htm) · [Esther 5](https://ebible.org/eng-web-c/ESG05.htm) · [Esther 8](https://ebible.org/eng-web-c/ESG08.htm) · [Esther 10](https://ebible.org/eng-web-c/ESG10.htm)
- The Letter of Jeremiah is Baruch 6, not an extra book. Daniel (`DAG` → `DAN`) includes Prayer of Azariah and Song of the Three in the 3:24–90 insertion, Susanna in chapter 13, and Bel and the Dragon in chapter 14. The chapter and text witness checks passed. The independent verifier compared the serialized events with the original chapter markup across all 1,328 chapters. [Baruch 6](https://ebible.org/eng-web-c/BAR06.htm) · [Daniel 3](https://ebible.org/eng-web-c/DAG03.htm) · [Daniel 13](https://ebible.org/eng-web-c/DAG13.htm) · [Daniel 14](https://ebible.org/eng-web-c/DAG14.htm)

## Translation comparison

| Dimension | WEBC | Douay–Rheims, Challoner tradition |
|---|---|---|
| Heritage and readability | Modern US English, ASV revision lineage and Greek additions | Traditional Vulgate-derived English with historic Catholic translation heritage, more archaic forms and names |
| Approval | Unestablished, despite Catholic canon | Gibbons imprimatur attested for Murphy's 1899 print edition. Check exact digital fidelity before tying this approval to a digital artefact |
| Data and rights | Public-domain USFM and USFX, faithful-use trademark condition | eBible labels the 1899 American edition public domain and supplies USFM and USFX. Modern reprints and site extras have their own rights |
| Canon and text | Publisher index counts 73. Structured source integrity verified | Nominal Catholic canon including integrated or appended additions. Audit selected transcriptions against a print witness and verify poetry, notes and headings separately |
| Alignment | Nearer English reference schemes in many places. Greek Esther and Daniel need substantial mapping | Vulgate Psalm order, chapter and verse shifts, alternative book names and placement of additions require dedicated alignment |

[eBible WEBC](https://ebible.org/details.php?id=eng-web-c) · [eBible Douay–Rheims](https://ebible.org/find/show.php?id=engDRA) · [Digital Bible Society edition history](https://luna.dbs.org/bibles/ENGDRV/html_chapterized/about.html) · [DRBO edition statement](https://drbo.org/about.htm)

## Format and versification

Chapter JSON carries ordered, typed USFM events. It retains original lexical payloads for integrity and exposes verse labels and reading text fragments where the marker semantics permit. Notes, headings and alternate numbering have distinct event types. The importer decodes UTF-8, removes the BOM and optional leading blank material, normalises book IDs, and partitions events at chapter boundaries. It checks that original marker payloads reconstruct the source book in memory. The independent verifier reconstructed every serialized chapter and compared it character for character with the original. Rendering from these events remains Milestone 2 work. Unknown chapter markers fail closed and await an explicit disposition. Generated files are edition-scoped so a second adapter can target the same reader contract.

OpenBible remains approved subject to mapping. Preserve 344,799 directional rows, 314,921 unique pairs, 69,292 cross-testament pairs and coverage of 66 books as raw baseline figures. No deployed total exists. Four-edition Catholic merge stays in quarantine. The historic Douay margin seed described in the source register remains a deuterocanonical candidate, with edition alignment and provenance review required.

Treat Psalm number, superscription and verse offset as independent mapping decisions. In the WEBC reader Joel has three chapters and Malachi four. Other traditions move boundary material, so verify ranges and NT citation context even where chapters appear to agree. KJV Daniel 3:24–30 aligns with the resumed WEBC narrative at 3:91–97 per the publisher note. Greek and Hebrew Esther require pericope alignment. Treat bridges, split verses, verse suffixes and unsupplied main-text readings as explicit intervals or unresolved entries. Do not manufacture text or target IDs. A versioned mapping record will contain source scheme, source interval, target scheme, zero or more target intervals, evidence, reviewer and state. Direct numeric identity requires a validated rule. Neither the example Daniel alignment nor a potential STEP TVTMS mapping has been deployed. [Joel 3](https://ebible.org/eng-web-c/JOL03.htm) · [Malachi 4](https://ebible.org/eng-web-c/MAL04.htm) · [Daniel 3 source notes](https://ebible.org/eng-web-c/DAG03.htm) · [STEPBible mapping source](https://github.com/STEPBible/STEPBible-Data)

## Actual measurements and verification

| Requirement | Evidence and status |
|---|---|
| READ-001 | All 73 books, 1,328 chapters, 35,408 source verse labels, and additions validated. |
| DATA-001 | Eight fixture tests and a full-archive check. All serialized chapter text and labels reconstructed. Two full builds matched. |
| DATA-002 | OpenBible baseline unchanged. Milestone 3 mapping pending. |
| DATA-003 | Source metadata locked with version, date, size, signed archive evidence, hash and redistribution terms. |
| HOST-001 and PERF-001 | 1,328 lazy-loadable chapter assets, 94,932,864 total JSON bytes, 71,467 mean chapter bytes and 300,092 maximum chapter bytes (Psalm 119). Edition metadata is 12,910 bytes and validation metadata is 12,225 bytes. No Pages deployment or browser transfer measurement. |
| THEO-001 | Publication and human review workflow specified. Reviewer appointment pending. |

Tests ran with `python3 -m unittest discover -s tests -v` on Python 3.10. All eight passed. The fixtures contain synthetic test strings and are never generated as publisher Scripture. Open risks include future publisher marker drift, false numeric alignment and print/digital comparison for a future Challoner import. The lossless event payload is 94.9 MB before compression. Measure chapter transfer in the reader and consider a compact projection if later datasets threaten the full site budget.

## Git and review gate

The repository uses local `main` tracking `origin/main`. The authorised metadata rewrite replaced the Milestone 0 commit with `b7fa6a4` and the initial Milestone 1 commit with `56f622a`. Their trees and parent order were preserved. The repository is configured to use the confirmed GitHub no-reply address by default, and publication history was checked for the previous personal address. The validation commit is identified in the local log by `Validate complete WEBC publisher dataset`.

The connected GitHub API reported an empty public repository with default branch `main`. The retried fast-forward-only push could not resolve github.com. Publication remains pending Git transport access. The local milestone meets the data acceptance criteria and is ready for owner review before Milestone 2.
