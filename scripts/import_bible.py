"""Validate a pinned WEBC USFM archive and write deterministic chapter assets."""
import argparse
from datetime import date
from hashlib import sha256
import io
import json
from pathlib import Path
import re
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "content/sources/eng-web-c.json"
BOOKS = tuple("""
GEN EXO LEV NUM DEU JOS JDG RUT 1SA 2SA 1KI 2KI 1CH 2CH EZR NEH TOB JDT
EST 1MA 2MA JOB PSA PRO ECC SNG WIS SIR ISA JER LAM BAR EZK DAN HOS JOL AMO
OBA JON MIC NAM HAB ZEP HAG ZEC MAL MAT MRK LUK JHN ACT ROM 1CO 2CO GAL EPH PHP
COL 1TH 2TH 1TI 2TI TIT PHM HEB JAS 1PE 2PE 1JN 2JN 3JN JUD REV
""".split())
ALIASES = {"ESG": "EST", "DAG": "DAN"}
NON_SCRIPTURE = {"FRT", "INT", "BAK", "GLO", "CNC", "TDX", "NDX", "OTH"}
MARKER = re.compile(r"\\(\+?[a-z][a-z0-9-]*\*?|\*)")
VERSE = re.compile(r"([1-9][0-9]*)([a-z]?)(?:-([1-9][0-9]*)([a-z]?))?")
LAYOUT = set("p m po pr cls pmo pm pmc pmr pi mi nb pc ph b q qr qc qa qm qd lh li lf tr".split())
HEADINGS = set("s ms mr sr r d sp sd cl cp".split())
INLINE = set("add bk dc k nd ord pn png qt sig sl tl wj em bd it bdit no sc sup rb pro w wa wg wh lik liv qs".split())
AUXILIARY = set("ca va vp".split())
NOTE_START = {"f", "fe", "ef", "x", "ex"}
NOTE_FIELDS = set("fr fk fq fqa fl fw fp ft fdc fv fm xo xop xk xq xt xta xot xnt xdc ref".split())


def require(condition, message):
    if not condition:
        raise ValueError(message)


def verse_bounds(label):
    match = VERSE.fullmatch(label)
    require(match, f"Invalid verse label {label!r}")
    first, suffix, last, last_suffix = match.groups()
    start = (int(first), suffix)
    end = (int(last), last_suffix) if last else start
    require(start <= end, f"Reversed verse bridge {label!r}")
    return start, end


def split_tokens(raw):
    matches = list(MARKER.finditer(raw))
    require(matches and not raw[:matches[0].start()].strip(), "Unexpected USFM preamble")
    for index, match in enumerate(matches):
        end = matches[index + 1].start() if index + 1 < len(matches) else len(raw)
        yield match.group(1), raw[match.end():end]


def event(kind, marker, raw):
    result = {"kind": kind, "marker": marker, "raw": raw}
    if kind in {"layout", "inline", "note_end"}:
        # Payload after a closing note marker belongs to the surrounding text.
        result["text"] = raw.split("|", 1)[0] if marker.lstrip("+") == "w" else raw
    return result


def parse_book(raw):
    tokens = list(split_tokens(raw))
    require(tokens[0][0] == "id" and tokens[0][1].split(), "USFM member must start with id")
    source_book = tokens[0][1].split()[0]
    book = ALIASES.get(source_book, source_book)
    if source_book in NON_SCRIPTURE:
        return None
    require(book in BOOKS, f"Unexpected book {source_book}")
    require(book not in ALIASES.values() or source_book in ALIASES,
            f"Expected Greek WEBC book for {book}, got {source_book}")
    metadata = []
    chapters = []
    note = None
    previous = (0, "")
    for marker, payload in tokens:
        if marker == "c":
            require(note is None, f"Unclosed note before {book} chapter")
            fields = payload.split()
            require(fields == [str(len(chapters) + 1)], f"Invalid chapter in {book}: {payload!r}")
            chapters.append({"chapter": int(fields[0]), "events": [event("chapter", marker, payload)]})
            previous = (0, "")
            continue
        if not chapters:
            metadata.append(event("front_matter", marker, payload))
            continue
        events = chapters[-1]["events"]
        base = marker.lstrip("+").rstrip("*")
        family = base.rstrip("0123456789")
        if note:
            require(base != "v", f"Unclosed note before verse in {book}")
            if marker == note + "*":
                note = None
                kind = "note_end"
            else:
                require(base in NOTE_FIELDS | INLINE or marker == "*",
                        f"Unexpected note marker {marker} in {book}")
                kind = "note"
        elif marker in NOTE_START:
            note = marker
            kind = "note"
        elif marker == "v":
            match = re.match(r"\s+(\S+)([ \t\r\n]+)(.*)", payload, re.S)
            require(match, f"Malformed verse in {book}")
            label = match[1]
            start, end = verse_bounds(label)
            require(start > previous, f"Duplicate or overlapping verse in {book}: {label}")
            previous = end
            events.append(dict(event("verse", marker, payload), label=label, text=match[3]))
            continue
        elif family in LAYOUT:
            kind = "layout"
        elif family in HEADINGS:
            kind = "heading"
        elif base in INLINE:
            kind = "inline"
        elif base in AUXILIARY:
            kind = "verse_metadata"
        else:
            raise ValueError(f"Unsupported marker {marker!r} in {book} {len(chapters)}")
        events.append(event(kind, marker, payload))
    require(note is None, f"Unclosed note at end of {book}")
    require(chapters, f"No chapters in {book}")
    for chapter in chapters:
        require(any(item["kind"] == "verse" for item in chapter["events"]),
                f"No verse text in {book} {chapter['chapter']}")
    rendered = metadata + [item for chapter in chapters for item in chapter["events"]]
    reconstructed = "".join("\\" + item["marker"] + item["raw"] for item in rendered)
    require(reconstructed == raw[raw.index("\\"):], f"USFM round trip failed for {book}")
    return book, {"source_book": source_book, "front_matter": metadata, "chapters": chapters}


def read_archive(data):
    books = {}
    with ZipFile(io.BytesIO(data)) as archive:
        for member in sorted(archive.namelist()):
            if Path(member).suffix.lower() not in {".usfm", ".sfm"}:
                continue
            parsed = parse_book(archive.read(member).decode("utf-8-sig"))
            if parsed:
                code, book = parsed
                require(code not in books, f"Duplicate canonical book {code}")
                books[code] = book
    require(set(books) == set(BOOKS), f"Missing canonical books: {sorted(set(BOOKS) - books.keys())}")
    return books


def inventory(books):
    return {
        code: [[event["label"] for event in chapter["events"] if event["kind"] == "verse"]
               for chapter in books[code]["chapters"]]
        for code in BOOKS
    }


def check_additions(books):
    # Chapter boundaries follow the edition, including unnumbered text in Greek Esther.
    additions = {"EST": (1, 3, 4, 5, 8, 10), "BAR": (6,), "DAN": (3, 13, 14)}
    for code, chapters in additions.items():
        require(len(books[code]["chapters"]) == max(chapters), f"Unexpected {code} chapter count")
    witnesses = {
        ("EST", 1): ("saw a vision",),
        ("EST", 3): ("following is the copy of the letter",),
        ("EST", 4): ("he prayed to the lord",),
        ("EST", 5): ("having passed through all the doors",),
        ("EST", 8): ("copy of the letter",),
        ("EST", 10): ("i remember the dream",),
        ("BAR", 6): ("copy of a letter",),
        ("DAN", 3): ("azarias stood", "all you works of the lord"),
        ("DAN", 13): ("susanna",),
        ("DAN", 14): ("a great dragon", "bel"),
    }
    for (code, number), phrases in witnesses.items():
        events = books[code]["chapters"][number - 1]["events"]
        scripture = " ".join("".join(item.get("text", "") for item in events).casefold().split())
        for phrase in phrases:
            require(phrase in scripture, f"Missing addition witness {code} {number}: {phrase}")
    return additions


def encode(value):
    return (json.dumps(value, ensure_ascii=False, separators=(",", ":")) + "\n").encode()


def build(books, source, expected_inventory):
    additions = check_additions(books)
    require(inventory(books) == expected_inventory, "Chapter or verse inventory differs from reviewed lock")
    assets = {}
    manifest = []
    for code in BOOKS:
        book = books[code]
        for chapter, labels in zip(book["chapters"], expected_inventory[code], strict=True):
            assets[f"{code}/{chapter['chapter']}.json"] = encode(dict(chapter, book=code))
        names = {item["marker"]: item["raw"].strip() for item in book["front_matter"]
                 if item["marker"] in {"h", "toc1", "toc2", "toc3"}}
        manifest.append({"book": code, "source_book": book["source_book"], "names": names,
                         "chapter_count": len(book["chapters"]),
                         "verse_labels": sum(map(len, expected_inventory[code]))})
    chapter_sizes = [len(data) for data in assets.values()]
    assets["manifest.json"] = encode({"schema_version": 1, "source": source, "books": manifest})
    report = {"chapter_assets": len(chapter_sizes), "chapter_bytes": sum(chapter_sizes),
              "maximum_chapter_bytes": max(chapter_sizes),
              "average_chapter_bytes": sum(chapter_sizes) / len(chapter_sizes),
              "metadata_bytes": len(assets["manifest.json"]),
              "source_bytes": source["archive_bytes"],
              "verse_labels": sum(book["verse_labels"] for book in manifest),
              "books": manifest, "addition_chapters": additions}
    assets["validation.json"] = encode(report)
    return assets


def validate_source(data, source):
    for key in ("id", "source_url", "terms_url", "licence", "publisher", "attribution",
                "redistribution", "source_version", "retrieved_on", "archive_bytes", "sha256"):
        require(source.get(key), f"Source metadata has no {key}")
    require(source["id"] == "eng-web-c", "Unexpected source edition")
    date.fromisoformat(source["retrieved_on"])
    digest = sha256(data).hexdigest()
    candidates = (source, source.get("ci_snapshot", {}))
    require(any(pin.get("archive_bytes") == len(data) and pin.get("sha256") == digest for pin in candidates),
            "Archive size or SHA-256 differs from the source pins")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("archive", type=Path)
    parser.add_argument("--source", type=Path, default=SOURCE)
    mode = parser.add_mutually_exclusive_group(required=True)
    mode.add_argument("--inventory-candidate", action="store_true")
    mode.add_argument("--output", type=Path, help="New directory for one validated edition")
    parser.add_argument("--inventory", type=Path, help="Independently reviewed chapter/verse inventory JSON")
    args = parser.parse_args()
    data = args.archive.read_bytes()
    books = read_archive(data)
    if args.inventory_candidate:
        check_additions(books)
        print(json.dumps(inventory(books), ensure_ascii=False, indent=2))
        return
    require(args.inventory, "--output requires a reviewed --inventory")
    source = json.loads(args.source.read_text(encoding="utf-8"))
    validate_source(data, source)
    assets = build(books, source, json.loads(args.inventory.read_text(encoding="utf-8")))
    require(not args.output.exists(), "Output directory must not exist")
    args.output.mkdir(parents=True)
    for name, payload in assets.items():
        destination = args.output / name
        destination.parent.mkdir(parents=True, exist_ok=True)
        destination.write_bytes(payload)
    print(json.dumps({"source_bytes": len(data), "output_bytes": sum(map(len, assets.values()))}))


if __name__ == "__main__":
    main()
