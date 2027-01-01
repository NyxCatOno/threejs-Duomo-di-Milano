"""Convert an OpenStreetMap /map extract to metre coordinates. No user metadata."""
import json
import math
import sys
import xml.etree.ElementTree as ET

SOURCE = "https://api.openstreetmap.org/api/0.6/map?bbox=9.1866,45.4621,9.1957,45.4665"
root = ET.parse(sys.argv[1])
nodes = {n.get("id"): (float(n.get("lon")), float(n.get("lat"))) for n in root.findall("node")}
ways = {int(w.get("id")): w for w in root.findall("way")}
buildings = []
seen = set()


def local(ref):
    lon, lat = nodes[ref]
    x = (45.4641899 - lat) * 111140
    z = (9.1906303 - lon) * 78200
    return [round(x + z * .006, 2), round(z - x * .006, 2)]


def tags(w):
    return {t.get("k"): t.get("v") for t in w.findall("tag")}


def rings(ids):
    todo = {i: [n.get("ref") for n in ways[i].findall("nd")] for i in ids if i in ways}
    while todo:
        key = next(iter(todo))
        line = todo.pop(key)
        while line[-1] != line[0]:
            for i, part in todo.items():
                if line[-1] in (part[0], part[-1]):
                    line += (part if part[0] == line[-1] else part[::-1])[1:]
                    del todo[i]
                    break
            else:
                break
        if len(line) >= 4 and line[-1] == line[0]:
            yield key, [local(k) for k in line[:-1]]


def add(ids, holes, info):
    for i, outline in rings(ids):
        if i in seen or i == 1112397663 or info.get("building") in ("roof", "no"):
            continue
        seen.add(i)
        b = {"id": i, "p": outline}
        for field, label in (("building:levels", "levels"), ("height", "height")):
            try:
                b[label] = float(info[field].split(" ")[0])
            except (ValueError, KeyError):
                pass
        if holes:
            b["holes"] = holes
        if "name" in info:
            b["name"] = info["name"]
        buildings.append(b)


for rel in root.findall("relation"):
    if "building" not in tags(rel) or rel.get("id") == "18017026":
        continue
    def members(role):
        return [int(m.get("ref")) for m in rel.findall("member") if m.get("role") == role]
    add(members("outer"), [p for _, p in rings(members("inner"))], tags(rel))

for i, way in ways.items():
    if "building" in tags(way):
        add([i], [], tags(way))

data = {"credit": "© OpenStreetMap contributors", "license": "https://opendatacommons.org/licenses/odbl/1-0/",
        "copyright": "https://www.openstreetmap.org/copyright", "source": SOURCE, "buildings": buildings}
with open("public/milano.json", "w") as f:
    json.dump(data, f, ensure_ascii=False, separators=(",", ":"))
print(len(buildings), "building outlines")
