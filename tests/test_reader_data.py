from unittest import TestCase

from scripts.build_reader_data import project
from scripts.import_bible import parse_book


class ReaderDataTests(TestCase):
    def test_projection_preserves_verse_flow_and_note_position(self):
        source = ('\\id GEN\n\\c 1\n\\p\n\\v 1 \\w Word|strong="H1"\\w*, '
                  '\\f + \\fr 1:1 \\ft A note.\\f* next.\n\\q2 A line.\n')
        _, book = parse_book(source)
        blocks = project(book["chapters"][0]["events"])
        paragraph, poetry = blocks
        self.assertEqual(paragraph[0], "p")
        self.assertEqual(paragraph[1][1], ["v", "1"])
        self.assertEqual(paragraph[1][2], "Word, ")
        self.assertEqual(paragraph[1][3][0], "f")
        self.assertIn("A note.", paragraph[1][3][1])
        self.assertEqual(paragraph[1][4], " next.\n")
        self.assertEqual(poetry, ["q2", ["A line.\n"]])

    def test_unnumbered_addition_and_source_bridge_remain_ordered(self):
        _, book = parse_book('\\id ESG\n\\c 1\n\\p\n\\v 1-2 Before.\n'
                             '\\p An unnumbered passage.\n\\p\n\\v 3 After.\n')
        blocks = project(book["chapters"][0]["events"])
        self.assertIn(["v", "1-2"], blocks[0][1])
        self.assertEqual(blocks[1], ["p", ["An unnumbered passage.\n"]])
        self.assertIn(["v", "3"], blocks[2][1])
