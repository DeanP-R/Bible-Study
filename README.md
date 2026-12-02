# Catholic Bible Study

A free, reading-first Catholic Bible. The reader includes all 73 books and 1,328 chapters of the World English Bible Catholic edition. The Study sidebar follows visible verses, quotes related passages from the validated Bible, and lets readers return to their original reading position. See the [contextual study review](docs/CONTEXTUAL_STUDY.md).

The reader passed its critical browser checks. The [Milestone 2 report](docs/MILESTONE_2.md) documents reader verification, and the [Milestone 3 report](docs/MILESTONE_3.md) documents the reference import and coverage. See the [Milestone 4 report](docs/MILESTONE_4.md) for the interactive reader, screenshots and measurements. See the [source register](SOURCES.md), [requirements](REQUIREMENTS.md) and [roadmap](ROADMAP.md).

## Run locally on Ubuntu

Use Python 3.10+, Node.js 22.12+ and npm. Place the exact pinned [publisher USFM ZIP](https://ebible.org/Scriptures/eng-web-c_usfm.zip) at `data/raw/eng-web-c_usfm.zip`. The accepted SHA-256 and release date are in the [source pin](content/sources/eng-web-c.json). The publisher URL is updated in place. Use a retained copy of the pinned release if the download has changed.

```sh
npm ci
npm run dev
```

Open the Local URL printed by Vite. The startup command verifies the source pin and generates reading assets. Chapter URLs such as `#/read/eng-web-c/JHN/3/14-15` can be shared. Reading location and preferences reside in browser-local storage.

## Verify and build

```sh
npm test
npm run build
npm run verify:data
npm run test:integration
npm run test:browser
```

For interactive study and the full browser suite, place the pinned OpenBible ZIP in `data/raw/openbible-2026-09-21.zip` and run `npm run data:references` before starting Vite or building. The Bible reader works with the WEBC ZIP alone. Set `READER_ONLY=1` for the browser regression suite without reference assets.

The browser suite uses system Chrome or Chromium. Set `CHROME_BIN` to its executable if needed. It serves the production build under a GitHub Pages-style project path and captures desktop and mobile PNGs in `artifacts/`. Both the browser and a loopback listening socket are needed for this suite.

The build writes `dist/`, the static site directory for GitHub Pages. Vite uses relative asset paths and the reader uses fragment routes, so a passage URL can be refreshed beneath a repository prefix. Use `npm run preview` to serve the build locally. The [GitHub Pages runbook](docs/PAGES_DEPLOYMENT.md) covers workflow publication, pinned build inputs and live verification.

For the initial cross-reference audit, run `python3 docs/research/measure_openbible.py /path/to/archive.zip` with the [pinned OpenBible ZIP](DATA_VALIDATION.md).
