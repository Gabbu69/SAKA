"""One-step backtesting. No future inputs, interpolation, or random split."""

import numpy as np
from sklearn.linear_model import Ridge
from sklearn.preprocessing import StandardScaler
from sklearn.pipeline import make_pipeline


def predict(a, s):
    """Autoregression on the last two observations and two annual lags."""

    def features(i):
        return [a[i - 1], a[i - 2], a[i - s], a[i - s * 2], np.mean(a[i - s : i])]

    X = [features(i) for i in range(s * 2, len(a))]
    model = make_pipeline(StandardScaler(), Ridge(alpha=2))
    model.fit(X, a[2 * s :])
    return max(0.0, float(model.predict([features(len(a))])[0]))


def evaluate(points, s):
    # Reject discontinuities instead of treating missing months as consecutive.
    keys = sorted(points)
    if not keys:
        return
    n = keys[-1]
    while n - 1 in points:
        n -= 1
    a = np.array([points[i] for i in range(n, keys[-1] + 1)])
    count = min(20 if s == 4 else 24, len(a) - s * 5)
    if count < max(12, s):
        return
    tests = []
    for i in range(len(a) - count, len(a)):
        loc = n + i
        row = dict(
            period=label(loc, s),
            actual=float(a[i]),
            model=round(predict(a[:i], s), 2),
            season=float(a[i - s]),
        )
        if s == 12:
            row["last"] = float(a[i - 1])
        tests.append(row)
    results = {}
    for name in ["model", "season", "last"] if s == 12 else ["model", "season"]:
        errors = np.abs([row[name] - row["actual"] for row in tests])
        results[name] = dict(
            mae=round(float(errors.mean()), 2),
            rmse=round(float(np.mean(errors**2) ** 0.5), 2),
        )
        if name == "model":
            width = float(np.quantile(errors, 0.9, method="higher"))
    estimate = predict(a, s)
    return dict(
        period=label(keys[-1] + 1, s),
        start=label(n, s),
        value=round(estimate, 2),
        low=round(max(0, estimate - width), 2),
        high=round(estimate + width, 2),
        scores=results,
        tests=tests,
    )


def label(idx, s):
    return f"{idx // s} Q{idx % s + 1}" if s == 4 else f"{idx // s}-{idx % s + 1:02d}"


def models(crops, months, regions):
    out = {}
    for r in regions:
        # Structural breaks at the return of NIR and the move of Sulu.
        if r in ["06", "07", "18", "09", "15"]:
            continue
        for name in ["rice", "corn", "dry", "white", "yellow"]:
            quarterly = name in ("rice", "corn")
            s, t, rows = (4, "q", crops) if quarterly else (12, "m", months)
            pts = {
                x["y"] * s + x[t] - 1: x[name]
                for x in rows
                if x["r"] == r and x[t] and x.get(name) is not None
            }
            if not pts:
                continue
            # Avoid projecting an old, discontinued regional series.
            newest = max(
                x["y"] * s + x[t] - 1
                for x in rows
                if x["r"] == "00" and x[t] and x.get(name) is not None
            )
            if max(pts) != newest:
                continue
            result = evaluate(pts, s)
            if result:
                out[r + name] = result
    return out
