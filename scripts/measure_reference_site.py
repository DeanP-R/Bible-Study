"""Measure the built Pages artifact and source-derived reference coverage."""
import gzip
import json
from pathlib import Path

from scripts.import_bible import ROOT


def report(site, statistics):
    reference_root = site / "references/eng-web-c"
    results = json.loads(statistics.read_text(encoding="utf-8"))
    references = [path for path in reference_root.rglob("*.json") if path.is_file()]
    total = sum(path.stat().st_size for path in references)
    if total != results["assets"]["total_bytes"]:
        raise ValueError("Reference build differs from the validation report")
    results["production_site_bytes"] = sum(path.stat().st_size for path in site.rglob("*") if path.is_file())
    results["production_book_coverage"] = sum(count > 0 for count in results["coverage_by_book"].values())
    results["production_chapter_coverage"] = sum(count > 0 for count in results["coverage_by_chapter"].values())
    paths = ["index/NUM/21.json", "index/JHN/3.json", "relationships/NUM/21.json",
             results["assets"]["largest_path"]]
    results["sample_asset_bytes"] = {}
    for name in paths:
        body = (reference_root / name).read_bytes()
        results["sample_asset_bytes"][name] = {"raw": len(body), "gzip": len(gzip.compress(body, mtime=0))}
    print(json.dumps(results, indent=2))


if __name__ == "__main__":
    report(ROOT / "dist", ROOT / "artifacts/reference-validation/statistics.json")
