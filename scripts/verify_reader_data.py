"""Independently compare production reading text and labels with the signed archive."""
from pathlib import Path
import json
import re
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parents[1]
SEPARATOR = re.compile(r"\s+")
NOTES = re.compile(r"\\(f|x)\s.*?\\\1\*", re.S)
WORDS = re.compile(r"\\\+?w[ \t]([^|\\]+)(?:\|[^\\]+)?\\\+?w\*")
MARKUP = re.compile(r"\\\+?[a-z][a-z0-9]*\*|\\[a-z][a-z0-9]*[ \t]?")
CHAPTERS = re.compile(r"(?m)^\\c[ \t]+([0-9]+)[ \t]*\r?$")
LAYOUT = re.compile(r"(?m)^\\(p|m|nb|b|d|sp|pc|pi1|li1|mi|q[123]|s1|ms1)(?=\s)")
VERSES = re.compile(r"(?m)^\\v[ \t]+(\S+)[ \t]?")

def normalise(text):
    return SEPARATOR.sub(" ", text).strip()


def source_reading_text(chapter):
    body = NOTES.sub("", chapter)
    body = WORDS.sub(lambda match: match[1], body)
    body = VERSES.sub("", body)
    return normalise(MARKUP.sub("", body))


def verify(archive, asset_root):
    counts = {"books": 0, "chapters": 0, "verse_labels": 0}
    paths = set()
    with ZipFile(archive) as source:
        for name in source.namelist():
            if not name.endswith(".usfm") or name.startswith("00-FRT"):
                continue
            code = name.split("-")[1][:3]
            code = {"ESG": "EST", "DAG": "DAN"}.get(code, code)
            counts["books"] += 1
            chapter_pairs = CHAPTERS.split(source.read(name).decode("utf-8-sig"))[1:]
            for number, original in zip(chapter_pairs[::2], chapter_pairs[1::2], strict=True):
                path = asset_root / code / (number + ".json")
                paths.add(path)
                blocks = json.loads(path.read_text(encoding="utf-8"))
                labels = [part[1] for _, parts in blocks for part in parts
                          if isinstance(part, list) and part[0] == "v"]
                if labels != VERSES.findall(original):
                    raise ValueError(f"Verse labels differ: {path}")
                source_layout = LAYOUT.findall(original)
                generated_layout = [style for style, _ in blocks]
                if source_layout != generated_layout:
                    raise ValueError(f"Reading block order differs: {path}")
                original_notes = [match[1] for match in NOTES.finditer(original)]
                generated_notes = [part[0] for _, parts in blocks for part in parts
                                   if isinstance(part, list) and part[0] != "v"]
                if original_notes != generated_notes:
                    raise ValueError(f"Translator note anchors differ: {path}")
                text = " ".join("".join(part for part in parts if isinstance(part, str))
                                for _, parts in blocks)
                left, right = normalise(text), source_reading_text(original)
                if left != right:
                    mismatch = next((i for i, (a, b) in enumerate(zip(left, right)) if a != b), min(len(left), len(right)))
                    raise ValueError(f"Reading text differs at {path}, character {mismatch}: {left[mismatch:mismatch+35]!r} / {right[mismatch:mismatch+35]!r}")
                counts["chapters"] += 1
                counts["verse_labels"] += len(labels)
    if paths != set(asset_root.glob("*/*.json")):
        raise ValueError("Unexpected production chapter assets")
    if counts != {"books": 73, "chapters": 1328, "verse_labels": 35408}:
        raise ValueError(f"Unexpected canon totals: {counts}")
    print(json.dumps(counts))


if __name__ == "__main__":
    verify(ROOT / "data/raw/eng-web-c_usfm.zip", ROOT / "reader-public/bible/eng-web-c")
