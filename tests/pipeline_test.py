"""Offline checks on the shipped snapshot. Never writes to the live data folder."""

import json
import sys
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "pipeline"))
import refresh
from forecast import evaluate
from transform import rainfall


class Quality(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.db = json.loads(refresh.FILE.read_bytes())

    def test_history(self):
        d = self.db
        refresh.check(d["crops"], d["months"], d)
        rows = [
            x for x in d["crops"] if x["r"] == "00" and x["y"] == 2025 and not x["q"]
        ]
        self.assertEqual(len(rows), 1)
        self.assertAlmostEqual(rows[0]["rice"], 19674389.99, 2)
        self.assertAlmostEqual(rows[0]["corn"], 8318911.75, 2)
        for x in d["crops"]:
            for k in ("rice", "corn"):
                if x[k + "Ha"]:
                    self.assertAlmostEqual(x[k + "Yield"], x[k] / x[k + "Ha"], 4)
        for key in ("18rice", "07rice", "09corn", "15white", "06yellow"):
            self.assertNotIn(key, d["models"])

    def test_no_future_inputs(self):
        points = {i: 600 + i % 4 * 100 + i for i in range(100)}
        old = evaluate(points, 4)
        points[99] = 9000
        changed = evaluate(points, 4)
        self.assertEqual(old["tests"][-1]["model"], changed["tests"][-1]["model"])
        self.assertNotEqual(old["tests"][-1]["actual"], changed["tests"][-1]["actual"])
        del points[95]
        self.assertIsNone(evaluate(points, 4))

    def test_refresh(self):
        with tempfile.TemporaryDirectory() as temp:
            folder = Path(temp)
            path = folder / "snapshot.json"
            path.write_bytes(refresh.FILE.read_bytes())
            d = self.db

            def fixture(folder):
                pass

            def fail(folder):
                raise OSError("source offline")

            with (
                patch.object(refresh, "FILE", path),
                patch.object(refresh, "DATA", folder),
                patch.object(refresh, "models", return_value=d["models"]),
            ):
                with patch.object(
                    refresh, "transform", return_value=(d["crops"], d["months"])
                ):
                    self.assertEqual(refresh.run(fixture), "No change")
                older = d["months"][:-1]
                refresh.save(path, dict(d, months=older, hash="prior-extract"))
                with patch.object(
                    refresh,
                    "transform",
                    return_value=(d["crops"], d["months"]),
                ):
                    self.assertEqual(refresh.run(fixture), "Updated")
                before = path.read_bytes()
                with self.assertRaises(OSError):
                    refresh.run(fail)
                with patch.object(
                    refresh, "transform", return_value=(d["crops"], older)
                ):
                    with self.assertRaises(ValueError):
                        refresh.run(fixture)
                self.assertEqual(before, path.read_bytes())

    def test_missing_intervals(self):
        with tempfile.TemporaryDirectory() as temp:
            file = Path(temp) / "weather.csv"
            regions = (set(refresh.NAMES) - {"00", "18", "15"}) | {"13", "19"}
            rows = ["date,PCODE,adm_level,n_pixels,rfh,version"]
            for r in regions:
                for day in ["01", "11", "21"]:
                    status = "prelim" if day == "21" and r == "01" else "final"
                    rows.append(f"2025-01-{day},PH{r},1,100,2,{status}")
            file.write_text("\n".join(rows))
            result = rainfall(file)
            self.assertNotIn(("01", 2025, 1), result)
            self.assertNotIn(("00", 2025, 1), result)
            self.assertEqual(result["02", 2025, 1], 6)
            self.assertNotIn(("06", 2025, 1), result)


if __name__ == "__main__":
    unittest.main()
