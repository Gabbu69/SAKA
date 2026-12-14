"""Run manually or daily. Publish data and forecasts together by atomic replacement."""

from datetime import datetime, timedelta, timezone
import os, sys, json, tempfile, logging, hashlib
from pathlib import Path
from sources import NAMES, collect
from forecast import models
from transform import transform
from threadpoolctl import threadpool_limits

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "data"
FILE = DATA / "snapshot.json"


def now():
    return datetime.now(timezone(timedelta(hours=8))).isoformat(timespec="seconds")


def check(crops, months, previous):
    if {x["r"] for x in crops} != set(NAMES):
        raise ValueError("Incomplete regions")
    annual = [x for x in crops if x["r"] == "00" and not x["q"]]
    if len(annual) < 39:
        raise ValueError("Incomplete production history")
    for year in annual:
        quarter = [
            x for x in crops if x["r"] == "00" and x["y"] == year["y"] and x["q"]
        ]
        for k in ["rice", "corn", "riceHa", "cornHa"]:
            if len(quarter) != 4 or abs(sum(x[k] for x in quarter) - year[k]) > 0.1:
                raise ValueError("Annual reconciliation: " + str(year["y"]))
    for key, rows, time, fields in [
        ("crops", crops, "q", ["rice", "corn", "riceHa", "cornHa"]),
        ("months", months, "m", ["dry", "white", "yellow", "mm"]),
    ]:
        seen = set()
        for x in rows:
            ident = x["r"], x["y"], x[time]
            if ident in seen or x["r"] not in NAMES:
                raise ValueError("Duplicate or unknown observation " + repr(ident))
            seen.add(ident)
            first = 1987 if time == "q" else 2010
            if not first <= x["y"] <= int(now()[:4]) or not 0 <= x[time] <= (
                4 if time == "q" else 12
            ):
                raise ValueError("Invalid reporting period " + repr(ident))

        def cells(rs):
            return {
                (x["r"], x["y"], x[time], k)
                for x in rs
                for k in fields
                if x.get(k) is not None
            }

        if cells(previous.get(key, [])) - cells(rows):
            raise ValueError("Published cells disappeared from " + key)
        for k in fields:
            if (
                sum(
                    x.get(k) is not None and x["r"] == "00" and bool(x[time])
                    for x in rows
                )
                < 140
            ):
                raise ValueError("Short history: " + k)


def save(path, data):
    with tempfile.NamedTemporaryFile(
        dir=path.parent, delete=False, mode="w", encoding="utf8", prefix=".stage"
    ) as f:
        json.dump(data, f, separators=(",", ":"), allow_nan=False)
    os.replace(f.name, path)


def build(folder, path, stamp=None):
    previous = json.loads(path.read_bytes()) if path.exists() else {}
    crops, months = transform(folder)
    check(crops, months, previous)
    digest = hashlib.sha256(
        json.dumps([crops, months], sort_keys=True).encode()
    ).hexdigest()
    with threadpool_limits(limits=1):
        predictions = models(crops, months, NAMES)
    if any(
        "00" + k not in predictions for k in ["dry", "yellow", "white", "rice", "corn"]
    ):
        raise ValueError("Incomplete national forecasts")
    checked = stamp or now()
    snapshot = dict(
        checked=checked,
        hash=digest,
        regions=NAMES,
        crops=crops,
        months=months,
        models=predictions,
    )
    save(path, snapshot)
    return "No change" if previous.get("hash") == digest else "Updated"


def run(fetch=collect):
    DATA.mkdir(exist_ok=True)
    with tempfile.TemporaryDirectory(dir=DATA, prefix=".inputs") as d:
        folder = Path(d)
        fetch(folder)
        return build(folder, FILE)


if __name__ == "__main__":
    logging.basicConfig(
        filename=DATA / "refresh.log",
        level=logging.INFO,
        format="%(asctime)s %(levelname)s %(message)s",
    )
    try:
        if len(sys.argv) > 1:
            raise SystemExit("Run without arguments")
        result = run()
        print(result)
        logging.info(result)
    except Exception:
        logging.exception("Refresh failed. Previous version retained.")
        raise
