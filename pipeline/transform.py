import calendar, json, sqlite3, math
from pathlib import Path
import pandas as pd
from sources import NAMES, region, TABLES


def load_psa(folder, table):
    meta = json.loads((folder / (table + ".json")).read_bytes())
    dataset = json.loads((folder / (table + "-raw.json")).read_bytes())
    codes = [v["code"] for v in meta["variables"]]
    if codes != [x["code"] for x in dataset["columns"][:-1]]:
        raise ValueError("PSA dimensions changed")
    maps = {
        v["code"]: dict(zip(v["values"], v["valueTexts"], strict=True))
        for v in meta["variables"]
    }
    for x in dataset["data"]:
        labels = {k: maps[k][v] for k, v in zip(codes, x["key"], strict=True)}
        r = region(labels["Geolocation"])
        if not r:
            raise ValueError("Unknown location")
        y = int(labels["Year"])
        period = labels["Period"]
        if table == "price":
            desc = labels["Commodity"]
            item = (
                "dry"
                if "Other Variety" in desc
                else "yellow"
                if "Yellow" in desc
                else "white"
                if "White" in desc
                else None
            )
            p = 0 if period == "Annual" else list(calendar.month_name).index(period)
        else:
            item = {"Palay": "rice", "Corn": "corn"}[labels["Ecosystem/Croptype"]]
            p = 0 if period == "Annual" else int(period.split()[1])
        val = x["values"][0]
        value = None if val in ("..", "...", "-", "") else float(val)
        if value is not None and (not math.isfinite(value) or value < 0):
            raise ValueError("Bad observation")
        yield table, item, r, y, p, value


def rainfall(file):
    d = pd.read_csv(
        file, usecols=["date", "PCODE", "adm_level", "n_pixels", "rfh", "version"]
    )
    d = d[(d.adm_level == 1) & (d.version == "final")].copy()
    d["r"] = d.PCODE.str[2:].replace({"19": "15"})
    if set(d.r) != (set(NAMES) - {"00", "18"}) | {"13"}:
        raise ValueError("Review new rainfall boundaries")
    if (
        d.duplicated(["date", "r"]).any()
        or (d.rfh < 0).any()
        or (d.n_pixels <= 0).any()
    ):
        raise ValueError("Invalid rainfall")
    d = d.dropna()
    d["weighted"] = d.rfh * d.n_pixels
    country = d.groupby("date").agg(
        total=("weighted", "sum"), pixels=("n_pixels", "sum"), n=("r", "size")
    )
    country = country[country.n == 17].reset_index()
    country["rfh"] = country.total / country.pixels
    country["r"] = "00"
    d = pd.concat([d[d.r != "13"], country], ignore_index=True)
    date = pd.to_datetime(d.date)
    if not date.dt.day.isin([1, 11, 21]).all():
        raise ValueError("Unexpected interval")
    d["y"], d["m"] = date.dt.year, date.dt.month
    # Rain polygons precede the NIR and Sulu transfers.
    d = d[
        ~(
            (d.r.isin(["06", "07"]) & (d.y >= 2025))
            | (d.r.isin(["09", "15"]) & (d.y >= 2026))
        )
    ]
    d = d[d.y >= 2010]
    out = {}
    for (r, y, m), chunk in d.groupby(["r", "y", "m"]):
        if len(chunk) == 3:
            out[r, int(y), int(m)] = round(float(chunk.rfh.sum()), 2)
    return out


def transform(folder):
    db = sqlite3.connect(":memory:")
    db.row_factory = sqlite3.Row
    db.execute(
        "CREATE TABLE records(metric TEXT,item TEXT NOT NULL,r TEXT,y INT,p INT,value REAL,PRIMARY KEY(metric,item,r,y,p))"
    )
    for k in TABLES:
        db.executemany("INSERT INTO records VALUES(?,?,?,?,?,?)", load_psa(folder, k))
    crops = [
        dict(row)
        for row in db.execute(Path(__file__).with_name("prepare.sql").read_text())
    ]
    rain = rainfall(folder / "weather.csv")
    months = []
    for row in db.execute("""SELECT r,y,p AS m, MAX(CASE WHEN item='dry' THEN value END) AS dry,
            MAX(CASE WHEN item='white' THEN value END) AS white,
            MAX(CASE WHEN item='yellow' THEN value END) AS yellow FROM records
            WHERE metric='price' GROUP BY r,y,p ORDER BY r,y,p"""):
        x = dict(row)
        r, y, m = x["r"], x["y"], x["m"]
        mm = [rain.get((r, y, i)) for i in range(1, 13)]
        x["mm"] = (
            rain.get((r, y, m))
            if m
            else (round(sum(mm), 2) if None not in mm else None)
        )
        if any(x[k] is not None for k in ("dry", "white", "yellow", "mm")):
            months.append(x)
    db.close()
    return crops, months
