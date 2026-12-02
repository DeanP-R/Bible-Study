# Catholic Bible Study

A free, reading-first Catholic Bible with passage connections that let readers explore how the Testaments illuminate one another and then return to their place.

Milestone 0 is conditionally approved. [Milestone 1](docs/MILESTONE_1.md) has validated the complete WEBC archive and awaits owner review. Start with the [feasibility report](docs/MILESTONE_0.md), [source register](SOURCES.md), [requirements](REQUIREMENTS.md) and [roadmap](ROADMAP.md). This initial repository contains research, design, an ingestion checkpoint and a reproducible dataset audit. The reader, screenshots and deployment are planned in subsequent milestones.

## Reproduce the audit

Use Python 3.10 or later and the checksum-pinned OpenBible ZIP described in [Data validation](DATA_VALIDATION.md). Run `python3 docs/research/measure_openbible.py /path/to/archive.zip`. Compare its output with the checked-in report. No package installation is required.

The planned deployment uses GitHub Actions and GitHub Pages from a public repository. See the [architecture](ARCHITECTURE.md) for project-path routing, deployment and performance budgets. Original code is proposed for MIT licensing. Scripture, datasets, original commentary and assets will carry their own terms in the public attribution page.
