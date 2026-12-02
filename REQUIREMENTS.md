# Requirements and verification

P0 is required for public release. P1 is planned after the first working reader, and P2 is optional. Verification names describe planned cases unless marked measured.

| ID | Priority | Acceptance criteria | Verification | Status |
|---|---|---|---|---|
| READ-001 | P0 | Read all 73 books including the seven deuterocanonical books and additions to Esther and Daniel | Edition manifest and additions fixtures, browser smoke across books | Verified in source and generated assets |
| READ-002 | P0 | Select any book, chapter and verse, navigate adjacent chapters and book boundaries | Chapter rendering integration and Chromium navigation | Integration and Chromium passed |
| READ-003 | P0 | Preserve source paragraphs and poetry, provide themes, heading and verse controls, line spacing, type size and width, and distraction-free mode | Source comparison, preference tests and reader screenshots | Source, DOM and Chromium checks passed |
| READ-004 | P0 | Offer continuation and restore a visible saved verse on reopen | Browser storage and reopen case | Chromium restored offset within one CSS pixel |
| READ-005 | P1 | Allow bounded continuous reading across chapters | Keyboard, focus and chapter-boundary browser cases | Planned |
| REF-001 | P0 | Select a verse or range and preview connected passages with categories, sources and evidence when available | Numbers 21 to John 3 Chromium case and mobile panel case | Passed, contextual discovery and destination Scripture in both directions |
| REF-002 | P0 | Reach a relationship from either endpoint using one stable record | Reverse-index unit and client integration tests | Shared relationship ID verified in both browser directions |
| REF-003 | P0 | Restore original anchor and position after consecutive jumps, including refresh and browser back/forward | Multi-hop Numbers → John → Isaiah Chromium case and position assertions | Passed, 0 CSS px drift on measured return |
| REF-004 | P0 | Offer standard, all-reference and typology modes with testament, category, evidence and status filters | Filter and keyboard/mobile browser journeys | Reading and cross-reference modes passed, typology mode in milestone 6 |
| REF-005 | P1 | Show Catholic study links and support Catechism and patristic filters | Citation and filter tests, human content audit | Planned |
| DATA-001 | P0 | Pin text and provenance, preserve wording and verify valid deployed loci and mappings | Reproducibility, source comparison and semantic mapping tests | Lossless and compact chapter comparisons passed |
| DATA-002 | P0 | Count distinct directed rows and unique pairs with auditable rejected and overlap records | Fixture tests for exact, reverse, overlap and unresolved inputs, generated reports | Source and production counts reconciled, unresolved report generated |
| DATA-003 | P0 | Record public terms and attribution for every shipped source and asset | Manifest validation and public Sources page checks | Bible edition notice and reference attribution manifest present |
| THEO-001 | P0 | Cite supporting evidence for each editorial claim and record actual review status | Editorial ledger and publish-gate validation | Policy drafted |
| THEO-002 | P0 | Research at least 100 candidates with documented evidence and limits | Candidate register count and sampled review | Planned |
| SRCH-001 | P0 | Accept aliases and passage ranges, keyword and exact phrase search, themes, categories, descriptions and local notes | Parser and index tests plus search-to-reader browser cases | Planned |
| PERS-001 | P0 | Support bookmarks, favourites, notes, highlights, recent history, saved links and progress without transmission | Storage unit tests, network assertions and bookmark reopen case | Planned |
| PERS-002 | P0 | Export and restore versioned local data and disclose storage loss risk | Import/export round-trip, malformed file and collision tests | Planned |
| ACC-001 | P0 | Target WCAG 2.2 AA for keyboard, touch, contrast, screen-reader semantics, reflow and motion | Keyboard-only reference journey, automated scans and manual assistive-technology review | Desktop keyboard and mobile axe in all three themes passed, manual screen-reader review pending |
| HOST-001 | P0 | Free public HTTPS on GitHub Pages with repository-prefix direct links and refresh | Actions and production smoke test | Official limits verified, deployment planned |
| HOST-002 | P0 | No backend, account, paid API, runtime AI or runtime credentials | Deploy and network audit | Proposed |
| PERF-001 | P0 | Deploy under 200 MB and keep initial app download under 1 MB with lazy content | CI sizes plus throttled mobile load/search reports | Endpoint prototype measured, site planned |
| TEST-001 | P0 | Gate release on unit, integration and desktop/mobile end-to-end regression tests | CI run and requirements traceability review | Planned |
| OFF-001 | P2 | Explore offline reading after core release | Separate milestone assessment | Deferred |
