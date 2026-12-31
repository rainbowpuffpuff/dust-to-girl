"""Pack the page for a web host, for example Cloudflare Pages.

    python website.py                                  -> the folder website/
    wrangler pages deploy website --project-name dust-to-girl

It is the same page as in docs/, with three differences: Cloudflare takes no file over 25 MB, so the painter is cut
into pieces (the page puts him together again); the headers from serve.py are in a file; and what is missing says so.
Only the standard library.
"""

import hashlib
import json
import shutil
from pathlib import Path

HERE = Path(__file__).resolve().parent
PAGE, OUT, PIECE = HERE / "docs", HERE / "website", 24 * 1024 * 1024

HEADERS = """/*
  Cross-Origin-Opener-Policy: same-origin
  Cross-Origin-Embedder-Policy: require-corp
  Cross-Origin-Resource-Policy: same-origin
  X-Content-Type-Options: nosniff
"""
LOST = """<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width">
<title>Only dust here</title><body style="background:#14110e;color:#efe9da;font:22px Georgia,serif;display:grid;place-items:center;min-height:90vh;text-align:center">
<p>There is only dust here.<br><a href="/" style="color:#e9b949">Back to the painter</a></p></body></html>
"""


def main():
    if OUT.exists():
        shutil.rmtree(OUT)
    # the tools stay at home, and so does the folder with other people's pictures that only the film quotes
    shutil.copytree(PAGE, OUT, ignore=lambda folder, names: [n for n in names if n == "__pycache__" or (Path(folder) == PAGE and (n == "film" or n.endswith(".py")))])
    model = OUT / "model"
    him, man = (model / "painter.onnx").read_bytes(), json.loads((model / "manifest.json").read_text())
    stamp = hashlib.sha256(him).hexdigest()[:8]
    man |= {"stamp": stamp, "bytes": len(him), "pieces": [f"painter-{stamp}-{i}.bin" for i in range(-(-len(him) // PIECE))]}
    for i, name in enumerate(man["pieces"]):
        (model / name).write_bytes(him[i * PIECE : (i + 1) * PIECE])
    (model / "painter.onnx").unlink()
    (model / "manifest.json").write_text(json.dumps(man, indent=1))
    (OUT / "_headers").write_text(HEADERS)
    (OUT / "404.html").write_text(LOST)
    files = [f for f in OUT.rglob("*") if f.is_file()]
    big = max(files, key=lambda f: f.stat().st_size)
    print(f"{OUT.name}/: {len(files)} files, {sum(f.stat().st_size for f in files) / 1e6:.0f} MB, the biggest is {big.name} with {big.stat().st_size / 1e6:.1f} MB")
    assert big.stat().st_size < 25 * 1024 * 1024, "too big for Cloudflare Pages"


if __name__ == "__main__":
    main()
