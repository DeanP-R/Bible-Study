"""Compare generated chapter assets to the original USFM without the import parser."""
import argparse
from hashlib import sha256
import json
from pathlib import Path
import re
from zipfile import ZipFile


def verify(archive, generated):
    chapter_paths = set()
    with ZipFile(archive) as source:
        signed_manifest = source.read("signature.txt.asc").decode("utf-8")
        checksums = dict((name, digest) for digest, name in re.findall(
            r"(?m)^([a-f0-9]{64})  (\S+)\r?$", signed_manifest))
        if set(checksums) != set(source.namelist()) - {"keys.asc", "signature.txt.asc"}:
            raise ValueError("Checksum manifest does not cover the ZIP members")
        for name, digest in checksums.items():
            original = source.read(name)
            if sha256(original).hexdigest() != digest:
                raise ValueError(f"Member checksum mismatch: {name}")
            if not name.endswith(".usfm") or name.startswith("00-FRT"):
                continue
            code = name.split("-")[1][:3]
            code = {"ESG": "EST", "DAG": "DAN"}.get(code, code)
            chapters = re.split(r"(?m)(?=^\\c [1-9][0-9]*\s)", original.decode("utf-8-sig"))[1:]
            for number, text in enumerate(chapters, 1):
                path = generated / code / f"{number}.json"
                asset = json.loads(path.read_text(encoding="utf-8"))
                chapter_paths.add(path)
                reconstructed = "".join("\\" + item["marker"] + item["raw"] for item in asset["events"])
                labels = [item["label"] for item in asset["events"] if item["kind"] == "verse"]
                if (asset["book"], asset["chapter"]) != (code, number) or reconstructed != text \
                        or labels != re.findall(r"(?m)^\\v\s+(\S+)", text):
                    raise ValueError(f"Source differs from generated chapter: {path}")
    if chapter_paths != set(generated.glob("*/*.json")):
        raise ValueError("Unexpected chapter assets")
    return len(checksums), len(chapter_paths)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("archive", type=Path)
    parser.add_argument("generated", type=Path)
    args = parser.parse_args()
    members, chapters = verify(args.archive, args.generated)
    print(f"Verified {members} listed ZIP member hashes and {chapters} serialized chapters")
