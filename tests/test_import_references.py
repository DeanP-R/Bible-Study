import csv
import io
import json
from unittest import TestCase
from zipfile import ZipFile

from scripts.import_references import (META, ROOT, SOURCE_BOOKS, Mapper, Unresolved, ingest, lookup,
                                       parse, shards, validate_shards)


class ReferenceTests(TestCase):
    @classmethod
    def setUpClass(cls):
        cls.edition = json.loads((META / "eng-web-c-inventory.json").read_text())
        counts = json.loads((META / "kjv-chapter-counts.json").read_text())["counts"]
        cls.mapper = Mapper(dict(zip(SOURCE_BOOKS, counts, strict=True)), cls.edition)

    def test_abbreviations_and_range_parsing(self):
        self.assertEqual(parse("1Cor.1.31-1CO.2.1"), (("1CO", 1, 31, ""), ("1CO", 2, 1, "")))
        self.assertEqual(parse("John.3.14"), parse("JHN.3.14-Jhn.3.14"))
        for bad in ("invalid", "TOB.1.1", "John.3.15-John.3.14", "John.3.1-extra", "John.0.2", "John.3.01"):
            with self.subTest(bad=bad), self.assertRaises(ValueError):
                parse(bad)

    def test_known_alignments_and_cross_chapter_splits(self):
        points = self.mapper.map_passage
        self.assertEqual(points(parse("Dan.3.23-Dan.3.25")),
                         ((("DAN", 3, 23), ("DAN", 3, 23)), (("DAN", 3, 91), ("DAN", 3, 92))))
        self.assertEqual(points(parse("Rom.16.24-Rom.16.27")),
                         ((("ROM", 14, 24), ("ROM", 14, 26)), (("ROM", 16, 24), ("ROM", 16, 24))))
        self.assertEqual(points(parse("Matt.1.25-Matt.2.2")), ((("MAT", 1, 25), ("MAT", 2, 2)),))
        for value in ("Ps.22.1", "Joel.2.28", "Mal.4.5"):
            with self.subTest(value=value):
                a, _ = parse(value)
                self.assertEqual(points(parse(value)), ((a[:3], a[:3]),))

    def test_unresolved_reasons(self):
        for value, reason in [
            ("Esth.1.1", "greek-esther-alignment"), ("Dan.6.1", "greek-daniel-alignment"),
            ("3John.1.15", "outside-source-versification"), ("John.3.14a", "alternate-source-label"),
            ("Rev.12.0", "alternate-source-label"), ("Acts.8.37", "note-only-in-target"),
            ("Matt.28.20-Mark.1.1", "cross-book-range"),
        ]:
            with self.subTest(value=value), self.assertRaisesRegex(Unresolved, reason):
                self.mapper.map_passage(parse(value))

    def test_duplicates_provenance_and_bidirectional_lookup(self):
        rows = [["Isa.7.14", "Matt.1.23", "146"], ["Isa.7.14", "Matt.1.23", "5"],
                ["Matt.1.23", "Isa.7.14", "184"], ["Isa.7.14", "Matt.1.23-Matt.1.24", "8"],
                ["Typo.1.1", "Matt.1.23", "6"], ["Esth.1.1", "Matt.1.23", "6"]]
        rejected = io.StringIO()
        pairs, counts = ingest(rows, self.mapper, csv.writer(rejected, delimiter="\t"))
        self.assertEqual((len(pairs), counts["exact_duplicate_rows"], counts["reverse_duplicate_rows"]), (2, 1, 1))
        self.assertEqual((counts["invalid_rows"], counts["unresolved_rows"]), (1, 1))
        self.assertIn("greek-esther-alignment", rejected.getvalue())
        records, indexes, totals, _, _ = shards(pairs, self.edition)
        validate_shards(records, indexes, self.edition)
        self.assertEqual(records["ISA/7"][0][3], [(2, 0, *rows[0][:2], 146), (3, 0, *rows[1][:2], 5),
                                                   (4, 1, *rows[2][:2], 184)])
        self.assertEqual(list(lookup(indexes["ISA/7"], 14)), list(lookup(indexes["MAT/1"], 22, 23, True)))
        self.assertEqual(len(list(lookup(indexes["MAT/1"], 24))), 1)
        self.assertEqual(totals["cross_testament"], 2)
        self.assertEqual(shards(dict(reversed(list(pairs.items()))), self.edition), (records, indexes, totals,
                         shards(pairs, self.edition)[3], shards(pairs, self.edition)[4]))

    def test_pinned_source_examples_and_their_real_lookup(self):
        archive = ROOT / "data/raw/openbible-2026-09-21.zip"
        assets = ROOT / "reader-public/references/eng-web-c"
        if not archive.is_file() or not (assets / "manifest.json").is_file():
            self.skipTest("Place the pinned archive and run npm run data:references first")
        cases = [
            ("Num.21.9", "John.3.14-John.3.15", 24, "NUM/21", 9, "JHN/3", 14),
            ("Exod.16.4", "John.6.31-John.6.32", 3, "EXO/16", 4, "JHN/6", 32),
            ("Isa.7.14", "Matt.1.23", 146, "ISA/7", 14, "MAT/1", 23),
            ("Jonah.1.17", "Matt.12.40", 22, "JON/1", 17, "MAT/12", 40),
            ("Ps.22.1", "Matt.27.46", 43, "PSA/22", 1, "MAT/27", 46),
        ]
        with ZipFile(archive) as source:
            evidence = set(source.read("cross_references.txt").decode().splitlines())
        for raw_a, raw_b, votes, a, av, b, bv in cases:
            with self.subTest(source=(raw_a, raw_b)):
                self.assertIn(f"{raw_a}\t{raw_b}\t{votes}", evidence)
                ix_a = json.loads((assets / f"index/{a}.json").read_text())
                ix_b = json.loads((assets / f"index/{b}.json").read_text())
                both = set(lookup(ix_a, av, cross_testament_only=True)) & set(lookup(ix_b, bv))
                matched = []
                for owner, offset in both:
                    record = json.loads((assets / f"relationships/{owner}.json").read_text())[offset]
                    if any(item[2:] == [raw_a, raw_b, votes] for item in record[3]):
                        matched.append(record[0])
                self.assertEqual(len(matched), 1)
