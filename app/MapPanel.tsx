import { useRef, useState } from "react";
import { Plus, Minus, Expand, LocateFixed } from "lucide-react";
import { Data, Value, short } from "./analytics";
import paths from "./regions.json";
const tones = ["#d5e9d7", "#9dceb0", "#60af87", "#25875f", "#075639"];
export type Ranked = {
  r: string;
  v: Value;
  prev: Value;
  area: Value;
  yield: Value;
};
export default function MapPanel({
  regions,
  ranked,
  selected,
  choose,
  expand,
  year,
}: {
  regions: Data["regions"];
  ranked: Ranked[];
  selected: string;
  choose: (v: string) => void;
  expand?: () => void;
  year: number;
}) {
  const [hover, setHover] = useState(""),
    [zoom, setZoom] = useState(1),
    [pos, setPos] = useState([50, 82]);
  const dragged = useRef(false);
  const peak = ranked[0]?.v || 1;
  const values = Object.fromEntries(ranked.map((x) => [x.r, x.v]));
  const focus = hover || (selected !== "00" ? selected : "");
  function move(z: number) {
    setZoom(z);
    if (z === 1) setPos([50, 82]);
  }
  function pick(r: string) {
    if (regions[r]) choose(r === selected ? "00" : r);
  }
  return (
    <section className="panel mapPanel">
      <div className="panelHead">
        <div>
          <h2>Regional production</h2>
          <p>Metric tonnes · {year}</p>
        </div>
        {expand ? (
          <button
            className="iconBtn"
            onClick={expand}
            aria-label="Expand regional map"
          >
            <Expand size={17} />
          </button>
        ) : (
          <button
            className="iconBtn"
            aria-label="Reset map"
            onClick={() => {
              move(1);
              choose("00");
            }}
          >
            <LocateFixed size={17} />
          </button>
        )}
      </div>
      <div className="mapArea">
        <svg
          viewBox={[
            pos[0] - 50 / zoom,
            pos[1] - 82 / zoom,
            100 / zoom,
            164 / zoom,
          ].join(" ")}
          aria-label="Philippines production by region"
          onMouseLeave={() => setHover("")}
          onPointerDown={(e) => {
            dragged.current = false;
            if (zoom === 1) return;
            const svg = e.currentTarget,
              start = svg.getScreenCTM()?.inverse();
            if (!start) return;
            const point = (x: number, y: number) =>
              new DOMPoint(x, y).matrixTransform(start);
            const a = point(e.clientX, e.clientY);
            const drag = (ev: PointerEvent) => {
              const b = point(ev.clientX, ev.clientY);
              if (
                Math.hypot(ev.clientX - e.clientX, ev.clientY - e.clientY) > 4
              )
                dragged.current = true;
              setPos([
                Math.max(0, Math.min(100, pos[0] + a.x - b.x)),
                Math.max(0, Math.min(164, pos[1] + a.y - b.y)),
              ]);
            };
            window.addEventListener("pointermove", drag);
            const stop = () => {
              window.removeEventListener("pointermove", drag);
            };
            window.addEventListener("pointerup", stop, { once: true });
            window.addEventListener("pointercancel", stop, { once: true });
          }}
          style={{ touchAction: zoom > 1 ? "none" : "pan-y" }}
        >
          {Object.entries(paths).map(([k, d]) => {
            const v = values[k],
              name = regions[k] || "Metro Manila";
            return (
              <path
                key={k}
                tabIndex={regions[k] ? 0 : undefined}
                role="button"
                aria-label={
                  name +
                  " " +
                  (v == null ? "No observation" : short(v) + " tonnes")
                }
                onFocus={() => setHover(k)}
                onBlur={() => setHover("")}
                onMouseEnter={() => setHover(k)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    pick(k);
                  }
                }}
                onClick={() => {
                  if (!dragged.current) pick(k);
                }}
                d={d}
                fillRule="evenodd"
                fill={
                  focus === k
                    ? "#e6ab38"
                    : v == null
                      ? "#d6dfdb"
                      : tones[Math.min(4, Math.floor(Math.sqrt(v / peak) * 5))]
                }
                stroke="#fff"
                strokeWidth=".26"
                strokeLinejoin="round"
              />
            );
          })}
        </svg>
        <div className="zoom">
          <button
            aria-label="Zoom in"
            disabled={zoom >= 3}
            onClick={() => move(zoom + 0.5)}
          >
            <Plus />
          </button>
          <button
            aria-label="Zoom out"
            disabled={zoom === 1}
            onClick={() => move(zoom - 0.5)}
          >
            <Minus />
          </button>
        </div>
        {focus && (
          <div className="mapTooltip">
            {regions[focus] || "Metro Manila"}
            <b>
              {values[focus] != null ? short(values[focus]) + " t" : "No data"}
            </b>
          </div>
        )}
        <div className="scale">
          Low{" "}
          <span>
            {tones.map((t) => (
              <i key={t} style={{ background: t }} />
            ))}
          </span>
          High
        </div>
      </div>
    </section>
  );
}
