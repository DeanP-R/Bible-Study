"""Import the pinned OpenBible snapshot into WEBC relationship and lookup shards."""
import argparse
from collections import Counter, defaultdict
import csv
from functools import lru_cache
from hashlib import sha256
import io
import json
from pathlib import Path
import re
import shutil
import tempfile
from time import perf_counter
from zipfile import ZipFile

from scripts.import_bible import BOOKS, ROOT, encode, require

SOURCE_NAMES = """
Gen Exod Lev Num Deut Josh Judg Ruth 1Sam 2Sam 1Kgs 2Kgs 1Chr 2Chr Ezra Neh
Esth Job Ps Prov Eccl Song Isa Jer Lam Ezek Dan Hos Joel Amos Obad Jonah Mic
Nah Hab Zeph Hag Zech Mal Matt Mark Luke John Acts Rom 1Cor 2Cor Gal Eph Phil Col
1Thess 2Thess 1Tim 2Tim Titus Phlm Heb Jas 1Pet 2Pet 1John 2John 3John Jude Rev
""".split()
DEUTEROCANON = {"TOB", "JDT", "WIS", "SIR", "BAR", "1MA", "2MA"}
SOURCE_BOOKS = tuple(book for book in BOOKS if book not in DEUTEROCANON)
BOOK_ALIASES = {alias.casefold(): book for alias, book in zip(SOURCE_NAMES, SOURCE_BOOKS, strict=True)}
BOOK_ALIASES.update({book.casefold(): book for book in SOURCE_BOOKS})
SOURCE_ORDER = {book: index for index, book in enumerate(SOURCE_BOOKS)}
TARGET_ORDER = {book: index for index, book in enumerate(BOOKS)}
POINT = re.compile(r"([1-3]?[A-Za-z]+)\.([1-9][0-9]*)\.(0|[1-9][0-9]*)([a-z]?)", re.I)
HEADER = ["From Verse", "To Verse", "Votes", "#www.openbible.info CC-BY 2026-09-21"]
META = ROOT / "content/sources"
# Main-text gaps found in the pinned reader assets. Romans 16:25 is handled
# by the doxology relocation rule before this check.
NOTE_ONLY = {("ACT", 8, 37), ("ACT", 15, 34), ("ACT", 24, 7), ("LUK", 17, 36)}


class Unresolved(ValueError):
    """Valid-looking source coordinate that needs a versification decision."""


def parse(value):
    points = []
    for term in value.split("-"):
        match = POINT.fullmatch(term)
        if not match:
            raise ValueError("malformed-coordinate")
        book, chapter, verse, suffix = match.groups()
        code = BOOK_ALIASES.get(book.casefold())
        if code is None:
            raise ValueError("unknown-source-book")
        points.append((code, int(chapter), int(verse), suffix.lower()))
    if len(points) > 2 or (SOURCE_ORDER[points[0][0]], *points[0][1:]) > (
            SOURCE_ORDER[points[-1][0]], *points[-1][1:]):
        raise ValueError("invalid-range-order")
    return points[0], points[-1]


class Mapper:
    def __init__(self, counts, edition):
        self.counts = counts
        self.edition = edition
        self.identity = {
            (book, chapter)
            for book, maxima in counts.items()
            for chapter, count in enumerate(maxima, 1)
            if chapter <= len(edition[book])
            and edition[book][chapter - 1] == [str(v) for v in range(1, count + 1)]
        }

    def source_point(self, point):
        book, chapter, verse, suffix = point
        if suffix or verse == 0:
            raise Unresolved("alternate-source-label")
        if chapter > len(self.counts[book]) or verse > self.counts[book][chapter - 1]:
            raise Unresolved("outside-source-versification")
        return book, chapter, verse

    def map_verse(self, book, chapter, verse):
        if book == "EST":
            raise Unresolved("greek-esther-alignment")
        if book == "DAN":
            if chapter != 3:
                raise Unresolved("greek-daniel-alignment")
            result = (book, chapter, verse if verse < 24 else verse + 67)
        elif book == "ROM" and chapter in {14, 16}:
            result = (book, 14, verse - 1) if chapter == 16 and verse >= 25 else (book, chapter, verse)
        elif (book, chapter) in self.identity:
            result = (book, chapter, verse)
        else:
            raise Unresolved("chapter-shape-requires-alignment")
        if result in NOTE_ONLY:
            raise Unresolved("note-only-in-target")
        target_book, target_chapter, target_verse = result
        if str(target_verse) not in self.edition[target_book][target_chapter - 1]:
            raise Unresolved("missing-target-label")
        return result

    def contiguous(self, previous, current):
        book, chapter, verse = previous
        return current == (book, chapter, verse + 1) or (
            current == (book, chapter + 1, 1) and self.edition[book][chapter - 1][-1] == str(verse)
        )

    @lru_cache(maxsize=200_000)
    def map_passage(self, span):
        first, last = map(self.source_point, span)
        book, start_chapter, start_verse = first
        if book != last[0]:
            raise Unresolved("cross-book-range")
        ranges = []
        for chapter in range(start_chapter, last[1] + 1):
            lo = start_verse if chapter == start_chapter else 1
            hi = last[2] if chapter == last[1] else self.counts[book][chapter - 1]
            for verse in range(lo, hi + 1):
                point = self.map_verse(book, chapter, verse)
                if ranges and self.contiguous(ranges[-1][1], point):
                    ranges[-1][1] = point
                else:
                    ranges.append([point, point])
        return tuple(sorted(tuple(item) for item in ranges))


def order_key(passage):
    return tuple((TARGET_ORDER[a[0]], *a[1:], *b[1:]) for a, b in passage)


def ingest(rows, mapper, rejects):
    pairs = {}
    stats = Counter()
    for line, row in enumerate(rows, 2):
        stats["original_directional_rows"] += 1
        try:
            left, right, raw_votes = row
            votes = int(raw_votes)
            a, b = parse(left), parse(right)
            stats["parsed_rows"] += 1
        except ValueError as error:
            stats["invalid_rows"] += 1
            rejects.writerow((line, *row, "invalid", str(error)))
            continue
        try:
            start, target = mapper.map_passage(a), mapper.map_passage(b)
            if start == target:
                raise Unresolved("self-relationship-after-mapping")
        except Unresolved as error:
            stats["unresolved_rows"] += 1
            stats["reason:" + str(error)] += 1
            rejects.writerow((line, left, right, votes, "unresolved", str(error)))
            continue
        stats["mapped_directional_rows"] += 1
        reverse = int(order_key(start) > order_key(target))
        key = (target, start) if reverse else (start, target)
        prior = pairs.setdefault(key, [])
        if any(evidence[1] == reverse for evidence in prior):
            stats["exact_duplicate_rows"] += 1
        elif prior:
            stats["reverse_duplicate_rows"] += 1
        prior.append((line, reverse, left, right, votes))
    return pairs, stats


def chapter_windows(passage, edition):
    for (book, start_chapter, start), (_, end_chapter, end) in passage:
        for chapter in range(start_chapter, end_chapter + 1):
            yield (f"{book}/{chapter}", start if chapter == start_chapter else 1,
                   end if chapter == end_chapter else int(edition[book][chapter - 1][-1]))


def lookup(index, start=1, end=None, cross_testament_only=False):
    """Return matching pointers for either side, once per relationship per query."""
    seen = set()
    for owner, offset, low, high, side, cross in index:
        if low <= (end if end is not None else start) and high >= start and (cross or not cross_testament_only):
            pointer = (owner, offset)
            if pointer not in seen:
                seen.add(pointer)
                yield pointer


def shards(pairs, edition):
    records = defaultdict(list)
    index = defaultdict(list)
    book_coverage = Counter()
    chapter_coverage = Counter()
    totals = Counter()
    for a, b in sorted(pairs, key=lambda pair: tuple(map(order_key, pair))):
        book_a, chapter_a, _ = a[0][0]
        book_b = b[0][0][0]
        ot_a, ot_b = TARGET_ORDER[book_a] < 46, TARGET_ORDER[book_b] < 46
        cross = int(ot_a != ot_b)
        totals["cross_testament" if cross else "ot_internal" if ot_a else "nt_internal"] += 1
        if book_a in DEUTEROCANON or book_b in DEUTEROCANON:
            totals["deuterocanonical"] += 1
        owner = f"{book_a}/{chapter_a}"
        offset = len(records[owner])
        identifier = sha256(encode([a, b])).hexdigest()[:24]
        records[owner].append([identifier, a, b, pairs[(a, b)]])
        touched = set()
        for side, endpoint in enumerate((a, b)):
            for chapter, low, high in chapter_windows(endpoint, edition):
                index[chapter].append((owner, offset, low, high, side, cross))
                touched.add(chapter)
        chapter_coverage.update(touched)
        book_coverage.update({chapter.split("/")[0] for chapter in touched})
    return records, index, totals, book_coverage, chapter_coverage


def validate_shards(records, indexes, edition):
    seen = set()
    expected_windows = 0
    for owner, rows in records.items():
        for offset, (identifier, a, b, evidence) in enumerate(rows):
            require(identifier not in seen and evidence, "Duplicate ID or missing provenance")
            seen.add(identifier)
            expected_windows += sum(1 for endpoint in (a, b) for _ in chapter_windows(endpoint, edition))
    require(sum(map(len, indexes.values())) == expected_windows, "Missing or extra index entries")
    unique = set()
    for chapter, entries in indexes.items():
        for owner, offset, low, high, side, cross in entries:
            identifier, a, b, _ = records[owner][offset]
            require((chapter, low, high) in chapter_windows((a, b)[side], edition), "Broken index window")
            require((chapter, identifier, low, high, side) not in unique, "Duplicate index window")
            unique.add((chapter, identifier, low, high, side))
            require(cross == ((TARGET_ORDER[a[0][0][0]] < 46) != (TARGET_ORDER[b[0][0][0]] < 46)),
                    "Incorrect testament filter")


def build(archive, output, reports):
    source = json.loads((META / "openbible-2026-09-21.json").read_text())
    counts = json.loads((META / "kjv-chapter-counts.json").read_text())["counts"]
    edition = json.loads((META / "eng-web-c-inventory.json").read_text())
    payload = archive.read_bytes()
    require(len(payload) == source["archive_bytes"] and sha256(payload).hexdigest() == source["sha256"],
            "OpenBible archive differs from the approved snapshot")
    mapper = Mapper(dict(zip(SOURCE_BOOKS, counts, strict=True)), edition)
    output.parent.mkdir(parents=True, exist_ok=True)
    reports.mkdir(parents=True, exist_ok=True)
    with ZipFile(io.BytesIO(payload)) as zip_file, zip_file.open("cross_references.txt") as member:
        rows = csv.reader(io.TextIOWrapper(member, encoding="utf-8-sig"), delimiter="\t")
        require(next(rows) == HEADER, "Unexpected OpenBible header")
        with (reports / "rejected.tsv").open("w", encoding="utf-8", newline="") as reject_file:
            rejects = csv.writer(reject_file, delimiter="\t")
            rejects.writerow(("line", "source_from", "source_to", "votes", "status", "reason"))
            pairs, stats = ingest(rows, mapper, rejects)
    require(stats["original_directional_rows"] == 344_799, "OpenBible source row count changed")
    require(stats["original_directional_rows"] == stats["mapped_directional_rows"]
            + stats["invalid_rows"] + stats["unresolved_rows"], "Row reconciliation failure")
    require(len(pairs) == stats["mapped_directional_rows"] - stats["exact_duplicate_rows"]
            - stats["reverse_duplicate_rows"], "Deduplication reconciliation failure")
    records, index, totals, books, chapters = shards(pairs, edition)
    validate_shards(records, index, edition)
    report = {
        **{key: stats[key] for key in ("original_directional_rows", "parsed_rows", "mapped_directional_rows",
                                      "invalid_rows", "unresolved_rows", "exact_duplicate_rows", "reverse_duplicate_rows")},
        "unique_deployed_relationships": len(pairs),
        "source_unique_passage_pairs": 314_921,
        "source_cross_testament_pairs": 69_292,
        "source_book_coverage": 66,
        **{key: totals[key] for key in ("cross_testament", "ot_internal", "nt_internal", "deuterocanonical")},
        "unresolved_reasons": {key[7:]: value for key, value in sorted(stats.items()) if key.startswith("reason:")},
        "coverage_by_book": {book: books[book] for book in BOOKS},
        "coverage_by_chapter": {f"{book}/{chap}": chapters[f"{book}/{chap}"]
                                for book in BOOKS for chap in range(1, len(edition[book]) + 1)},
        "unclassified_relationships": len(pairs),
    }
    metrics = Counter()
    largest = (0, "")
    with tempfile.TemporaryDirectory(dir=output.parent) as directory:
        stage = Path(directory) / "edition"
        stage.mkdir()
        for group, values in (("relationships", records), ("index", index)):
            for chapter, contents in values.items():
                relative = f"{group}/{chapter}.json"
                path = stage / relative
                path.parent.mkdir(parents=True, exist_ok=True)
                data = encode(contents)
                path.write_bytes(data)
                metrics[group + "_bytes"] += len(data)
                metrics[group + "_files"] += 1
                largest = max(largest, (len(data), relative))
        metadata = encode({
            "schema_version": 1, "edition": "eng-web-c", "classification": "unclassified",
            "mapping": "kjv-compatible-webc-v1", "source": source, "index_chapters": list(index),
        })
        (stage / "manifest.json").write_bytes(metadata)
        if output.exists():
            shutil.rmtree(output)
        stage.rename(output)
    report["assets"] = dict(metrics, metadata_bytes=len(metadata), largest_bytes=largest[0], largest_path=largest[1])
    report["assets"]["total_bytes"] = sum(metrics[key] for key in ("relationships_bytes", "index_bytes")) + len(metadata)
    (reports / "statistics.json").write_text(json.dumps(report, indent=2) + "\n", encoding="utf-8")
    return report


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("archive", nargs="?", type=Path, default=ROOT / "data/raw/openbible-2026-09-21.zip")
    parser.add_argument("--output", type=Path, default=ROOT / "reader-public/references/eng-web-c")
    parser.add_argument("--reports", type=Path, default=ROOT / "artifacts/reference-validation")
    args = parser.parse_args()
    began = perf_counter()
    result = build(args.archive, args.output, args.reports)
    print(json.dumps({key: value for key, value in result.items() if not key.startswith("coverage_by")}, indent=2))
    print(f"Build and index validation took {perf_counter() - began:.2f} seconds")
