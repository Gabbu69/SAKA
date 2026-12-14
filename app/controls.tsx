import { Grid, number, Value, pct } from "./analytics";
import {
  ChevronDown,
  ArrowUpRight,
  ArrowDownRight,
  LucideIcon,
} from "lucide-react";
export function Select({
  icon: Icon,
  label,
  value,
  options,
  onChange,
}: {
  icon?: LucideIcon;
  label: string;
  value: string;
  options: Record<string, string>;
  onChange: (v: string) => void;
}) {
  return (
    <label className="select">
      {Icon && <Icon size={16} />}
      <span>{options[value]}</span>
      <ChevronDown size={15} />
      <select
        aria-label={label}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      >
        {Object.entries(options).map(([v, t]) => (
          <option key={v} value={v}>
            {t}
          </option>
        ))}
      </select>
    </label>
  );
}
export function Table({ grid }: { grid: Grid }) {
  return (
    <div className="scroll" tabIndex={0}>
      <table aria-label={grid.name}>
        <thead>
          <tr>
            {grid.cols.map((c) => (
              <th key={c}>{c}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {grid.rows.map((row, i) => (
            <tr key={i}>
              {row.map((v, j) => (
                <td key={j}>
                  {typeof v === "number" ? number(v, 4) : (v ?? "—")}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {!grid.rows.length && <p className="empty">No matching records.</p>}
    </div>
  );
}
export function Change({ v, b }: { v: Value; b: Value }) {
  const p = pct(v, b);
  if (p == null) return <small>—</small>;
  const Arrow = p >= 0 ? ArrowUpRight : ArrowDownRight;
  return (
    <span className={"delta " + (p < 0 ? "down" : "")}>
      <Arrow size={14} strokeWidth={2.4} />
      {number(Math.abs(p), 1)}%
    </span>
  );
}
