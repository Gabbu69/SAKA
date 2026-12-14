export const metrics = {
  rice: "Rice",
  corn: "Corn",
  riceHa: "Rice area",
  cornHa: "Corn area",
  riceYield: "Rice yield",
  cornYield: "Corn yield",
  dry: "Dry palay",
  white: "White corn",
  yellow: "Yellow corn",
  mm: "Rainfall",
};
export type Metric = keyof typeof metrics;
export type Value = number | null;
export type Obs = { r: string; y: number; q?: number; m?: number } & Partial<
  Record<Metric, Value>
>;
export type Score = { mae: number; rmse: number };
export type Model = {
  start: string;
  period: string;
  value: number;
  low: number;
  high: number;
  scores: Record<string, Score>;
  tests: {
    period: string;
    actual: number;
    model: number;
    season: number;
    last?: number;
  }[];
};
export type Data = {
  regions: Record<string, string>;
  crops: Obs[];
  months: Obs[];
  models: Record<string, Model>;
  checked: string;
  hash: string;
};
export type Crop = "both" | "rice" | "corn";
export type Grid = {
  name: string;
  cols: string[];
  rows: (string | number | null)[][];
};
export const green = "#118458",
  gold = "#e8a328",
  blue = "#4788ba",
  teal = "#369b97";
export const colors: Record<string, string> = {
  rice: green,
  corn: gold,
  riceHa: green,
  cornHa: gold,
  riceYield: green,
  cornYield: gold,
  dry: green,
  yellow: gold,
  white: blue,
  mm: blue,
};
export const number = (v: Value | undefined, p = 2) =>
  v == null ? "—" : v.toLocaleString("en-US", { maximumFractionDigits: p });
export const short = (n: Value | undefined) =>
  n == null
    ? "—"
    : n >= 1e6
      ? (n / 1e6).toFixed(2) + "M"
      : n >= 10000
        ? (n / 1000).toFixed(1) + "K"
        : number(n);
export const months = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(
  " ",
);
export function period(o: Obs) {
  return o.q
    ? o.y + " Q" + o.q
    : o.m
      ? o.y + "-" + String(o.m).padStart(2, "0")
      : String(o.y);
}
export const cropLabels = {
  both: "Rice & corn",
  rice: "Rice (palay)",
  corn: "Corn",
};
export const keys = (crop: Crop): Metric[] =>
  crop === "both" ? ["rice", "corn"] : [crop];
export const prices = (crop: Crop): Metric[] =>
  crop === "both"
    ? ["dry", "yellow", "white"]
    : crop === "rice"
      ? ["dry"]
      : ["yellow", "white"];
export function total(o: Obs | undefined, crop: Crop, area = false): Value {
  const fields = keys(crop).map((k) => o?.[(k + (area ? "Ha" : "")) as Metric]);
  return fields.some((v) => v == null)
    ? null
    : fields.reduce<number>((s, v) => s + (v ?? 0), 0);
}
export function ratio(o: Obs | undefined, c: Crop) {
  const ha = total(o, c, true),
    v = total(o, c);
  return ha && v != null ? v / ha : null;
}
export function pct(v: Value, b: Value) {
  return v != null && b ? (v / b - 1) * 100 : null;
}
export function grid(
  name: string,
  rows: Obs[],
  ks: Metric[],
  regions: Data["regions"],
): Grid {
  return {
    name,
    cols: [
      "Region",
      "Period",
      ...ks.map(
        (k) =>
          metrics[k] +
          (k === "mm"
            ? " (mm)"
            : k.endsWith("Ha")
              ? " (ha)"
              : k.endsWith("Yield")
                ? " (t/ha)"
                : prices("both").includes(k)
                  ? " (PHP/kg)"
                  : " (t)"),
      ),
    ],
    rows: rows.map((o) => [
      regions[o.r],
      period(o),
      ...ks.map((k) => o[k] ?? null),
    ]),
  };
}
export function corr(xs: number[], ys: number[]) {
  const avg = (a: number[]) => a.reduce((s, x) => x + s, 0) / a.length;
  const dev = (a: number[]) => a.map((x) => x - avg(a));
  const dot = (x: number[], y: number[]) =>
    x.reduce((s, a, i) => s + a * y[i], 0);
  const a = dev(xs),
    b = dev(ys),
    scale = Math.sqrt(dot(a, a) * dot(b, b));
  return xs.length >= 5 && scale ? dot(a, b) / scale : null;
}
export const sourceInfo = [
  [
    "Production",
    "PSA OpenSTAT · 0012E4EVCP0",
    "https://openstat.psa.gov.ph/PXWeb/pxweb/en/DB/DB__2E__CS/0012E4EVCP0.px/",
  ],
  [
    "Harvested area",
    "PSA OpenSTAT · 0022E4EAHC0",
    "https://openstat.psa.gov.ph/PXWeb/pxweb/en/DB/DB__2E__CS/0022E4EAHC0.px/",
  ],
  [
    "Farmgate prices",
    "PSA OpenSTAT · 0032M4AFN01",
    "https://openstat.psa.gov.ph/PXWeb/pxweb/en/DB/DB__2M__NFG/0032M4AFN01.px/",
  ],
  [
    "Rainfall estimates",
    "WFP · CHIRPS via HDX",
    "https://data.humdata.org/dataset/phl-rainfall-subnational",
  ],
  [
    "Regional boundaries",
    "James Faeldon · PSGC 3Q 2026",
    "https://github.com/faeldon/philippines-json-maps",
  ],
];
export const baselineNames: Record<string, string> = {
  model: "Ridge regression",
  season: "Same period last year",
  last: "Previous month",
};
export function modelGrid(m: Model, k: Metric): Grid {
  const monthly = prices("both").includes(k);
  return {
    name: metrics[k] + " tests " + (monthly ? "PHP per kg" : "tonnes"),
    cols: [
      "Period",
      "Recorded",
      "Model",
      "Prior year",
      ...(monthly ? ["Prev. month"] : []),
      "Abs. error",
    ],
    rows: m.tests.map((t) => [
      t.period,
      t.actual,
      t.model,
      t.season,
      ...(monthly ? [t.last ?? null] : []),
      +Math.abs(t.actual - t.model).toFixed(2),
    ]),
  };
}
export const harvestKeys = (crop: Crop) =>
  keys(crop).flatMap((k) => [k, k + "Ha", k + "Yield"]) as Metric[];
// Exact two-factor identity. Assign the interaction to yield by using current-year area.
export function breakdown(current: Obs, previous: Obs, crop: Crop): Grid {
  const rows: Grid["rows"] = [];
  for (const k of keys(crop)) {
    if (k !== "rice" && k !== "corn") continue;
    const a = total(previous, k, true),
      b = total(current, k, true),
      p = previous[k],
      q = current[k];
    if (!a || !b || p == null || q == null) continue;
    const area = ((b - a) * p) / a;
    rows.push(
      [metrics[k], current.y, q - p, area, q - p - area].map((n) =>
        typeof n === "number" ? +n.toFixed(2) : n,
      ),
    );
  }
  return {
    name: "Harvest change",
    cols: [
      "Crop",
      "Year",
      "Output change (t)",
      "Area effect (t)",
      "Yield effect (t)",
    ],
    rows,
  };
}
export function modelReport(db: Data, r: string, c: Crop): Grid[] {
  const selected = [...keys(c), ...prices(c)].filter((k) => db.models[r + k]);
  return [
    {
      name: "Next estimates",
      cols: ["Series", "Unit", "Period", "Model", "Low", "High", "MAE", "RMSE"],
      rows: selected.map((k) => {
        const m = db.models[r + k];
        return [
          metrics[k],
          prices(c).includes(k) ? "PHP/kg" : "t",
          m.period,
          m.value,
          m.low,
          m.high,
          m.scores.model.mae,
          m.scores.model.rmse,
        ];
      }),
    },
    ...selected.map((k) => modelGrid(db.models[r + k], k)),
  ];
}
