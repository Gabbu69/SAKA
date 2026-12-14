"""Reproduce the decomposition using published totals, without rounded yields."""

from pathlib import Path
import json

db = json.loads(
    (Path(__file__).resolve().parents[1] / "data/snapshot.json").read_bytes()
)
national = {r["y"]: r for r in db["crops"] if r["r"] == "00" and not r["q"]}
for k in ["rice", "corn"]:
    p, q = national[2024], national[2025]
    old, new = p[k + "Ha"], q[k + "Ha"]
    difference = q[k] - p[k]
    area = (new - old) * p[k] / old
    change = new * (q[k] / new - p[k] / old)
    assert abs(area + change - difference) < 0.001
    print(
        f"{k}: {difference:+,.2f} t ({difference / p[k]:+.2%}), area {area:+,.2f} t, yield {change:+,.2f} t"
    )

for name in ("rice", "corn", "dry", "white", "yellow"):
    m = db["models"]["00" + name]
    print(
        name, m["tests"][0]["period"], "through", m["tests"][-1]["period"], m["scores"]
    )
