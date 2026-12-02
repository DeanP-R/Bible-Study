"""Measure one OpenBible ZIP without changing reference identifiers."""
import argparse
from collections import Counter
import gzip
import hashlib
import io
import json
import re
from pathlib import Path
from zipfile import ZipFile

NT = ("Matt Mark Luke John Acts Rom 1Cor 2Cor Gal Eph Phil Col 1Thess "
         "2Thess 1Tim 2Tim Titus Phlm Heb Jas 1Pet 2Pet 1John 2John 3John Jude Rev".split())
OT = ("Gen Exod Lev Num Deut Josh Judg Ruth 1Sam 2Sam 1Kgs 2Kgs 1Chr 2Chr Ezra Neh "
         "Esth Job Ps Prov Eccl Song Isa Jer Lam Ezek Dan Hos Joel Amos Obad Jonah Mic "
         "Nah Hab Zeph Hag Zech Mal".split())
BOOK_INDEX = {book: index for index, book in enumerate(OT + NT)}
ENDPOINT = re.compile(r"([1-3]?[A-Za-z]+)\.([1-9][0-9]*)\.([0-9]+)")


def parse(value):
    parts = value.split("-")
    if len(parts) > 2:
        raise ValueError(value)
    points = []
    for part in parts:
        match = ENDPOINT.fullmatch(part)
        if match is None:
            raise ValueError(value)
        book, chapter, verse = match.groups()
        if book not in BOOK_INDEX:
            raise ValueError(value)
        points.append((BOOK_INDEX[book], int(chapter), int(verse)))
    if len(points) == 2 and points[0] > points[1]:
        raise ValueError(value)
    return points[0], points[-1]


def measure(path):
    archive = path.read_bytes()
    with ZipFile(io.BytesIO(archive)) as source:
        tsv = source.read("cross_references.txt")
    rows = tsv.decode("utf-8-sig").splitlines()
    directed = set()
    unique = set()
    rejected = []
    counts = Counter()
    cross_book = 0
    coverage = Counter()
    for number, row in enumerate(rows[1:], 2):
        try:
            start, target, votes = row.split("\t")
            int(votes)
            a, b = parse(start), parse(target)
        except ValueError:
            rejected.append(number)
            continue
        if any(start[0] != end[0] for start, end in (a, b)):
            cross_book += 1
        if a == b:
            counts["self_links"] += 1
            continue
        if (a, b) in directed:
            counts["exact_duplicate_rows"] += 1
            continue
        if (b, a) in directed:
            counts["reverse_duplicate_rows"] += 1
        directed.add((a, b))
        unique.add(tuple(sorted((a, b))))
    for a, b in unique:
        books = {book for passage in (a, b) for book in range(passage[0][0], passage[1][0] + 1)}
        partition = "ot_internal" if max(books) < len(OT) else "nt_internal" if min(books) >= len(OT) else "cross_testament"
        counts[partition] += 1
        coverage.update((OT + NT)[book] for book in books)
    assert len(directed) == len(unique) + counts["reverse_duplicate_rows"]
    assert len(rows) - 1 == len(directed) + len(rejected) + counts["self_links"] + counts["exact_duplicate_rows"]
    endpoint_payload = json.dumps(sorted(unique), separators=(",", ":")).encode("utf-8")
    return {
        "sha256": hashlib.sha256(archive).hexdigest(),
        "archive_bytes": len(archive),
        "tsv_bytes": len(tsv),
        "rows": len(rows) - 1,
        "source_header": rows[0],
        "distinct_directional_pairs": len(directed),
        "distinct_unordered_pairs": len(unique),
        "exact_duplicate_rows": counts["exact_duplicate_rows"],
        "reverse_duplicate_rows": counts["reverse_duplicate_rows"],
        "self_links": counts["self_links"],
        "unsupported_or_invalid_syntax_line_numbers": rejected,
        "cross_testament": counts["cross_testament"],
        "ot_internal": counts["ot_internal"],
        "nt_internal": counts["nt_internal"],
        "deuterocanonical_book_pairs": 0,
        "cross_book_range_rows": cross_book,
        "prototype_pair_endpoints_json_bytes": len(endpoint_payload),
        "prototype_pair_endpoints_gzip_bytes": len(gzip.compress(endpoint_payload, mtime=0)),
        "coverage_by_source_book_code": dict(coverage),
    }


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("archive", type=Path)
    print(json.dumps(measure(parser.parse_args().archive), indent=2, sort_keys=True))
