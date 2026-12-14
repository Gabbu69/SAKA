"""Retrieve published regional and national series. Avoid joining PSA internal IDs across tables."""

import json, time, re, concurrent.futures
import requests

BASE = "https://openstat.psa.gov.ph/PXWeb/api/v1/en/DB/"
TABLES = {
    "prod": "2E/CS/0012E4EVCP0.px",
    "area": "2E/CS/0022E4EAHC0.px",
    "price": "2M/NFG/0032M4AFN01.px",
}
RAIN = "https://data.humdata.org/api/3/action/package_show?id=phl-rainfall-subnational"
NAMES = {
    "00": "Philippines",
    "14": "Cordillera",
    "01": "Ilocos Region",
    "02": "Cagayan Valley",
    "03": "Central Luzon",
    "04": "CALABARZON",
    "17": "MIMAROPA",
    "05": "Bicol Region",
    "06": "Western Visayas",
    "18": "Negros Island Region",
    "07": "Central Visayas",
    "08": "Eastern Visayas",
    "09": "Zamboanga Peninsula",
    "10": "Northern Mindanao",
    "11": "Davao Region",
    "12": "SOCCSKSARGEN",
    "16": "Caraga",
    "15": "BARMM",
}


def region(s):
    if s != "PHILIPPINES" and not re.match(r"^\.\.[^.]", s):
        return None
    return next((k for k, v in NAMES.items() if v.upper() in s.upper()), None)


def request(url, payload=None):
    for attempt in range(4):
        try:
            r = requests.request(
                "POST" if payload else "GET", url, json=payload, timeout=(15, 100)
            )
            r.raise_for_status()
            return r
        except requests.RequestException:
            if attempt == 3:
                raise
            time.sleep(2**attempt)


def fetch(k, folder):
    if k == "rain":
        resources = request(RAIN).json()["result"]["resources"]
        url = next(
            x["url"] for x in resources if x["name"] == "phl-rainfall-subnat-full.csv"
        )
        (folder / "weather.csv").write_bytes(request(url).content)
        return
    url = BASE + TABLES[k]
    meta = request(url).json()
    checks = {"prod": "metric tons", "area": "hectares", "price": "farmgate prices"}
    if checks[k] not in meta["title"].lower():
        raise ValueError("Unexpected units for " + k)
    (folder / (k + ".json")).write_text(json.dumps(meta), encoding="utf8")
    query = []
    for v in meta["variables"]:
        code = v["code"]
        options = dict(zip(v["values"], v["valueTexts"], strict=True))
        if code == "Geolocation":
            ids = [i for i, t in options.items() if region(t)]
            if sorted(region(options[i]) for i in ids) != sorted(NAMES):
                raise ValueError("Check region crosswalk")
        elif code == "Ecosystem/Croptype":
            ids = [i for i, t in options.items() if t in ["Palay", "Corn"]]
        elif code == "Commodity":
            ids = [
                i for i, t in options.items() if "Other Variety" in t or "matured" in t
            ]
        elif code == "Period":
            ids = [i for i, t in options.items() if "Semester" not in t]
        elif code == "Year":
            ids = list(options)
        else:
            raise ValueError(code)
        query.append(dict(code=code, selection=dict(filter="item", values=ids)))
    obj = json.loads(
        request(url, {"query": query, "response": {"format": "json"}}).content
    )
    (folder / (k + "-raw.json")).write_text(json.dumps(obj), encoding="utf8")


def collect(folder, keys=(*TABLES, "rain")):
    with concurrent.futures.ThreadPoolExecutor(4) as pool:
        list(pool.map(lambda k: fetch(k, folder), keys))
