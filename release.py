"""Reproducible source ZIP and standalone HTML. Only Python's standard library is used."""
from base64 import b64encode
from pathlib import Path
import re
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED

ROOT = Path(__file__).resolve().parent
SITE = ROOT / "dist"
SOURCE = SITE / "Duskline-source.zip"
OFFLINE = SITE / "Duskline.html"
FILES = [
    "README.md", "LICENSE", "CONTRIBUTING.md", "release.py",
    "dist/index.html", "dist/sun.svg", "dist/style.css",
    "dist/landscape.js", "dist/natural.js", "dist/gif.js", "dist/app.js",
    "tests/renderer.test.js", "tests/browser.py", "docs/ember-lake.gif",
]


def data(url_type, path):
    return "data:" + url_type + ";base64," + b64encode(path.read_bytes()).decode("ascii")


def build():
    with ZipFile(SOURCE, "w") as archive:
        for filename in FILES:
            entry = ZipInfo("Duskline/" + filename, date_time=(2026, 1, 1, 0, 0, 0))
            entry.external_attr = 0o100644 << 16
            contents = (ROOT / filename).read_bytes()
            if not filename.endswith(".gif"):
                contents = contents.replace(b"\r\n", b"\n")
            archive.writestr(entry, contents, compress_type=ZIP_DEFLATED)

    html = (SITE / "index.html").read_text(encoding="utf-8")
    html = html.replace("sun.svg", data("image/svg+xml", SITE / "sun.svg"))
    styles = (SITE / "style.css").read_text(encoding="utf-8")
    html = re.sub(r'<link rel="stylesheet" href="style.css"\s*/?>', lambda m: "<style>" + styles + "</style>", html)
    # Move scripts to the end of the document to preserve deferred execution.
    files = re.findall(r'<script defer src="([\w.]+)"></script>', html)
    assert files == ["landscape.js", "natural.js", "gif.js", "app.js"]
    html = re.sub(r'<script defer src="[\w.]+"></script>', "", html)
    scripts = []
    for file in files:
        code = (SITE / file).read_text(encoding="utf-8")
        if file == "app.js":
            code = code.replace('href="Duskline-source.zip"', 'href="' + data("application/zip", SOURCE) + '"')
            code = code.replace('href="Duskline.html"', 'href="" hidden')
        assert "</script" not in code.lower()
        scripts.append("<script>\n" + code + "\n</script>")
    html = html.replace("</body>", "\n".join(scripts) + "\n</body>")
    assert 'src="landscape.js"' not in html and 'href="style.css"' not in html
    OFFLINE.write_bytes(html.encode("utf-8"))
    print(f"Created {SOURCE.name} and {OFFLINE.name}")


if __name__ == "__main__":
    build()
