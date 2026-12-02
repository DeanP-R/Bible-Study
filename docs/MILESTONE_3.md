# Milestone 3 cross-reference ingestion

## Reader verification gate

The critical reader checks passed in Chromium before reference ingestion. See the [Milestone 2 verification matrix](MILESTONE_2.md#verification-matrix). Desktop and mobile screenshots were captured and inspected. The same verse returned within one CSS pixel on refresh and reopening. The production reader keeps chapter text independent of reference availability.

## Approved sources

The importer uses the approved 2026-09-21 OpenBible.info TSV snapshot in the recovered ZIP. The 1,983,158-byte archive matched its pinned SHA-256 and the archive header identifies the same snapshot. Retain a copy at `data/raw/openbible-2026-09-21.zip`. The official URL can roll forward, so a new download must match the pin to be accepted. The generated manifest includes OpenBible.info attribution, a CC BY 4.0 link and a description of the transformations. The import uses reference coordinates and voting data. The separately copyrighted ESV text and the quarantined four-edition Catholic merge are outside the input. [Publisher download](https://a.openbible.info/data/cross-references.zip) · [Source pin](../content/sources/openbible-2026-09-21.json) · [Publisher terms](https://www.openbible.info/labs/cross-references/)

The historic Douay margins are a promising supplementary deuterocanonical source. The repository identifies a CC0 transcription and releases its own parsed seed under the Unlicense. Its original Douay locators, Vulgate chapter numbering, marginal abbreviations and some appendix targets need edition-specific review. No rows from it or its newer Haydock layer were imported. The four-edition Catholic merge remains quarantined. [Historic margin seed and rights](https://github.com/jesuslovestyler/Catholic-Cross-References)

## Mapping decisions

The snapshot uses a predominantly KJV-compatible English coordinate system. It has some outliers and does not supply a versification field per row. The versioned `kjv-compatible-webc-v1` profile uses [historical KJV chapter-end coordinates](../content/sources/kjv-chapter-counts.json) to check source bounds and compare each chapter's whole label sequence with the pinned WEBC edition. The counts were extracted from CrossWire's JSword KJV table, whose upstream code is LGPL-2.1-or-later. Only numeric locator facts are retained. The 66-book KJV profile totals 31,102 verses. [CrossWire versification documentation](https://wiki.crosswire.org/Alternate_Versification)

- **Identity profile.** Other than the cases below, same-number correspondence is a working alignment rule only where the entire ordered chapter label sequence agrees. It is structurally checked across the corpus and spot-checked with selected passage pairs. There was no manual semantic review of every verse or imported claim.
- **Psalms, Joel and Malachi.** The profile uses English numbering. It keeps the Psalm superscription separate and pairs Psalm 22:1 with the Passion passage at Matthew 27:46. Joel's WEBC and KJV sequences have three chapters, including the outpouring at 2:28. Both have four chapters in Malachi, including 4:5 for Elijah. Greek, Latin and Hebrew chapter shifts need distinct source adapters. [WEBC Joel 2](https://ebible.org/eng-web-c/JOL02.htm) · [WEBC Malachi 4](https://ebible.org/eng-web-c/MAL04.htm)
- **Greek Esther and Daniel.** Esther's Greek text and additions need a pericope concordance. Its source-side rows are held for review. Daniel 3 is the explicit exception. Verses 1–23 precede the insertion and source verses 24–30 align with WEBC 3:91–97 per the publisher. A range across the insertion becomes two fragments. Other Greek Daniel chapters remain held because equal numbering alone does not establish correspondence between the Greek and traditional Hebrew versions. [WEBC Daniel 3](https://ebible.org/eng-web-c/DAG03.htm)
- **Romans and omissions.** The publisher places the KJV doxology of 16:25–27 at 14:24–26. The mapper relocates it and splits discontiguous ranges. It holds out source passages that touch note-only Acts 8:37, Acts 15:34, Acts 24:7 or Luke 17:36. [WEBC Romans 16](https://ebible.org/eng-web-c/ROM16.htm)
- **Ranges and alternate labels.** Cross-chapter ranges are mapped verse by verse. A range ending outside KJV coordinates, an unsupported cross-book range, an ambiguous suffix or a superscription locator has no inferred redirect. Combined or split target labels outside an explicit rule remain unresolved. Five rows name 3 John 1:15 outside the KJV profile. The full report records the first unresolved reason per row and preserves original coordinates and votes.

## Generated assets and verification

The canonical record contains a deterministic pair ID, two passage interval lists, and the underlying evidence rows. Evidence preserves TSV line number, original direction relative to the sorted pair, both raw locators and source votes. Records remain unclassified. Future descriptions and theological evidence can refer to pair IDs independently of imported source data.

Chapter indexes contain verse windows, endpoint side and a cross-testament flag. Each window points to an owner shard and an offset. A lookup on either endpoint retrieves one shared relationship. The client can request a single verse or an overlapping range, deduplicate hits and resolve owner shards as needed. Different overlapping passages are separate relationship records. No reference request is made at reader startup, and no study interface is included at this milestone.

| Metric | Count |
|---|---:|
| Source directional rows / parsed rows | 344,799 / 344,799 |
| Source distinct passage pairs | 314,921 |
| Source cross-testament pairs | 69,292 |
| Source books | 66 |
| Mapped directional rows | 335,480 |
| Unresolved / invalid rows | 9,319 / 0 |
| Exact / reverse-direction duplicate rows after mapping | 0 / 29,185 |
| Unique production relationships | 306,295 |
| Old Testament internal | 164,204 |
| New Testament internal | 75,108 |
| Cross-testament | 66,983 |
| Deuterocanonical relationships | 0 |
| Indexed books / chapters | 65 / 1,168 |
| Unclassified | 306,295 |

All 73 biblical books remain readable. Index gaps reflect the source and mapping policy. The [complete machine report](research/openbible-webc-build.json) includes per-book and per-chapter coverage. The unresolved breakdown is 7,517 Greek Daniel, 1,745 Greek Esther, 40 note-only target, 12 cross-book range and 5 out-of-source-versification rows.

All five requested examples exist in the source and passed both-endpoint checks. The printed Numbers 21:9 row points to the range John 3:14–15. The reverse-direction source also contains a separate broader range, Numbers 21:7–9, and that relationship remains separate. Exodus 16:4 ↔ John 6:31–32, Isaiah 7:14 ↔ Matthew 1:23, Jonah 1:17 ↔ Matthew 12:40 and Psalm 22:1 ↔ Matthew 27:46 were verified with exact original coordinates and scores.

Two independent imports produced identical data shards and reject reports. Import and full index validation took about 9 seconds locally. Relationship shards occupy 41,204,679 bytes, chapter indexes 14,440,429 bytes, and the reference manifest 10,973 bytes. The reference dataset totals 55,656,081 bytes and the complete static build is 61,706,785 bytes. The largest shard, Psalm 119, is 266,928 bytes raw and 69,781 bytes gzip. The Numbers 21 and John 3 indexes are 1,498 and 5,075 gzip bytes respectively. Browser startup bundle assets are byte-identical to Milestone 2. The per-shard sizes support lazy lookup, while actual Pages transfer latency and worst-case fan-out across entire chapters remain to be tested when the interactive UI exists.

## Reproduce and review

```sh
npm run data:references
npm run build
npm test
npm run verify:data
npm run test:integration
npm run test:references
npm run report:references
```

The import writes the ignored `artifacts/reference-validation/rejected.tsv` and `statistics.json`. The data assets are generated under `reader-public/references/eng-web-c/` and copied into `dist/` by the build. The reader-only build works with the WEBC archive alone. Full reference tests require the pinned reference archive and generated shards.

Passed 15 Python tests, four reader integration cases, the TypeScript client test, the production build and independent WEBC integrity checks. Chromium passed before and after the reference shards were added. It confirmed two Bible data requests at startup and no reference loading, along with chapter navigation, mobile book selection, direct passage refresh, offset restoration, keyboard navigation, settings and mobile axe. Some launches failed during DevTools startup before the app opened. A subsequent full run passed with the combined production build.

**Review gate.** Reference assets and the read-only lookup API are ready for review. Milestone 4 interactive study remains at its review gate. The source alignment limitations are recorded for future review. The project has made no theological claim about the imported links.
