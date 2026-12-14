"use client";
import { useEffect, useState, useRef } from "react";
import {
  LayoutDashboard,
  Map as MapIcon,
  CloudRain,
  ChartNoAxesCombined,
  Database,
  BookOpen,
  Download,
  CalendarDays,
  MapPin,
  ChevronRight,
  PanelLeft,
  X,
  FileSpreadsheet,
  FileText,
  LandPlot,
  ArrowUpRight,
  Wheat,
  TrendingUp,
  Tags,
  ArrowRight,
  Sprout,
  LoaderCircle,
} from "lucide-react";
import {
  Data,
  Metric,
  Value,
  Obs,
  Crop,
  Grid,
  number,
  short,
  green,
  gold,
  teal,
  blue,
  metrics,
  keys,
  prices,
  harvestKeys,
  grid,
  colors,
  modelReport,
  months,
  cropLabels,
  period,
  total,
  ratio,
} from "./analytics";
import { Select, Change, Table } from "./controls";
import { breakdown } from "./analytics";
import { Spark, Plot } from "./Chart";
import MapPanel, { Ranked } from "./MapPanel";
import { Explorer, Climate, Forecasts, Sources } from "./Details";

const nav = [
  ["Overview", LayoutDashboard],
  ["Crop production", Sprout],
  ["Farmgate prices", Tags],
  ["Rainfall", CloudRain],
  ["Regional map", MapIcon],
  ["Forecasts", ChartNoAxesCombined],
  ["Data explorer", Database],
  ["Sources & methods", BookOpen],
] as const;
const pages = [
  "overview",
  "production",
  "prices",
  "rainfall",
  "map",
  "forecasts",
  "explorer",
  "sources",
];
const nouns = [
  "",
  "Harvest volumes, cultivated area and yield",
  "Prices received by farmers in pesos per kilogram",
  "Rainfall estimates and historical yield associations",
  "Explore production across the Philippines",
  "Production and price estimates with historical accuracy",
  "Inspect and export the records behind the charts",
  "Data coverage, calculations and update history",
];
const tones = [green, gold, blue, teal];
function Corn() {
  return (
    <svg
      width="21"
      height="21"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M7 14C6 7 8 2 12 2s6 5 5 12M4 10c9 4 10 8 8 12-5-1-8-4-8-12Zm16 0c0 7-2 10-8 12m0-6q3-4 8-6M10 5v7m4-7v7M7 8h10M8 11h8" />
    </svg>
  );
}
function Rank({
  ranked,
  db,
  r,
  select,
  more,
}: {
  ranked: Ranked[];
  db: Data;
  r: string;
  select: (r: string) => void;
  more?: () => void;
}) {
  const peak = ranked[0]?.v || 1;
  return (
    <section className="panel ranking">
      <div className="panelHead">
        <div>
          <h2>{more ? "Top producing regions" : "Production by region"}</h2>
          <p>Ranked by harvest volume</p>
        </div>
        {more && (
          <button className="textButton" onClick={more}>
            View all <ArrowRight size={15} />
          </button>
        )}
      </div>
      <div className="scroll">
        <table>
          <thead>
            <tr>
              <th>Region</th>
              <th>Production (t)</th>
              <th>YoY</th>
              {!more && (
                <>
                  <th>Area (ha)</th>
                  <th>Yield (t/ha)</th>
                </>
              )}
            </tr>
          </thead>
          <tbody>
            {ranked.slice(0, more ? 5 : undefined).map((a, i) => (
              <tr key={a.r} className={a.r === r ? "selected" : ""}>
                <td>
                  <button onClick={() => select(a.r === r ? "00" : a.r)}>
                    <span>{i + 1}</span>
                    {db.regions[a.r]}
                  </button>
                </td>
                <td>
                  <div className="barCell">
                    <div>
                      <i style={{ width: ((a.v ?? 0) * 100) / peak + "%" }} />
                    </div>
                    {number(a.v, 0)}
                  </div>
                </td>
                <td>
                  <Change v={a.v} b={a.prev} />
                </td>
                {!more && (
                  <>
                    <td>{number(a.area, 0)}</td>
                    <td>{number(a.yield)}</td>
                  </>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export default function Dashboard({ db }: { db: Data }) {
  const annual = db.crops.filter((o) => !o.q && o.y >= 2010);
  const years = annual.filter((o) => o.r === "00").map((o) => o.y);
  const latest = years.at(-1)!;
  const [page, go] = useState(0),
    [collapsed, collapse] = useState(false),
    [mobile, drawer] = useState(false);
  const [r, region] = useState("00"),
    [crop, changeCrop] = useState<Crop>("both"),
    [year, setYear] = useState(latest);
  const [periods, frequency] = useState("quarter"),
    [busy, exporting] = useState(false),
    [error, fail] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  const stamp = new Date(db.checked).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "Asia/Manila",
  });
  useEffect(() => {
    const sync = () => {
      go(Math.max(0, pages.indexOf(window.location.hash.slice(1))));
      drawer(false);
      window.scrollTo(0, 0);
    };
    sync();
    window.addEventListener("hashchange", sync);
    const escape = (e: KeyboardEvent) => {
      if (e.key === "Escape") drawer(false);
    };
    document.addEventListener("keydown", escape);
    return () => {
      window.removeEventListener("hashchange", sync);
      document.removeEventListener("keydown", escape);
    };
  }, []);
  function navigate(n: number) {
    drawer(false);
    window.location.hash = pages[n];
  }
  const name = r === "00" ? "All regions" : db.regions[r];
  const place = db.regions[r];
  const y = year,
    now = annual.find((o) => o.y === y && o.r === r);
  const historical = annual.filter((o) => o.r === r && o.y <= y);
  const obs = (a: number, q = 0): Obs =>
    db.crops.find((o) => o.y === a && o.r === r && o.q === q) ?? { r, y: a, q };
  const yearly = Array.from({ length: 10 }, (_, i) => obs(y - 9 + i));
  const quarterly = Array.from({ length: 12 }, (_, i) =>
    obs(y - 2 + Math.floor(i / 4), (i % 4) + 1),
  );
  const monthly: Obs[] = months.map(
    (_, i) =>
      db.months.find((o) => o.r === r && o.y === y && o.m === i + 1) ?? {
        r,
        y,
        m: i + 1,
      },
  );
  const rank: Ranked[] = annual
    .filter((x) => x.y === y && x.r !== "00")
    .map((x) => ({
      r: x.r,
      v: total(x, crop),
      prev:
        y === 2025 && ["06", "07", "18"].includes(x.r)
          ? null
          : total(
              annual.find((t) => t.r === x.r && t.y === y - 1),
              crop,
            ),
      area: total(x, crop, true),
      yield: ratio(x, crop),
    }))
    .sort((a, b) => (b.v ?? -1) - (a.v ?? -1));
  const trend = periods === "quarter" ? quarterly : yearly;
  const cs = keys(crop),
    ps = prices(crop);
  const annualKeys = harvestKeys(crop);
  const priceGrid = grid("Farmgate prices", monthly, ps, db.regions);
  const focus = page === 5 || page === 7;
  const [exploreYear, explore] = useState(String(year));
  const expYear = exploreYear === "all" ? 0 : +exploreYear;
  const tabRows = (rows: Obs[]) =>
    rows
      .filter((o) => (r === "00" || o.r === r) && (!expYear || o.y === expYear))
      .reverse();
  const explorer =
    page === 6
      ? [
          grid("Annual crops", tabRows(annual), annualKeys, db.regions),
          grid(
            "Quarterly crops",
            tabRows(db.crops.filter((o) => o.q && o.y >= 2010)),
            annualKeys,
            db.regions,
          ),
          grid(
            "Monthly prices",
            tabRows(db.months.filter((o) => o.m)),
            ps,
            db.regions,
          ),
          grid(
            "Monthly rainfall",
            tabRows(db.months.filter((o) => o.m)),
            ["mm"],
            db.regions,
          ),
          grid(
            "Annual prices and rain",
            tabRows(db.months.filter((o) => !o.m)),
            [...ps, "mm"],
            db.regions,
          ),
        ]
      : [];
  const selectedAnnual = grid(
    "Annual harvests",
    db.crops.filter(
      (o) => o.r === r && !o.q && o.y <= y && o.y >= Math.min(2010, y - 9),
    ),
    annualKeys,
    db.regions,
  );
  const rankingGrid: Grid = {
    name: "Regional comparison",
    cols: [
      "Region",
      "Year",
      "Production (t)",
      "Prior year (t)",
      "Area (ha)",
      "Yield (t per ha)",
    ],
    rows: rank.map((x) => [
      db.regions[x.r],
      y,
      x.v,
      x.prev,
      x.area,
      x.yield == null ? null : +x.yield.toFixed(4),
    ]),
  };
  const report =
    page === 6
      ? explorer
      : page === 5
        ? modelReport(db, r, crop)
        : page === 4
          ? [rankingGrid]
          : page === 3
            ? [
                grid("Monthly rainfall", monthly, ["mm"], db.regions),
                grid(
                  "Annual rainfall",
                  db.months.filter((o) => o.r === r && !o.m && o.y <= y),
                  ["mm"],
                  db.regions,
                ),
                selectedAnnual,
              ]
            : page === 2
              ? [
                  priceGrid,
                  grid(
                    "Annual prices",
                    db.months.filter((o) => o.r === r && !o.m && o.y <= y),
                    ps,
                    db.regions,
                  ),
                ]
              : [
                  selectedAnnual,
                  grid("Quarterly harvests", quarterly, annualKeys, db.regions),
                  rankingGrid,
                  ...(page === 0 ? [priceGrid] : []),
                ];
  const reportTitle = [
    nav[page][0],
    page === 4 ? "Philippines" : page === 6 ? name : place,
    cropLabels[crop],
    page === 5 ? "Latest" : page === 6 ? expYear || "All years" : year,
  ].join(" · ");
  async function submit(format: "xlsx" | "pdf") {
    exporting(true);
    fail("");
    try {
      await (
        await import("./export")
      ).download(format, reportTitle, report, stamp);
      dialog.current?.close();
    } catch (e) {
      console.error(e);
      fail("Export failed. Please try again.");
    } finally {
      exporting(false);
    }
  }
  const plot = (
    title: string,
    rows: Obs[],
    fields: Metric[],
    unit: string,
    sub: string,
    bar = false,
  ) => (
    <Plot
      title={title}
      subtitle={sub}
      labels={rows.map((o) => (o.m ? months[o.m - 1] : period(o)))}
      lines={fields.map((k) => ({
        name: k === "rice" ? "Rice (palay)" : metrics[k],
        color: colors[k],
        values: rows.map((o) => o[k] ?? null),
      }))}
      unit={unit}
      grid={grid(title, rows, fields, db.regions)}
      initialBars={bar}
    />
  );
  const trendChart = (
    <Plot
      title="Production trends"
      subtitle={
        "Metric tonnes · " + (periods === "quarter" ? y - 2 : y - 9) + "–" + y
      }
      labels={trend.map(period)}
      lines={cs.map((k) => ({
        name: k === "rice" ? "Rice (palay)" : "Corn",
        values: trend.map((o) => o[k] ?? null),
        color: colors[k],
      }))}
      unit="t"
      grid={grid("Production trends", trend, cs, db.regions)}
      extra={
        <Select
          label="Time interval"
          value={periods}
          onChange={frequency}
          options={{ quarter: "Quarterly", annual: "Annual" }}
        />
      }
    />
  );
  const map = (
    <MapPanel
      year={y}
      selected={r}
      regions={db.regions}
      ranked={rank}
      choose={region}
      expand={page === 4 ? undefined : () => navigate(4)}
    />
  );
  const priceChart = plot(
    "Farmgate prices",
    monthly,
    ps,
    "₱/kg",
    "Pesos per kilogram · " + y,
  );
  const rankTable = (
    <Rank
      db={db}
      ranked={rank}
      r={r}
      select={region}
      more={page === 4 ? undefined : () => navigate(4)}
    />
  );
  const both = crop === "both";
  const cards: [
    string,
    string,
    typeof Wheat | typeof Corn,
    (x: Obs) => Value,
  ][] = [
    [
      both
        ? "Rice production"
        : crop === "rice"
          ? "Rice production"
          : "Corn production",
      "t",
      crop === "corn" ? Corn : Wheat,
      (o) => total(o, crop === "corn" ? "corn" : "rice"),
    ],
    both
      ? ["Corn production", "t", Corn, (o) => o.corn ?? null]
      : [
          "Farmgate price",
          "₱/kg",
          Tags,
          (o) =>
            db.months.find((x) => x.r === r && x.y === o.y && !x.m)?.[
              crop === "rice" ? "dry" : "yellow"
            ] ?? null,
        ],
    ["Harvested area", "ha", LandPlot, (o) => total(o, crop, true)],
    ["Average yield", "t/ha", TrendingUp, (o) => ratio(o, crop)],
  ];
  const breaks = ["06", "07", "18"].includes(r) && y === 2025;
  const changes = breakdown(obs(y), obs(y - 1), crop);
  const showChanges = !breaks && changes.rows.length > 0;
  if (showChanges && page < 2) report.push(changes);
  const analysis = showChanges && (
    <section className="panel">
      <div className="panelHead">
        <div>
          <h2>What changed the harvest?</h2>
          <p>
            {place} · {y} compared with {y - 1}
          </p>
        </div>
      </div>
      <div className="analysis">
        {changes.rows.map(([label, _, change, area, yieldEffect]) => {
          const delta = Number(change),
            ha = Number(area),
            productivity = Number(yieldEffect);
          return (
            <div key={label}>
              <b>
                {label}{" "}
                {delta === 0
                  ? "was unchanged"
                  : delta > 0
                    ? "rose by " + number(delta, 0) + " t"
                    : "fell by " + number(-delta, 0) + " t"}
              </b>
              <p>
                At the previous year’s yield, the change in harvested area would
                have {ha >= 0 ? "added" : "removed"} {number(Math.abs(ha), 0)}{" "}
                tonnes. The change in yield{" "}
                {productivity >= 0 ? "added" : "removed"}{" "}
                {number(Math.abs(productivity), 0)} tonnes at this year’s area.
              </p>
            </div>
          );
        })}
      </div>
    </section>
  );
  const stats = (
    <div className="cards">
      {cards.map(([title, unit, Icon, get], i) => {
        const values = yearly.map(get),
          v = values.at(-1) ?? null,
          prev = breaks ? null : (values.at(-2) ?? null);
        return (
          <section className={"panel metric tone" + i} key={title}>
            <div>
              <span>
                <Icon size={19} />
              </span>
              {title}
            </div>
            <strong title={number(v, 3) + " " + unit}>
              {unit === "₱/kg" && v != null ? "₱" : ""}
              {short(v)} <em>{unit === "₱/kg" ? "/kg" : unit}</em>
            </strong>
            <div className="comparison">
              <Change v={v} b={prev} />
              <small>
                {prev == null || v == null ? "Unavailable" : "vs " + (y - 1)}
              </small>
            </div>
            <Spark series={values} id={"s" + i} color={tones[i]} />
          </section>
        );
      })}
    </div>
  );
  const yearsMap = Object.fromEntries(
    years.map((t) => ["y" + t, String(t)]).reverse(),
  );
  return (
    <div
      className={
        "shell " + (collapsed ? "collapsed " : "") + (mobile ? "mobile" : "")
      }
    >
      {mobile && (
        <button
          className="shade"
          aria-label="Close navigation"
          onClick={() => drawer(false)}
        />
      )}
      <aside>
        <a className="brand" href="#overview" onClick={() => drawer(false)}>
          <svg
            width="36"
            height="42"
            viewBox="0 0 44 44"
            fill="currentColor"
            aria-hidden="true"
          >
            <path d="M22 18Q14 10 22 1Q30 10 22 18M20 27Q6 25 5 12Q20 15 20 27M24 27Q38 25 39 12Q24 15 24 27M20 42Q6 40 5 27Q20 30 20 42M24 42Q38 40 39 27Q24 30 24 42" />
          </svg>
          <span>SAKA</span>
        </a>
        <nav>
          {nav.map(([label, Icon], i) => (
            <div key={label}>
              {[0, 5, 7].includes(i) && (
                <h3>
                  {i === 0 ? "Workspace" : i === 5 ? "Analysis" : "Resources"}
                </h3>
              )}
              <a
                href={"#" + pages[i]}
                aria-current={i === page ? "page" : undefined}
                title={label}
                onClick={() => drawer(false)}
              >
                <Icon size={19} />
                <span>{label}</span>
              </a>
            </div>
          ))}
        </nav>
        <div className="fields" aria-hidden="true" />
        <button
          className="status"
          onClick={() => navigate(7)}
          title="View data sources"
        >
          <span className="dot" />
          <span>
            Data verified<small>Checked {stamp}</small>
          </span>
          <ChevronRight size={16} />
        </button>
      </aside>
      <div className="workspace">
        <header>
          <button
            className="collapseBtn"
            aria-label="Toggle navigation"
            onClick={() =>
              window.innerWidth <= 900 ? drawer(!mobile) : collapse(!collapsed)
            }
          >
            <PanelLeft size={19} />
            <span className="compactBrand">SAKA</span>
          </button>
          <span className="crumb">
            {page < 5 ? "Workspace" : page < 7 ? "Analysis" : "Resources"}{" "}
            <ChevronRight size={14} />
          </span>
          <b>{nav[page][0]}</b>
          {page !== 7 && (
            <button
              aria-label="Export report"
              className="primary"
              onClick={() => {
                fail("");
                dialog.current?.showModal();
              }}
            >
              <Download size={16} /> Export<span>report</span>
            </button>
          )}
        </header>
        <main key={page}>
          <div className="titlebar">
            <div>
              <h1>
                {page === 0
                  ? r === "00"
                    ? "National overview"
                    : place
                  : nav[page][0]}
              </h1>
              <p>
                {page === 0
                  ? (crop === "both"
                      ? "Rice and corn"
                      : crop === "rice"
                        ? "Rice"
                        : "Corn") +
                    " performance " +
                    (r === "00" ? "across the Philippines" : "in " + place)
                  : nouns[page]}
              </p>
            </div>
            {page !== 7 && (
              <div className="filters">
                <Select
                  icon={Wheat}
                  label="Crop"
                  value={crop}
                  onChange={(v) => changeCrop(v as Crop)}
                  options={cropLabels}
                />
                <Select
                  icon={MapPin}
                  label="Region"
                  value={"r" + r}
                  onChange={(v) => region(v.slice(1))}
                  options={
                    Object.fromEntries(
                      Object.entries(db.regions)
                        .sort((a, b) => a[0].localeCompare(b[0]))
                        .map(([k, v]) => [
                          "r" + k,
                          k === "00"
                            ? page === 5
                              ? "Philippines"
                              : "All regions"
                            : v,
                        ]),
                    ) as Record<string, string>
                  }
                />
                {!focus &&
                  (page === 6 ? (
                    <Select
                      icon={CalendarDays}
                      label="Year"
                      options={{
                        all: "All years",
                        ...Object.fromEntries(
                          Array.from(new Set(db.months.map((o) => o.y)))
                            .reverse()
                            .map((t) => ["y" + t, String(t)]),
                        ),
                      }}
                      value={exploreYear === "all" ? "all" : "y" + exploreYear}
                      onChange={(v) => {
                        const val = v.replace("y", "");
                        explore(val);
                        if (years.includes(+val)) setYear(+val);
                      }}
                    />
                  ) : (
                    <Select
                      icon={CalendarDays}
                      label="Year"
                      value={"y" + y}
                      onChange={(v) => {
                        setYear(+v.slice(1));
                        explore(v.slice(1));
                      }}
                      options={yearsMap}
                    />
                  ))}
              </div>
            )}
          </div>
          {r !== "00" &&
            [0, 1, 2, 3, 4].includes(page) &&
            (!now || breaks || ["06", "07", "18"].includes(r)) && (
              <div className="notice">
                {!now ? "No crop observations for this region and year. " : " "}
                Regional boundaries changed with Negros Island Region in 2025.
                Comparisons across the change are limited.
              </div>
            )}
          {page === 0 && (
            <>
              {stats}
              <div className="split home">
                {trendChart}
                {map}
              </div>
              <div className="equal">
                {rankTable}
                {priceChart}
              </div>
            </>
          )}
          {page === 1 && (
            <>
              {stats}
              {trendChart}
              <div className="equal">
                {plot(
                  "Harvested area",
                  yearly,
                  cs.map((k) => (k + "Ha") as Metric),
                  "ha",
                  "Hectares · annual",
                  true,
                )}
                {plot(
                  "Yield per hectare",
                  yearly,
                  cs.map((k) => (k + "Yield") as Metric),
                  "t/ha",
                  "Tonnes per hectare · annual",
                )}
              </div>
              <Explorer
                data={[
                  selectedAnnual,
                  grid("Quarterly harvests", quarterly, annualKeys, db.regions),
                ]}
                title="Harvest records"
              />
            </>
          )}
          {page === 2 && (
            <>
              <div className="equal">
                {priceChart}
                {plot(
                  "Annual prices",
                  yearly.map(
                    (o) =>
                      db.months.find(
                        (x) => x.r === r && !x.m && x.y === o.y,
                      ) ?? { r, y: o.y },
                  ),
                  ps,
                  "₱/kg",
                  "PSA annual prices · ₱/kg",
                )}
              </div>
              <p className="note">
                Dry palay is other variety at 14% moisture. Corn prices refer to
                mature grain. The 2024 corn survey change may affect
                comparisons.
              </p>
              <Explorer data={[priceGrid]} title="Monthly prices" />
            </>
          )}
          {page === 3 && (
            <Climate
              db={db}
              r={r}
              crop={crop}
              y={y}
              annual={historical}
              monthly={monthly}
            />
          )}
          {page === 4 && (
            <>
              <div className="mapLayout">
                {map}
                {rankTable}
              </div>
              <p className="note">
                Select a region to carry it into other views. Shading reflects
                relative production. Gray means no data. Map outlines follow
                2026 boundaries. Values follow the selected year.
              </p>
            </>
          )}
          {page === 5 && <Forecasts db={db} r={r} crop={crop} />}
          {page === 6 && (
            <>
              <Explorer data={explorer} key={r + crop + expYear} />
              <p className="note">
                All regions includes a separate Philippines total. Avoid adding
                the total to the regions. Recent figures may be preliminary.
                Exports include all five datasets for the chosen filters.
              </p>
            </>
          )}
          {page === 7 && <Sources db={db} stamp={stamp} />}
          {page < 2 && analysis}
          {page < 2 && (
            <p className="note">
              Rice refers to palay.{" "}
              {both
                ? "Area and yield combine both crops."
                : crop === "corn"
                  ? "The price card shows mature yellow corn."
                  : "The price card shows dry palay, other variety."}{" "}
              Annual changes use the previous year. The map and rankings compare
              all regions.
            </p>
          )}
          <footer>
            <span>SAKA · Philippine agricultural analytics</span>
            <a href="#sources">
              Data sources <ArrowUpRight size={14} />
            </a>
          </footer>
        </main>
      </div>
      <dialog ref={dialog} aria-label="Export report">
        <div className="panelHead">
          <h2>Export report</h2>
          <button
            className="iconBtn"
            aria-label="Close"
            onClick={() => dialog.current?.close()}
          >
            <X size={17} />
          </button>
        </div>
        <p>{reportTitle}</p>
        {report.some((g) => g.rows.length) ? (
          <>
            {(["xlsx", "pdf"] as const).map((format, i) => (
              <button
                className="download"
                disabled={busy}
                key={format}
                onClick={() => submit(format)}
              >
                {i ? <FileText /> : <FileSpreadsheet />}
                <span>
                  {i ? "PDF report" : "Excel workbook"}
                  <small>
                    {i
                      ? "Printable tables and sources"
                      : "Numeric data and source links"}
                  </small>
                </span>
                {busy ? (
                  <LoaderCircle className="spinner" />
                ) : (
                  <Download size={17} />
                )}
              </button>
            ))}
            <p role="status">
              {error ||
                (busy
                  ? "Preparing report…"
                  : report.length + " data tables · Checked " + stamp)}
            </p>
          </>
        ) : (
          <p>No records available for this selection.</p>
        )}
      </dialog>
    </div>
  );
}
