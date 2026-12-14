"use client";
import { useEffect, useRef, useState } from "react";
import { BarChart3, ChartSpline, Table2 } from "lucide-react";
import { Value, number, Grid } from "./analytics";
import { Table } from "./controls";

type Line = { name: string; color: string; values: Value[]; dash?: boolean };
export function Chart({
  labels,
  lines,
  unit,
  bars,
}: {
  labels: string[];
  lines: Line[];
  unit: string;
  bars: boolean;
}) {
  const el = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let active = true,
      dispose = () => {};
    async function paint() {
      const [core, charts, components, renderers] = await Promise.all([
        import("echarts/core"),
        import("echarts/charts"),
        import("echarts/components"),
        import("echarts/renderers"),
      ]);
      if (!active || !el.current) return;
      core.use([
        charts.BarChart,
        charts.LineChart,
        components.GridComponent,
        components.TooltipComponent,
        renderers.SVGRenderer,
      ]);
      const view = core.init(el.current, undefined, { renderer: "svg" });
      const draw = () => {
        const compact = view.getWidth() < 460;
        view.setOption(
          {
            animation: false,
            textStyle: { fontFamily: "Inter Variable, sans-serif" },
            grid: {
              left: 6,
              right: compact ? 12 : 22,
              top: 16,
              bottom: 5,
              containLabel: true,
            },
            tooltip: {
              trigger: "axis",
              confine: true,
              backgroundColor: "#103c30",
              borderWidth: 0,
              textStyle: { color: "white", fontSize: 12 },
              padding: 12,
              valueFormatter: (v: number) =>
                v == null ? "No data" : number(v) + " " + unit,
              axisPointer: { lineStyle: { color: "#8fa49a", type: "dashed" } },
            },
            xAxis: {
              type: "category",
              data: labels,
              axisTick: { show: false },
              axisLine: { show: false },
              boundaryGap: bars,
              axisLabel: {
                color: "#61746e",
                fontSize: 11,
                margin: 14,
                hideOverlap: true,
                interval: compact
                  ? Math.ceil(labels.length / 5) - 1
                  : labels.length > 14
                    ? Math.ceil(labels.length / 12) - 1
                    : 0,
                formatter: (s: string) =>
                  s.includes(" Q")
                    ? "Q" + s.slice(-1) + " ’" + s.slice(2, 4)
                    : s,
              },
            },
            yAxis: {
              type: "value",
              scale:
                !bars &&
                (lines.length === 1 ||
                  unit === "₱/kg" ||
                  lines.some((l) => l.dash)),
              splitNumber: 5,
              splitLine: { lineStyle: { color: "#dfe7e2", type: "dashed" } },
              axisLabel: {
                color: "#61746e",
                fontSize: 11,
                margin: 12,
                formatter: (n: number) =>
                  unit === "₱/kg"
                    ? "₱" + number(n)
                    : n >= 1e6
                      ? number(n / 1e6, 1) + "M"
                      : n >= 1000
                        ? number(n / 1000, 1) + "k"
                        : number(n),
              },
            },
            series: lines.map((l) => ({
              name: l.name,
              type: bars ? "bar" : "line",
              data: l.values,
              smooth: 0.23,
              smoothMonotone: "x",
              showSymbol: labels.length <= 16,
              symbol: "circle",
              symbolSize: compact ? 5 : 7,
              barMaxWidth: 34,
              lineStyle: {
                width: 2.8,
                color: l.color,
                type: l.dash ? "dashed" : "solid",
              },
              itemStyle: {
                color: l.color,
                borderColor: bars ? l.color : "#fff",
                borderWidth: bars ? 0 : 1.5,
                borderRadius: [4, 4, 0, 0],
              },
              areaStyle:
                bars || l.dash
                  ? undefined
                  : {
                      color: new core.graphic.LinearGradient(0, 0, 0, 1, [
                        { offset: 0, color: l.color + "39" },
                        { offset: 1, color: l.color + "02" },
                      ]),
                    },
            })),
          },
          true,
        );
      };
      draw();
      const observer = new ResizeObserver(() => {
        view.resize();
        draw();
      });
      observer.observe(el.current);
      dispose = () => {
        observer.disconnect();
        view.dispose();
      };
    }
    paint();
    return () => {
      active = false;
      dispose();
    };
  }, [labels, lines, bars, unit]);
  return (
    <div
      className="graph"
      ref={el}
      role="img"
      aria-label={
        lines.map((l) => l.name).join(" and ") +
        " in " +
        unit +
        ". Use table view for the values."
      }
    />
  );
}

export function Plot({
  title,
  subtitle,
  labels,
  lines,
  unit,
  grid,
  initialBars = false,
  extra,
}: {
  title: string;
  subtitle: string;
  labels: string[];
  lines: Line[];
  unit: string;
  grid: Grid;
  initialBars?: boolean;
  extra?: React.ReactNode;
}) {
  const [view, setView] = useState(initialBars ? 1 : 0);
  return (
    <section className="panel plot">
      <div className="panelHead">
        <div>
          <h2>{title}</h2>
          <p>{subtitle}</p>
        </div>
        <div className="switch">
          {[ChartSpline, BarChart3, Table2].map((Icon, i) => (
            <button
              key={i}
              aria-label={
                ["Line chart", "Bar chart", "Table view"][i] + " · " + title
              }
              aria-pressed={view === i}
              onClick={() => setView(i)}
            >
              <Icon size={16} />
            </button>
          ))}
        </div>
      </div>
      {view === 2 ? (
        <div className="plotTable">
          <Table grid={grid} />
        </div>
      ) : (
        <>
          <div className="legend">
            {lines.map((l) => (
              <span key={l.name}>
                <i style={{ backgroundColor: l.color }} />
                {l.name}
              </span>
            ))}
            {extra}
          </div>
          {lines.some((l) => l.values.some((v) => v != null)) ? (
            <Chart
              labels={labels}
              lines={lines}
              unit={unit}
              bars={view === 1}
            />
          ) : (
            <div className="graph empty">
              No observations for this selection.
            </div>
          )}
        </>
      )}
    </section>
  );
}

export function Spark({
  series,
  color,
  id,
}: {
  series: Value[];
  color: string;
  id: string;
}) {
  const values = series.filter((x): x is number => x != null);
  if (values.length < 2) return null;
  const min = Math.min(...values),
    range = Math.max(...values) - min || 1;
  const paths: string[] = [];
  let prev = false;
  series.forEach((v, i) => {
    if (v != null) {
      const xy =
        ((i * 94) / (series.length - 1)).toFixed(1) +
        "," +
        (31 - ((v - min) * 26) / range).toFixed(2);
      if (prev) paths[paths.length - 1] += " L" + xy;
      else paths.push("M" + xy);
    }
    prev = v != null;
  });
  return (
    <svg className="spark" viewBox="-1 0 97 39" aria-hidden="true">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop stopColor={color} stopOpacity=".23" />
          <stop offset="1" stopColor={color} stopOpacity=".01" />
        </linearGradient>
      </defs>
      {paths.map((p, i) => (
        <g key={i}>
          {paths.length === 1 && series[0] != null && series.at(-1) != null && (
            <path d={p + " L94,39 L0,39 Z"} fill={"url(#" + id + ")"} />
          )}
          <path
            d={p}
            stroke={color}
            strokeWidth="2"
            strokeLinejoin="round"
            strokeLinecap="round"
            fill="none"
          />
        </g>
      ))}
    </svg>
  );
}
