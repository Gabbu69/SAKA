"""Convert the MIT-licensed PSGC polygons to SVG path coordinates."""

import json
from pathlib import Path
from sources import request

URL = "https://raw.githubusercontent.com/faeldon/philippines-json-maps/c723de5be61a2445cb1494d4f8c00ec211a30601/latest/geojson/country/lowres/country.0.001.json"


def make(geo):
    paths = {}
    for f in geo["features"]:
        code = "%02d" % (f["id"] // 100000000)
        if code == "19":
            code = "15"
        g = f["geometry"]
        polys = g["coordinates"] if g["type"] == "MultiPolygon" else [g["coordinates"]]
        paths[code] = "".join(
            "M"
            + " ".join(f"{(x - 116.8) * 10:.2f},{(21 - y) * 10:.2f}" for x, y in ring)
            + "Z"
            for poly in polys
            for ring in poly
        )
    Path("app/regions.json").write_text(json.dumps(paths))


if __name__ == "__main__":
    make(request(URL).json())
