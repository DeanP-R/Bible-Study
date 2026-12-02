# Milestone 0 research and feasibility

## Executive summary

Recommend eBible’s World English Bible Catholic edition (WEBC) as the first text, OpenBible as the first reference import, and independently sourced Catholic editorial relationships as the first study layer. The publisher’s reader lists all 73 books. The OpenBible archive was retrieved and measured locally. An edition-wide Bible import, complete versification audit and production size benchmark require later milestone work. Proceed to Milestone 1 after owner review of the translation and editorial posture.

## Translation and canon

WEBC is a modern American-English revision descended from the 1901 ASV, with Byzantine Majority Text decisions in the NT and Greek additions in this Catholic ordering. It offers better first-read accessibility than the Vulgate-based Douay–Rheims. Publisher samples show prose paragraphs and textual footnotes in John 3, poetry and a superscription in Psalm 23, and a heading for the Letter of Jeremiah in Baruch 6. Retain formatting when present and audit heading coverage from USFM. The publisher describes language editing as finished with possible corrections. Ecclesiastical approval for WEBC was not established. [Publisher edition](https://ebible.org/details.php?id=eng-web-c) · [Publisher FAQ](https://www.ebible.org/eng-web/webfaq.htm) · [John 3](https://ebible.org/eng-web-c/JHN03.htm) · [Psalm 23](https://ebible.org/eng-web-c/PSA023.htm) · [Baruch 6](https://ebible.org/eng-web-c/BAR06.htm)

Counted 46 OT and 27 NT book links in the publisher’s rendered table of contents, including Tobit, Judith, Wisdom, Sirach, Baruch, 1 Maccabees and 2 Maccabees. Greek Esther is served under ESG and Greek Daniel under DAG. Checked Greek Esther 1 and 10 and Daniel 3, 13 and 14 in the publisher reader. Daniel 3 contains the prayer in the furnace, chapter 13 Susanna, and chapter 14 Bel and the Dragon. The full Esther A–F concordance, all chapter counts and integrity against the packaged source are pending. [Publisher contents](https://ebible.org/eng-web-c/) · [Esther 1](https://ebible.org/eng-web-c/ESG01.htm) · [Esther 10](https://ebible.org/eng-web-c/ESG10.htm) · [Daniel 3](https://ebible.org/eng-web-c/DAG03.htm) · [Daniel 13](https://ebible.org/eng-web-c/DAG13.htm) · [Daniel 14](https://ebible.org/eng-web-c/DAG14.htm) · [Catechism §120](https://www.vatican.va/content/catechism/en/part_one/section_one/chapter_two/article_3/iv_the_canon_of_scripture.html)

| Alternative | Reading and translation | Structure, numbering and suitability |
|---|---|---|
| eBible Douay–Rheims 1899 | Traditional ecclesiastical English, translated from the Latin Vulgate. Complete Catholic edition candidate with public-domain terms. | Structured USFM/USFX available. Vulgate Psalm numbering, names and additions require mappings. Audit poetry, paragraph, headings and annotation fidelity against the specific edition. Keep the historical Catholic pedigree distinct from approval of the digital transcription. |
| CPDV | More modern Vulgate-based work by Ronald L. Conte Jr., with consultation of Douay–Rheims. Public-domain candidate with no ecclesiastical approval established here. | SWORD module available. Vulgate numbering and the precise module’s heading, paragraph, poetry and annotation fidelity need audit. Lower priority pending independent text and edition verification. |
| NABRE | Formal-equivalence modern translation approved by USCCB for private use and study. | USCCB reader exposes headings, notes and cross-references, with NABRE-specific numbering. Full web distribution is restricted. |
| NRSV-CE and NRSVue-CE | Contemporary scholarly translation lineage and documented USCCB approval. | Complete Catholic editions, modern study conventions and edition-specific numbering. Treat as comparison texts pending express full-site redistribution terms. |

[eBible DRA](https://ebible.org/find/show.php?id=engDRA) · [CPDV module](https://www.crosswire.org/sword/modules/ModInfo.jsp?modName=CPDV) · [USCCB approvals](https://www.usccb.org/offices/new-american-bible/approved-translations-bible) · [NABRE translation](https://www.usccb.org/offices/new-american-bible/revised-edition-information) · [NABRE permissions](https://www.usccb.org/offices/new-american-bible/permissions?refresh=1)

## Cross-references and measurements

OpenBible’s 2026-09-21 archive contained **344,799 directional rows**, **314,921 unique unordered endpoint pairs**, **29,878 reverse-direction duplicates**, zero exact duplicates and 18 rows with cross-book ranges. Raw pairs comprised 69,292 cross-testament, 170,488 OT internal and 75,141 NT internal. All 66 source books occurred and none of the seven deuterocanonical books occurred. The raw rows supply pointers and votes. Editorial explanations, review status and classification must come from our own records. The accurate importable count is pending verse-level alignment. See the [audit](research/openbible-2026-09-21.json) and [method](../DATA_VALIDATION.md).

Use the OpenBible votes only for ordering within that source, below curated links and with additional results expandable. The phrase-level TSK edition is a secondary adapter candidate. It overlaps OpenBible’s lineage and is useful for resolving apparatus details, not as independent corroboration. Its BSB sample uses anchor text, chapter and verse fields, and target strings with compressed lists and ranges. Preserve raw locators and strip translation-specific anchors from public WEBC records unless separately mapped and cleared. For deuterocanon, prioritise original records and evaluate the independently licenced historic Douay margin seed. Quarantine the four-edition Catholic merge until upstream rights and source-level provenance are documented. [Source register](../SOURCES.md)

A valid number can designate the wrong text. KJV Daniel 3:24–25 describes the king’s reaction and the fourth figure, while WEBC Daniel 3:24–25 introduces the prayer in the furnace. Vulgate Esther additions in chapters 11–16 cannot be interpreted by direct lookup in Greek Esther. Start with explicit mappings and fixtures for these and for Psalm superscriptions, Joel/Malachi chapter changes, and omitted or footnoted variants. Numbers 21:4–9 and John 3:14–15 were verified in the publisher reader as candidate anchor passages. [KJV Daniel 3](https://www.biblegateway.com/passage/?search=Daniel+3%3A24-25&version=KJV) · [WEBC Daniel 3](https://ebible.org/eng-web-c/DAG03.htm) · [Numbers 21](https://ebible.org/eng-web-c/NUM21.htm) · [John 3](https://ebible.org/eng-web-c/JHN03.htm)

## Interface investigation and proposal

This was a public web and documentation review. Native clients, full keyboard journeys and assistive technology were outside this review.

| Product | Observed convention and implication |
|---|---|
| Bible Gateway | Familiar passage query, translation picker and linked apparatus. The adjoining tools can compete with the chapter. Keep our basic reader quiet. [John 3](https://www.biblegateway.com/passage/?search=John+3) |
| YouVersion | Chapter-first controls and shareable translation/book/chapter URLs. Give passage links a similarly clear locator and prioritise contextual study within the reading screen. [John 1](https://www.bible.com/bible/111/JHN.1.NIV) |
| Bible Hub | Verse-specific reference page gives quick context and destinations. Keep an equivalent preview with return history in our reader. [John 3:14](https://biblehub.com/crossref/john/3-14.htm) |
| OpenBible | Reference lists and appealing overview visualisation. Treat votes as reader feedback and defer graph exploration until navigation is stable. [Cross-reference explorer](https://www.openbible.info/labs/cross-references/) |
| Catena | Commentary attached to verse selection. Pair context with evidence and source labels, and keep Scripture in view. [Catena](https://catenabible.com/) |
| STEP Bible | Rich language and comparison tools. Preserve its attention to verse precision while deferring specialist tooling. [STEP](https://www.stepbible.org/) |
| USCCB | Canon index and integrated Catholic reference apparatus. Use as a study benchmark with explicit permissions boundaries. [USCCB Bible](https://bible.usccb.org/bible) |
| Catholic-Bible and Open Bible | Public projects show a Catholic static publishing model and a minimalist offline-first reader. Evaluate each dataset independently. [Catholic-Bible](https://github.com/jesuslovestyler/Catholic-Bible) · [Open Bible](https://github.com/thiagobodruk/open-bible) |

Propose a single serif Scripture column with adjustable size, width and leading, a compact passage picker, and optional desktop navigation/study panels. On small screens, use a labelled accessible dialog or bottom sheet with focus restoration and a persistent return button on the destination. Preserve publisher paragraphs and poetry, use named light/dark/parchment colour tokens, and keep verse labels accessible when visually hidden. Provide explicit range selection and show discreet markers only in modes where they add value. Use system fonts initially and test keyboard operation, reflow, zoom, contrast, touch targets and screen-reader announcements. [WCAG 2.2](https://www.w3.org/TR/WCAG22/)

## Architecture, hosting and roadmap

Recommend React, TypeScript, Vite, CSS, Python, static JSON and browser-local storage. Model edition-specific Scripture blocks and a graph of unique passage pairs with signed-off mapping rules, preserved source directions and bidirectional indexes. See [architecture](../ARCHITECTURE.md), [requirements](../REQUIREMENTS.md) and [milestones](../ROADMAP.md).

GitHub documents public Pages access on GitHub Free, a recommended 1 GB source repository limit, 1 GB maximum published site, 10-minute deployment timeout, 100 GB/month soft bandwidth limit, and 10 builds/hour soft limit with a custom Actions workflow exception. GitHub also documents one user or organisation site per account and possible rate limiting. A noncommercial, browser-only educational reader fits the proposed hosting model. Deployment and traffic remain untested. [GitHub Pages limits](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits)

OpenBible measured 1,983,158 ZIP bytes and 8,302,424 TSV bytes. The endpoint-only deployment prototype measured 14,569,900 JSON bytes and 2,100,033 gzip bytes. eBible's directory lists WEBC USFM at 3,091,027 ZIP bytes. These measure different artefacts. The project’s deployment payload still needs generated text, indexes, provenance and app assets before comparison with the 200 MB budget. [Audit](research/openbible-2026-09-21.json) · [Publisher directory](https://ebible.org/scriptures/dir.php)

## Theological strategy, risks and owner decisions

The [editorial policy](../THEOLOGICAL_EDITORIAL_POLICY.md) begins with the literal sense and unity of Scripture. Research at least 100 individually documented candidates in Milestone 6, with independent textual, theological and review fields. The [source register](../SOURCES.md) identifies the sources consulted and their scope.

The [risk register](../ROADMAP.md#risk-register) tracks licensing, mapping, hosting and editorial risks. Owner decisions before progressing concern acceptance of WEBC with no ecclesiastical approval evidence, including consideration of canon 825 for public Catholic-facing publication, and agreement on who can give human editorial review before publishing interpretive commentary. The owner can also confirm MIT for original code. Implementation remains at the requested review gate.
