# Contextual study reader

The persistent **Books** and **Study** controls open their sidebars independently. On wide displays the reader uses three columns and keeps the study pane beside the text. Narrow displays use a bottom sheet. Reading mode remains available with Study closed. Ordinary Scripture remains selectable.

Study follows the visible verse range after a 180 ms scroll debounce. In **Connections**, source-checked textual notes are offered for the current chapter and moved up when their source verses are visible. Other chapters use a bounded selection of locally indexed relationships. A verse number or diamond pins that verse. **Pin context** locks the current range, and **Follow reading** resumes scroll tracking. **Old Testament**, **New Testament**, and **All references** query the visible or pinned range and group results by their destination. These views expand four cards at a time.

Each card labels the reading locus and the related locus. Its quotation is loaded from the related passage's validated WEBC chapter, starting with two verses where the range permits. Both directions use one underlying relationship ID. Only the supported textual observations receive a specific classification. Imported links remain ordinary cross-references. The explanations are source-checked, AI-assisted textual notes without a human theological review designation.

## Matthew 2 examples

| Reading locus | Destination | Verified relationship ID |
|---|---|---|
| Matthew 2:6 | Micah 5:2 | `ebc5b5676affb2d87d38a09a` |
| Matthew 2:15 | Hosea 11:1 | `7c0fba0bc21ddb94b5cc8723` |
| Matthew 2:18 | Jeremiah 31:15 | `8917e40ebac4878537e36d1e` |

The scripture evidence is linked on each card. The notes cite what Matthew does with the earlier text and distinguish that from the earlier book's own context. [Matthew 2](https://ebible.org/eng-web-c/MAT02.htm) · [Micah 5](https://ebible.org/eng-web-c/MIC05.htm) · [Hosea 11](https://ebible.org/eng-web-c/HOS11.htm) · [Jeremiah 31](https://ebible.org/eng-web-c/JER31.htm)

## Verification and trade-offs

The production browser suite checks automatic discovery, opposite-endpoint Scripture in both directions, scroll order, pinned scope, filtering, independent sidebar controls, reference highlighting and return history, cross-chapter continuation, and the mobile sheet. It captures `artifacts/context-desktop.png`, `context-reverse.png`, and `context-mobile.png`. The Matthew 2:15 → Hosea 11:1 → Matthew jump returned verse 15 to **121.828125 CSS px**, its exact initial viewport offset. The mobile axe check passed. Manual screen-reader review remains release work.

The reading-only startup loaded the Bible manifest and Matthew 2, with zero reference requests. Enabling Study fetched the reference manifest, the Matthew 2 index and three owner shards for the featured records. Fallback Connections considers up to eight matching owner shards per context. The explicit reference views can access all matching records and use bounded batches. The scripture and reference datasets and their historical coverage limits are unchanged.

To verify the actual Pages deployment, use the [Pages runbook](PAGES_DEPLOYMENT.md). The workflow runs the same browser suite against the public URL after deploying. Local verification used the static production build at `/Bible-Study/`. The updated public site has not been independently verified from this workspace.
