"""Refresh the CC0 vector library. Only geometry reaches the app, never SVG markup."""
import hashlib, json, re
from pathlib import Path
from urllib.request import urlopen
from xml.etree import ElementTree as ET

root = Path(__file__).resolve().parent
cache = root.parent / ".checks"
base = "https://www.assetpolish.com"
def get(path, local):
    file = cache / local
    if not file.exists():
        file.parent.mkdir(parents=True, exist_ok=True)
        file.write_bytes(urlopen(base + path, timeout=30).read())
    return json.loads(file.read_bytes())

# Compact IDs are stored in drafts. Refuse to renumber them on upstream changes.
packs = {
 "a": ("colour-animals", "Animals", "0-92"),
 "p": ("colour-party", "Celebrations", "0-67"),
 "n": ("colour-nature", "Nature", "0-92"),
 "t": ("colour-travel", "Travel", "0-59"),
 "w": ("cozy-winter-stickers", "Winter", "0-9"),
 "x": ("holiday-cheer-motion", "Christmas", "0-9"),
 "h": ("halloween-night", "Halloween", "0-11"),
 "b": ("bakery-joy-stickers", "Bakery", "0-11"),
 "s": ("colour-social", "Friendship", "0-9 20-24"),
 "v": ("colour-people", "People", "0-26 28-45 47-48 50-57"),
 "c": ("colour-work", "Work", "0-9 34"),
 "q": ("colour-shop", "Gifts", "0 1 4 5 8 15 20"),
 "m": ("mindful-moments", "Wellness", "0-9"),
 "g": ("garden-day", "Garden", "0-21 23 30 34 36 44 50 57 58 64 93 108 109 117 118"),
 "e": ("everyday-stickers", "Everyday", "0-49 51-53 55 57-68 70 72 75 76 79"),
 "f": ("food-counter", "Food", "0-21 23-45 62 64 71"),
 "l": ("learning-loop", "School", "0-19 22 24 25 28"),
 "r": ("fitness-flow", "Sports", "0-29"),
 "j": ("travel-light", "Journeys", "0-18 23")
}
def numeric(*values):
    return [float(v) if "." in v else int(v) for v in values]
def flatten(svg):
    tree = ET.fromstring(svg)
    out = [numeric(*tree.get("viewBox").split())]
    def visit(node, style, transforms):
        name = node.tag.split("}")[-1]
        if name in ("metadata","title","desc","style"): return
        attrs = node.attrib
        style = {k:attrs.get(k,v) for k,v in style.items()}
        transforms = list(transforms)
        for op,args in re.findall(r"(\w+)\(([^)]+)\)", attrs.get("transform","")):
            if op not in ("rotate","translate","scale"): raise ValueError(op)
            transforms.append([op,*numeric(*args.split())])
        if name in ("svg","g"):
            for child in node: visit(child,style,transforms)
            return
        if name=="path": shape=attrs["d"]
        elif name=="rect": shape=["r",*numeric(*(attrs.get(k,"0") for k in ("x","y","width","height","rx")))]
        elif name=="ellipse": shape=["e",*numeric(*(attrs[k] for k in ("cx","cy","rx","ry")))]
        elif name=="circle": shape=["e",*numeric(*(attrs[k] for k in ("cx","cy","r","r")))]
        else: raise ValueError(name)
        row=[shape,style["fill"],style["stroke"],float(style["stroke-width"])]
        if transforms or style["stroke-dasharray"]: row.append(transforms)
        if style["stroke-dasharray"]: row.append(numeric(*re.split(r"[, ]+",style["stroke-dasharray"])))
        out.append(row)
    visit(tree,{"fill":"#000","stroke":"none","stroke-width":"1","stroke-dasharray":""},[])
    return out

catalog = get("/catalog.json","cat.json")
records, art = {}, {}
for key,(pack,tag,ranges) in packs.items():
    assets = get("/collections/"+pack+".json","packs/"+pack+".json")["assets"]
    items = [a for a in catalog if a["pack"]==pack]
    for spec in ranges.split():
        for i in range(int(spec.split("-")[0]),int(spec.split("-")[-1])+1):
            a=items[i]
            svg=assets[a["id"]]
            digest=hashlib.sha256(svg.encode()).hexdigest()
            if (a["license"],a["author"],a["origin"],a["sha256"])!=("CC0-1.0","AssetPolish","original",digest):
                raise ValueError(a["id"])
            code=key+str(i)
            records[code]=dict(id=a["id"],url=base+a["url"],license=a["license"],author=a["author"],sha256=digest)
            art[code]=[a["name"],tag,flatten(svg)]
manifest=root/"credits.json"
if manifest.exists():
    for key,item in json.loads(manifest.read_text()).items():
        if records.get(key)!=item: raise ValueError("Source changed: "+key)
manifest.write_text(json.dumps(records,indent=2)+"\n")
data=json.dumps(art,separators=(",",":")).encode()
(root/"gallery.json").write_bytes(data)
(root/"gallery.sha256").write_text(hashlib.sha256(data).hexdigest()+"\n")
print(len(art),"verified stickers")
