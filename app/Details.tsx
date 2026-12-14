import { useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Search,
  Database,
  ExternalLink,
  Target,
} from "lucide-react";
import {
  Data,
  Metric,
  Grid,
  Obs,
  modelGrid,
  baselineNames,
  number,
  metrics,
  prices,
  sourceInfo,
  green,
  gold,
  months,
  colors,
  grid,
  keys,
  Crop,
  corr,
  period,
} from "./analytics";
import { Table, Select } from "./controls";
import { Plot } from "./Chart";

export function Explorer({
  data,
  title = "Data explorer",
}: {
  data: Grid[];
  title?: string;
}) {
  const [tab, setTab] = useState(0),
    [search, setSearch] = useState(""),
    [page, setPage] = useState(0);
  const g = data[tab] ?? data[0],
    rows = g.rows.filter((row) =>
      row.join(" ").toLowerCase().includes(search.toLowerCase()),
    );
  const last = Math.max(0, Math.ceil(rows.length / 12) - 1),
    p = Math.min(page, last);
  return (
    <section className="panel">
      <div className="panelHead wrap">
        <div>
          <h2>{title}</h2>
          <p>{number(rows.length)} records · “—” indicates missing data</p>
        </div>
        <div className="tools">
          <label className="search">
            <Search size={16} />
            <input
              aria-label="Search records"
              placeholder="Search records"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(0);
              }}
            />
          </label>
          {data.length > 1 && (
            <Select
              label="Dataset"
              options={Object.fromEntries(data.map((a, i) => [i, a.name]))}
              value={String(tab)}
              onChange={(v) => {
                setTab(+v);
                setPage(0);
                setSearch("");
              }}
            />
          )}
        </div>
      </div>
      <Table grid={{ ...g, rows: rows.slice(p * 12, p * 12 + 12) }} />
      <div className="pager">
        <span>
          Page {p + 1} of {last + 1}
        </span>
        <button
          aria-label="Previous page"
          className="iconBtn"
          onClick={() => setPage(p - 1)}
          disabled={!p}
        >
          <ChevronLeft />
        </button>
        <button
          aria-label="Next page"
          className="iconBtn"
          onClick={() => setPage(p + 1)}
          disabled={p === last}
        >
          <ChevronRight />
        </button>
      </div>
    </section>
  );
}
export function Forecasts({
  db,
  r,
  crop,
}: {
  db: Data;
  r: string;
  crop: Crop;
}) {
  const ks = [...keys(crop), ...prices(crop)];
  const [selected, set] = useState(ks.find((k) => db.models[r + k]) ?? ks[0]);
  const k = ks.includes(selected) ? selected : ks[0],
    m = db.models[r + k],
    monthly = prices("both").includes(k);
  const unit = monthly ? "₱/kg" : "t";
  const names = Object.fromEntries(
    ks.map((x) => [
      x,
      metrics[x] + (prices("both").includes(x) ? " price" : " production"),
    ]),
  );
  const labels = m?.tests.map((t) => t.period);
  const winner =
    m && Object.entries(m.scores).sort((a, b) => a[1].mae - b[1].mae)[0][0];
  return (
    <>
      <section className="panel prediction">
        <div className="panelHead wrap">
          <div>
            <h2>Next unreported {monthly ? "month" : "quarter"}</h2>
            <p>
              {db.regions[r]} · {names[k]} · {unit}
            </p>
          </div>
          <Select
            label="Forecast series"
            value={k}
            onChange={(v) => set(v as Metric)}
            options={names}
          />
        </div>
        {m ? (
          <div className="statrow">
            <div>
              <small>Estimate · {m.period}</small>
              <strong>
                {monthly ? m.value.toFixed(2) : number(m.value)} <em>{unit}</em>
              </strong>
            </div>
            <div>
              <small>Historical error range</small>
              <strong>
                {number(m.low)} – {number(m.high)}
              </strong>
            </div>
            <div>
              <small>Last record · {labels.at(-1)}</small>
              <strong>
                {monthly
                  ? m.tests.at(-1)?.actual.toFixed(2)
                  : number(m.tests.at(-1)?.actual)}{" "}
                <em>{unit}</em>
              </strong>
            </div>
          </div>
        ) : (
          <p className="explain">
            Forecast withheld. This series has gaps, a boundary change or too
            little recent history. Choose another region or the Philippines.
          </p>
        )}
      </section>
      {m && (
        <>
          <div className="split">
            <Plot
              title="Forecast vs. actual"
              subtitle={m.tests.length + " historical tests · " + unit}
              labels={labels}
              lines={[
                {
                  name: "Recorded",
                  color: green,
                  values: m.tests.map((x) => x.actual),
                },
                {
                  name: "Predicted",
                  color: gold,
                  values: m.tests.map((x) => x.model),
                  dash: true,
                },
              ]}
              unit={unit}
              grid={modelGrid(m, k)}
            />
            <section className="panel">
              <div className="panelHead">
                <div>
                  <h2>Forecast accuracy</h2>
                  <p>Lower errors are better · {unit}</p>
                </div>
                <Target size={19} />
              </div>
              <Table
                grid={{
                  name: "Evaluation",
                  cols: ["Method", "MAE", "RMSE"],
                  rows: Object.entries(m.scores).map(([name, x]) => [
                    baselineNames[name],
                    x.mae,
                    x.rmse,
                  ]),
                }}
              />
              <p className="explain">
                <b>{baselineNames[winner]}</b> had the smallest mean absolute
                error. RMSE gives larger errors more weight.
              </p>
            </section>
          </div>
          <section className="panel text">
            <h2>How to read this forecast</h2>
            <p>
              Ridge regression uses only earlier values from {m.start} onward.
              Each test advances one period using revised history. The range
              adds and subtracts the 90th percentile of past absolute errors,
              bounded at zero. It is not a guarantee of future accuracy.
            </p>
            <p>
              Release dates differ. An estimate may refer to a period already
              underway or over.{" "}
              {monthly
                ? "The 2024 corn survey change may affect comparability."
                : "Recent production figures may be preliminary."}
            </p>
          </section>
        </>
      )}
    </>
  );
}
export function Climate({
  db,
  r,
  crop,
  y,
  annual,
  monthly,
}: {
  db: Data;
  r: string;
  crop: Crop;
  y: number;
  annual: Obs[];
  monthly: Obs[];
}) {
  const totals = db.months.filter(
    (x) => x.r === r && !x.m && x.y <= y && x.mm != null,
  );
  return (
    <>
      <Plot
        title="Monthly rainfall"
        subtitle={"CHIRPS estimates · millimetres · " + y}
        unit="mm"
        initialBars
        labels={months}
        lines={[
          {
            name: "Rainfall",
            color: colors.mm,
            values: monthly.map((x) => x.mm ?? null),
          },
        ]}
        grid={grid("Rainfall", monthly, ["mm"], db.regions)}
      />
      <div className="equal">
        {keys(crop).map((k) => {
          const pairs = annual
            .map((a) => ({
              mm: totals.find((t) => t.y === a.y)?.mm,
              v: a[(k + "Yield") as Metric],
            }))
            .filter((a) => a.mm != null && a.v != null);
          const coef = corr(
            pairs.map((a) => a.mm!),
            pairs.map((a) => a.v!),
          );
          return (
            <section className="panel text" key={k}>
              <h2>Rainfall and {metrics[k].toLowerCase()} yield</h2>
              <strong className="big">
                {coef == null ? "Insufficient data" : "r = " + number(coef, 3)}
              </strong>
              <p>
                Pearson correlation across {pairs.length} matched annual
                observations since 2010. This describes a linear association.
                Planting dates, irrigation and other factors can also affect
                yield.
              </p>
            </section>
          );
        })}
      </div>
      <p className="note">
        Only complete months and years are shown. Rainfall is estimated across
        each region, including land outside farms. Boundary mismatches appear as
        gaps.
      </p>
    </>
  );
}

export function Sources({ db, stamp }: { db: Data; stamp: string }) {
  const last = (k: Metric) => {
    const obs = (["rice", "corn", "riceHa"].includes(k) ? db.crops : db.months)
      .filter((o) => o.r === "00" && (o.m || o.q) && o[k] != null)
      .at(-1);
    return obs ? period(obs) : "—";
  };
  return (
    <>
      <section className="panel">
        <div className="panelHead">
          <div>
            <h2>Source register</h2>
            <p>National reporting periods · checked {stamp}</p>
          </div>
          <Database size={19} />
        </div>
        {sourceInfo.map(([name, by, url], i) => (
          <a
            className="source"
            key={name}
            href={url}
            target="_blank"
            rel="noreferrer"
          >
            <div>
              <b>{name}</b>
              <p>{by}</p>
            </div>
            <span>
              {
                [
                  last("rice"),
                  last("riceHa"),
                  "Palay " +
                    last("dry") +
                    " · White " +
                    last("white") +
                    " · Yellow " +
                    last("yellow"),
                  last("mm"),
                  "2026 Q3",
                ][i]
              }
            </span>
            <ExternalLink size={16} />
          </a>
        ))}
      </section>
      <section className="panel text">
        <h2>Measures and coverage</h2>
        <p>
          <b>Rice refers to palay.</b> Production is in metric tonnes. Harvested
          hectares count each harvest. Yield divides production by harvested
          area. The summary uses published annual totals and compares with the
          prior year. Partial years remain available in the explorer.
        </p>
        <p>
          <b>Prices</b> are Philippine pesos per kilogram at the farmgate. Dry
          palay is the PSA “Other Variety” grade at 14% moisture. The corn
          series cover mature white and yellow grain. The 2024 survey change may
          affect corn comparisons.
        </p>
        <p>
          <b>Boundaries.</b> The map uses 2026 outlines for orientation.
          Statistics follow each reporting period. Negros Island Region affects
          Western and Central Visayas from 2025. Sulu affects BARMM and
          Zamboanga Peninsula in 2026. NCR has no crop series. The app
          suppresses forecasts across these breaks.
        </p>
        <p>
          <b>Rainfall.</b> SAKA sums three final WFP CHIRPS intervals per month
          and requires twelve complete months per annual estimate. National
          estimates weight regional means by pixel count. WFP data are adapted
          under CC BY.{" "}
          <a
            href={
              (process.env.NEXT_PUBLIC_SAKA_BASE || "") + "/map-license.txt"
            }
            target="_blank"
          >
            Map license
          </a>
          .
        </p>
        <p>
          <b>Updates.</b> Each published version uses a verified snapshot. The
          check date records when the sources were checked. Reporting periods
          vary by series. Dataset ID {db.hash.slice(0, 12)}.{" "}
          <a
            href="https://github.com/Gabbu69/SAKA/blob/main/CASE_STUDY.md"
            target="_blank"
            rel="noreferrer"
          >
            Read the analysis
          </a>
          .
        </p>
      </section>
    </>
  );
}
