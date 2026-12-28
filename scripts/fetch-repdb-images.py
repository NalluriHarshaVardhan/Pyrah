#!/usr/bin/env python3
"""Fetch RepDB free-tier exercise images for Pyrah (offline photos).

RepDB free-tier images are licensed for use INSIDE applications with visible
attribution ("Exercise data by RepDB (repdb.co)"), but must not be
redistributed as a dataset. That is why the images are gitignored and not in
this repository: this script downloads the official dataset and extracts +
resizes only the images Pyrah maps to (see repdb-mapping.json) into
app/src/main/assets/exercise-images/ for bundling in the APK.

Usage:
  python3 scripts/fetch-repdb-images.py [--source DIR] [--size 384] [--quality 80]

--source: use an existing local clone of github.com/repdb/exercise-dataset
          instead of downloading. No code from the dataset repo is executed;
          only exercises.json is read and flat WebP images are copied/resized.
Requires Pillow for resizing (pip install Pillow); without it, originals are
copied unchanged. Building without running this script still works: the app
falls back to its built-in SVG illustrations.
"""
import argparse, io, json, os, sys, tempfile, urllib.request, zipfile

REPO_ZIP = "https://codeload.github.com/repdb/exercise-dataset/zip/refs/heads/main"
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "app/src/main/assets/exercise-images")

def load_dataset(source):
    if source:
        return source
    print("Downloading official RepDB dataset ...")
    data = urllib.request.urlopen(REPO_ZIP).read()
    tmp = tempfile.mkdtemp(prefix="repdb-")
    with zipfile.ZipFile(io.BytesIO(data)) as z:
        z.extractall(tmp)
    entries = [os.path.join(tmp, d) for d in os.listdir(tmp)]
    return entries[0] if len(entries) == 1 else tmp

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--source", help="local clone of repdb/exercise-dataset")
    ap.add_argument("--size", type=int, default=384)
    ap.add_argument("--quality", type=int, default=80)
    args = ap.parse_args()

    mapping = json.load(open(os.path.join(ROOT, "repdb-mapping.json")))["map"]
    wanted = {}  # repdb id -> poses
    for v in mapping.values():
        wanted[v["repdb"]] = v["poses"]

    src = load_dataset(args.source)
    exercises = {e["id"]: e for e in
                 json.load(open(os.path.join(src, "exercises.json")))["exercises"]}

    try:
        from PIL import Image
    except ImportError:
        Image = None
        print("Pillow not found: copying originals without resizing.")

    os.makedirs(OUT, exist_ok=True)
    count = 0
    for rid, poses in sorted(wanted.items()):
        flat = exercises[rid]["images"]["flat"]  # free tier only, never premium-samples
        for pose in poses:
            rel = flat[pose]
            assert rel.startswith("images/flat/"), rel
            src_path = os.path.join(src, rel)
            dst_path = os.path.join(OUT, "%s-%s.webp" % (rid, pose))
            if Image:
                im = Image.open(src_path).convert("RGB")
                im.thumbnail((args.size, args.size), Image.LANCZOS)
                im.save(dst_path, "WEBP", quality=args.quality, method=6)
            else:
                import shutil; shutil.copyfile(src_path, dst_path)
            count += 1
    print("Wrote %d images for %d exercises to %s" % (count, len(wanted), OUT))
    print("Attribution required in app/README: Exercise data by RepDB (repdb.co)")

if __name__ == "__main__":
    main()
