# Data validation

## Measured snapshot

OpenBible publisher URL is [the ZIP](https://a.openbible.info/data/cross-references.zip). Direct shell retrieval in the research environment failed DNS and the web reader did not return the ZIP. The full byte-identical payload relative to [the mirror's recorded publisher checksum](https://github.com/trekhleb/bible-cross-references/blob/main/data/sources.json) was retrieved through the GitHub connector from [the mirror blob](https://github.com/trekhleb/bible-cross-references/blob/main/data/raw/openbible-cross-references.zip) (Git blob 6b8d5d37c6837164a7c24d4e884bef872073dcd7). Direct verification against a fresh publisher download remains pending.

```sh
sha256sum /path/to/archive.zip
python3 docs/research/measure_openbible.py /path/to/archive.zip
```

Expected SHA-256 is `83e9db0a08054ed99848531512729f0190dbbac85416f408f2362b5dc36d421d`. The [JSON report](docs/research/openbible-2026-09-21.json) audits reference syntax and endpoint equality in source order. Counts use unordered pairs and preserve full range boundaries. A reverse duplicate is a second direction after same-direction repeats have been excluded. Coverage counts each unordered pair once for each book it touches. Testament classifications include the books traversed by cross-book ranges. The size prototype serializes both integer-triple boundaries for each endpoint, without records, provenance or indexes.

The audit does not verify that numeric locators exist or correspond semantically in WEBC. Invalid or unresolved translation mappings are therefore unmeasured. WEBC primary archive retrieval from shell failed DNS, so no local text checksum or edition-wide verse and chapter inventory was produced. The feasibility report records actual publisher samples and distinguishes publisher file listings from local measurements.

## Milestone 1 and 3 pipeline

1. Fetch approved immutable inputs where available and record hashes, editions, licences and provenance. On upstream drift, fail and review the diff before changing the pin.
2. Parse USFM and inventory represented and unknown markers. Compare main text, punctuation, author-supplied verse labels, note boundaries, headings and poetry against source. Re-run on identical inputs and compare output hashes. Verify all 73 books against an explicit edition manifest with chapter counts and addition fixtures, including Esther A–F, Daniel 3/13/14 and Baruch 6.
3. Map source coordinates into a fixed project versification using versioned rules and exact fixture excerpts. Validate both boundaries and the passages between them. Distinguish missing, ambiguous, out of canon, malformed and semantically shifted coordinates in an auditable reject report. Check the target edition separately for missing translations. Treat verse suffixes, bridges and superscriptions as explicit edition labels.
4. Deduplicate only normalised equal passage pairs, retain each source locator, original direction, vote and mapping version, count exact and reversed inputs separately, and report overlaps without merging based solely on overlap. Distinguish similar pairs whose intended endpoints differ.
5. Generate chapter indexes for both endpoints and verify every index round-trips to the same relationship. Require citation records and acceptable rights for all released assets. Keep unvalidated rows out of deployed assets and explicitly recorded in validation output.
6. Emit JSON and readable summaries with raw, imported, unique, exact, reverse, invalid, unresolved, cross-testament, OT/NT internal, deuterocanonical/additions, explanation, review, unclassified and book coverage counts. Fail CI on canon loss, text mismatch, provenance gaps, invalid deployed pointers, duplicate deployed pairs or unlicensed assets.

## Milestone 1 status

The [Milestone 1 checkpoint](docs/MILESTONE_1.md) documents manual acquisition and the current chapter event format, fixtures and unresolved edition comparisons. The source manifest now pins the verified official archive. The separate asset verifier checks signed member hashes and reconstructs each serialized chapter against the original USFM.

## Production reading assets

`npm run data:build` creates the compact Vite public directory from the pinned input. `npm run verify:data` independently checks all visible Scripture text, number labels, paragraph and poetry marker order, and translator note anchors against the publisher archive. The complete lossless export is useful for forensic comparison and remains outside the production build. See the [Milestone 2 measurements](docs/research/reader-build-measurements.json).

## OpenBible to WEBC

The versioned importer checks the pinned source, reconciles directional and relationship totals, validates both endpoint indexes against the unique records and retains unresolved rows outside the deployed assets. The [Milestone 3 report](docs/MILESTONE_3.md) documents explicit numbering rules and conservative holds. Run `npm run data:references`, then `npm run build` and `npm run report:references` for artifact sizes and full book and chapter coverage.

## Portable CI inputs

Pages CI stages the [tracked snapshots](data/snapshots/README.md) in the existing raw-input directory. The WEBC subset contains the 73 exact canonical USFM members. It has its own pinned size and SHA-256 alongside the original signed archive metadata. Either pin validates this edition. OpenBible uses the existing exact snapshot. Corpus identity, chapter and verse inventory, Scripture integrity, and reference integrity checks run before the deployment artifact is uploaded.
