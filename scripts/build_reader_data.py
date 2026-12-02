"""Project the pinned, validated USFM into chapter-level reading blocks."""
import argparse
import gzip
import json
from pathlib import Path
import re
import shutil
import tempfile

from scripts.import_bible import BOOKS, ROOT, SOURCE, build, encode, read_archive, validate_source


def after_marker(raw):
    return raw[1:] if raw.startswith((" ", "\t")) else raw


def project(events):
    blocks = []
    current = None
    note = None

    def block(style):
        result = [style, []]
        blocks.append(result)
        return result[1]

    def append(text):
        if not text:
            return
        if current and isinstance(current[-1], str):
            current[-1] += text
        else:
            current.append(text)

    for event in events:
        kind, marker, raw = (event[key] for key in ("kind", "marker", "raw"))
        if kind == "chapter":
            continue
        if current is None or kind in {"heading", "layout"}:
            current = block(marker if kind in {"heading", "layout"} else "p")
        if kind == "verse":
            if blocks[-1][0] in {"d", "sp", "cl", "cp"} or blocks[-1][0].startswith(("s", "ms")):
                current = block("p")
            current.append(["v", event["label"]])
            append(re.match(r"\s+\S+[ \t\r\n](.*)", raw, re.S)[1])
        elif kind == "note":
            if marker in {"f", "fe", "ef", "x", "ex"}:
                note = [marker, ""]
                current.append(note)
            else:
                fragment = raw if marker.endswith("*") else after_marker(raw)
                if marker.lstrip("+") == "w":
                    fragment = fragment.split("|", 1)[0]
                note[1] += fragment
        elif kind == "note_end":
            note = None
            append(raw)
        elif kind == "verse_metadata":
            if marker.endswith("*"):
                append(raw)
        else:
            fragment = raw if marker.endswith("*") else after_marker(raw)
            if marker.lstrip("+") == "w":
                fragment = fragment.split("|", 1)[0]
            append(fragment)
    return blocks


def prepare(archive, output):
    source = json.loads(SOURCE.read_text(encoding="utf-8"))
    inventory = json.loads(SOURCE.with_name("eng-web-c-inventory.json").read_text(encoding="utf-8"))
    data = archive.read_bytes()
    validate_source(data, source)
    books = read_archive(data)
    baseline = build(books, source, inventory)
    manifest = json.loads(baseline["manifest.json"])
    for index, book in enumerate(manifest["books"]):
        book["testament"] = "OT" if index < 46 else "NT"
    manifest["schema_version"] = 2
    assets = {"manifest.json": encode(manifest)}
    baseline_bytes = dict.fromkeys(("raw_payload_json", "duplicated_text_json", "event_metadata_and_json"), 0)
    lexical_annotation_bytes = 0
    reading_bytes = dict.fromkeys(("scripture_text_utf8", "notes_text_utf8", "headings_text_utf8",
                                  "block_and_json_overhead"), 0)
    for code in BOOKS:
        for chapter in books[code]["chapters"]:
            number = chapter["chapter"]
            name = f"{code}/{number}.json"
            events = chapter["events"]
            blocks = project(events)
            labels = [segment[1] for _, segments in blocks for segment in segments
                      if isinstance(segment, list) and segment[0] == "v"]
            if labels != inventory[code][number - 1]:
                raise ValueError(f"Verse labels lost in {name}")
            assets[name] = encode(blocks)
            raw_bytes = sum(len(encode(e["raw"])) - 1 for e in events)
            text_bytes = sum(len(encode(e["text"])) - 1 for e in events if "text" in e)
            lexical_annotation_bytes += sum(
                len(e["raw"].split("|", 1)[1].encode()) + 1
                for e in events if e["marker"].lstrip("+") == "w" and "|" in e["raw"]
            )
            baseline_bytes["raw_payload_json"] += raw_bytes
            baseline_bytes["duplicated_text_json"] += text_bytes
            baseline_bytes["event_metadata_and_json"] += len(baseline[name]) - raw_bytes - text_bytes
            sizes = dict.fromkeys(("scripture_text_utf8", "notes_text_utf8", "headings_text_utf8"), 0)
            for style, segments in blocks:
                for segment in segments:
                    if isinstance(segment, str):
                        target = "headings_text_utf8" if style.startswith(("s", "ms")) or style in {"cl", "cp"} else "scripture_text_utf8"
                        sizes[target] += len(segment.encode())
                    elif segment[0] != "v":
                        sizes["notes_text_utf8"] += len(segment[1].encode())
            for key, size in sizes.items():
                reading_bytes[key] += size
            reading_bytes["block_and_json_overhead"] += len(assets[name]) - sum(sizes.values())
    output.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(dir=output.parent) as directory:
        stage = Path(directory) / "edition"
        for name, payload in assets.items():
            path = stage / name
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_bytes(payload)
        if output.exists():
            shutil.rmtree(output)
        stage.rename(output)
    sizes = [len(value) for name, value in assets.items() if name != "manifest.json"]
    print(json.dumps({
        "baseline_bytes": sum(map(len, baseline.values())),
        "baseline_chapter_parts": baseline_bytes,
        "lexical_word_attributes_utf8_subset": lexical_annotation_bytes,
        "baseline_metadata_bytes": len(baseline["manifest.json"]),
        "excluded_validation_bytes": len(baseline["validation.json"]),
        "reader_bytes": sum(map(len, assets.values())),
        "reader_chapter_parts": reading_bytes,
        "reader_metadata_bytes": len(assets["manifest.json"]),
        "chapter_count": len(sizes), "mean_chapter_bytes": sum(sizes) / len(sizes),
        "max_chapter_bytes": max(sizes),
        "genesis_1_bytes": len(assets["GEN/1.json"]),
        "genesis_1_gzip_bytes": len(gzip.compress(assets["GEN/1.json"], mtime=0)),
    }, indent=2))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("archive", nargs="?", type=Path, default=ROOT / "data/raw/eng-web-c_usfm.zip")
    args = parser.parse_args()
    prepare(args.archive, ROOT / "reader-public/bible/eng-web-c")
