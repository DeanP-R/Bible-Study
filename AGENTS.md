# Development guidance

Work in the current roadmap milestone. Milestones 2 and 3 are approved and Milestone 4 is authorised. Milestone 4 feature work is paused until the GitHub Pages deployment is verified on the public URL. Preserve the Milestone 4 review gate before search or personal-study development. Preserve unrelated changes and create focused descriptive commits. Use [REQUIREMENTS.md](REQUIREMENTS.md) to connect changes with verification.

The application targets free public GitHub Pages and a static browser runtime. Keep personal data on the device. Use typed boundaries between routes, data loaders, editorial records and persistence. Keep raw imports, curated sources and generated output separate. Prefer straightforward code and preserve behaviour through normal reader entry points.

Follow [DATA_VALIDATION.md](DATA_VALIDATION.md) and [SOURCES.md](SOURCES.md). Pin source assets, carry provenance and verify the exact edition and every mapping. Maintain the whole Catholic canon, preserve Scripture text and layout, and record unresolved data. Never infer redistribution permission from public access or from a container repository’s licence. Follow [THEOLOGICAL_EDITORIAL_POLICY.md](THEOLOGICAL_EDITORIAL_POLICY.md) and record real review status and citations.

At Milestone 0, run the audit command from [README.md](README.md), compare the output with the baseline, check local Markdown links and run `git diff --cached --check` before commit. Run `python3 -m unittest discover -s tests -v` for ingestion changes. Once application tooling exists, run its documented type checks, validation, unit tests, integration tests, browser suite and production build as applicable to the changed milestone. Record failures and coverage limits. Check git status after committing.
