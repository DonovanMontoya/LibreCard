"""Optional refresh of the web font subsets. Requires fonttools with Brotli."""
import json
from pathlib import Path
from fontTools import subset

target = Path("fonts/web")
target.mkdir(exist_ok=True)
for font in json.loads(Path("fonts/catalog.json").read_text(encoding="utf8")):
    if font["id"] not in ("Sans", "Medium", "Garamond", "Gargle", "Italic", "Script", "Tall", "Minya"):
        continue
    subset.main([
        "fonts/" + font["file"] + ".woff2", "--flavor=woff2",
        "--unicodes=U+0000-00FF,U+2000-206F", "--layout-features=*",
        "--output-file=" + str(target / (font["sha256"] + ".woff2"))
    ])
