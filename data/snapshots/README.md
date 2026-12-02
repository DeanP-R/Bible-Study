# Pinned Pages build inputs

These archives are build inputs. The Pages artifact contains generated reading and reference assets.

| Archive | Provenance and terms |
|---|---|
| `eng-web-c-2026-11-24-usfm.zip` | The 73 canonical USFM members from the eBible.org release dated 2026-11-24, each copied byte for byte. The project's ZIP omits publisher front matter, HTML, CSS, and signature and key packaging. The original archive checksum, publisher signing fingerprint and subset checksum are retained in the [WEBC pin](../../content/sources/eng-web-c.json). The Bible text is public domain. The World English Bible name identifies the unchanged translation. |
| `openbible-2026-09-21.zip` | The complete pinned OpenBible.info archive, unchanged from the approved snapshot. The [source pin](../../content/sources/openbible-2026-09-21.json) records the original download, retained mirror blob and SHA-256. The reference coordinates and vote data are [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). |

Verify a WEBC snapshot update against the signed publisher archive and compare every included USFM member byte for byte. Update the source pin, workflow filename and canon inventory together when the approved edition changes. Review the source register before adding any other licensed material. The reference import checks the snapshot size and digest and includes the attribution, licence link and transformation statement in its generated manifest. [Source register](../../SOURCES.md)
