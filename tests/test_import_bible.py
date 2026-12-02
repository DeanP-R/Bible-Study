"""Structural fixtures only. They are never used as a source of Scripture."""
from hashlib import sha256
from io import BytesIO
from unittest import TestCase
from unittest.mock import patch
from zipfile import ZipFile

from scripts.import_bible import BOOKS, build, check_additions, inventory, parse_book, read_archive, validate_source, verse_bounds


def book_source(code, body):
    return f"\\id {code}\n\\h Test\n\\c 1\n" + body


class ImportTests(TestCase):
    def test_catalogue_and_source_aliases(self):
        self.assertEqual(len(set(BOOKS)), 73)
        self.assertTrue(set("TOB JDT WIS SIR BAR 1MA 2MA".split()) <= set(BOOKS))
        for alias, canonical in [("ESG", "EST"), ("DAG", "DAN"), ("TOB", "TOB")]:
            code, result = parse_book(book_source(alias, "\\p\n\\v 1 Fixture.\n"))
            self.assertEqual((code, result["source_book"]), (canonical, alias))
        with self.assertRaisesRegex(ValueError, "Expected Greek"):
            parse_book(book_source("EST", "\\v 1 Fixture."))

    def test_chapters_paragraphs_poetry_and_footnotes(self):
        body = "\\s1 Heading\r\n\\p\r\n\\v 1 À — “line”\\f + \\ft Note.\\f* after.\r\n\\q2 continuation\r\n\\v 2b Last.\r\n\\c 2\n\\v 1 End."
        _, result = parse_book(book_source("GEN", body))
        chapters = result["chapters"]
        self.assertEqual([chapter["chapter"] for chapter in chapters], [1, 2])
        events = chapters[0]["events"]
        self.assertEqual([item["kind"] for item in events],
                         ["chapter", "heading", "layout", "verse", "note", "note", "note_end", "layout", "verse"])
        self.assertEqual(events[3]["text"], "À — “line”")
        self.assertEqual(events[6]["text"], " after.\r\n")
        self.assertEqual(events[7]["marker"], "q2")
        self.assertEqual(events[8]["label"], "2b")
        self.assertEqual("".join("\\" + item["marker"] + item["raw"] for item in events[1:]),
                         body.split("\\c 2")[0])

    def test_tagged_verse_with_selah_and_note_tail(self):
        body = r'\v 1 \w Word|strong="H1"\w*\f + \ft A note.\f* after.\qs Selah.\qs*'
        _, result = parse_book(book_source("PSA", body))
        events = result["chapters"][0]["events"]
        self.assertEqual(events[1]["label"], "1")
        self.assertEqual(events[2]["text"].strip(), "Word")
        self.assertEqual(events[6]["text"], " after.")
        self.assertEqual(events[7]["marker"], "qs")

    def test_invalid_and_overlapping_identifiers(self):
        self.assertEqual(verse_bounds("2a-3b"), ((2, "a"), (3, "b")))
        for label in ("2-1", "0", "1:2", "01", "2--3"):
            with self.subTest(label=label), self.assertRaises(ValueError):
                verse_bounds(label)
        for body in ("\\v 1-2 A.\\v 2 B.", "\\c 3\n\\v 1 Gap.", "\\v 1 A.\\unknown B.",
                     "\\v 1 A.\\f + \\ft Missing end."):
            with self.subTest(body=body), self.assertRaises(ValueError):
                parse_book(book_source("GEN", body))

    def test_missing_and_duplicate_canon(self):
        for duplicate, message in [(False, "Missing canonical"), (True, "Duplicate canonical")]:
            output = BytesIO()
            with ZipFile(output, "w") as archive:
                archive.writestr("one.usfm", book_source("TOB", "\\v 1 Marker."))
                if duplicate:
                    archive.writestr("two.usfm", book_source("TOB", "\\v 1 Marker."))
            with self.assertRaisesRegex(ValueError, message):
                read_archive(output.getvalue())

    def test_esther_and_daniel_incomplete_chapters_rejected(self):
        for counts in [(9, 14), (10, 12)]:
            books = {"EST": {"chapters": [{}] * counts[0]}, "BAR": {"chapters": [{}] * 6},
                     "DAN": {"chapters": [{}] * counts[1]}}
            with self.assertRaisesRegex(ValueError, "chapter count"):
                check_additions(books)
        empty = {code: {"chapters": [{"events": []} for _ in range(count)]}
                 for code, count in [("EST", 10), ("BAR", 6), ("DAN", 14)]}
        with self.assertRaisesRegex(ValueError, "Missing addition witness"):
            check_additions(empty)

    def test_deterministic_output_and_inventory_drift(self):
        books = dict(parse_book(book_source("GEN", "\\v 1-2 Fixture.\n")) for _ in range(1))
        with patch("scripts.import_bible.BOOKS", ("GEN",)), patch("scripts.import_bible.check_additions", return_value={}):
            expected = inventory(books)
            source = {"archive_bytes": 10}
            produced = build(books, source, expected)
            self.assertEqual(produced, build(books, source, expected))
            self.assertEqual(set(produced), {"GEN/1.json", "manifest.json", "validation.json"})
            with self.assertRaisesRegex(ValueError, "reviewed lock"):
                build(books, source, {"GEN": [["1"]]})

    def test_licensing_and_archive_pin(self):
        data = b"fixture"
        metadata = dict.fromkeys(("source_url", "terms_url", "licence", "publisher",
                                  "attribution", "redistribution", "source_version"), "Fixture")
        metadata.update(id="eng-web-c", retrieved_on="2026-12-02", archive_bytes=len(data),
                        sha256=sha256(data).hexdigest())
        validate_source(data, metadata)
        with self.assertRaisesRegex(ValueError, "SHA-256"):
            validate_source(b"Fixture", metadata)
        with self.assertRaisesRegex(ValueError, "licence"):
            validate_source(data, dict(metadata, licence=""))
