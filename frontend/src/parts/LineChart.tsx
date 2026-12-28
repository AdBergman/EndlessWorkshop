import { memo, useLayoutEffect, useMemo, useRef, useState, type MouseEvent, type PointerEvent, type RefObject } from "react";
import { apart, roundBetween, valuesAtTheSide } from "./chartScale";
import styles from "./LineChart.module.css";

export interface ChartLine {
  id: string;
  name: string;
  color: string;
  /** Tells lines of one colour apart: "7 5". */
  dash?: string;
  isThick?: boolean;
  /** From left to right. Null: there is no value here, and the line stops. */
  points: { x: number; y: number | null }[];
}

interface LineChartProps {
  /** What it shows, for who does not see it. */
  label: string;
  /** What is counted from left to right: "Turn". */
  xName: string;
  lines: ChartLine[];
  from: number;
  to: number;
  /** Where the reader is. The page says the values there. */
  at: number;
  onAt: (x: number) => void;
  /** What a screen reader is told there. */
  says: string;
  /** This one stands out, and the others step back. */
  strong?: string;
}

/** Half of the round thing on the slider, so that it stands exactly under the line in the chart. */
const thumb = 10;
const top = 26;
const bottom = 26;
const nameHeight = 16;

/** Lines over time with a slider under them: the mouse, a finger and the arrow keys all lead to the values of one place. */
export function LineChart({ label, xName, lines, from, to, at, onAt, says, strong }: LineChartProps) {
  const box = useRef<HTMLDivElement>(null);
  const width = useWidth(box);
  const isNarrow = width < 640;
  const height = isNarrow ? 260 : 420;

  const [lowest, values] = useMemo(() => {
    const all = lines.flatMap(({ points }) => points.flatMap(({ y }) => y ?? []));
    const lowest = Math.min(0, ...all);
    return [lowest, valuesAtTheSide(lowest, Math.max(0, ...all))];
  }, [lines]);
  const inWords = values.map((value) => value.toLocaleString("en"));
  const left = 14 + 7.5 * Math.max(...inWords.map((words) => words.length));
  // A narrow window has no room for names beside the lines. There the list under the chart has the key to them.
  const right = isNarrow ? 14 : 24 + 7.2 * Math.max(8, ...lines.map(({ name }) => name.length));
  const plot = { left, right: width - right, top, bottom: height - bottom };
  const xOf = (x: number) => plot.left + ((x - from) / Math.max(1, to - from)) * (plot.right - plot.left);
  const yOf = (y: number) => plot.bottom - ((y - lowest) / (values.at(-1)! - lowest)) * (plot.bottom - plot.top);

  const drawn = lines.map((line) => ({ ...line, ends: line.points.findLast(({ y }) => y !== null), here: line.points.find(({ x }) => x === at)?.y ?? null }));
  const named = isNarrow ? [] : drawn.flatMap(({ ends, ...line }) => (ends && ends.y !== null ? [{ ...line, x: ends.x, y: yOf(ends.y) }] : []));
  const atTheEnd = named.filter(({ x }) => x === to);
  const places = apart(atTheEnd.map(({ y }) => y), nameHeight, plot.top, plot.bottom);

  // Those that stop earlier have their name where they stop, unless it would cover another one. The list has it, too.
  const stopped = named
    .filter(({ x }) => x !== to)
    .filter((one, index, all) => !all.slice(0, index).some((other) => Math.abs(other.y - one.y) < nameHeight && Math.abs(xOf(other.x) - xOf(one.x)) < 130));

  const landed = useRef({ x: 0, y: 0 });
  const move = (event: PointerEvent<SVGSVGElement>) => {
    const [aside, along] = [event.clientX - landed.current.x, event.clientY - landed.current.y].map(Math.abs);
    // This finger scrolls the page. The browser tells of its first steps, too.
    if (event.pointerType === "touch" && aside <= along) return;
    go(event);
  };
  const go = (event: MouseEvent<SVGSVGElement>) => {
    const place = event.clientX - event.currentTarget.getBoundingClientRect().left;
    const x = Math.round(from + ((place - plot.left) / (plot.right - plot.left)) * (to - from));
    onAt(Math.min(to, Math.max(from, x)));
  };
  const scale = `${from},${to},${plot.left},${plot.right},${plot.top},${plot.bottom},${lowest},${values.at(-1)}`;
  return (
    <div ref={box} className={styles.chart}>
      <svg
        width={width}
        height={height}
        role="img"
        aria-label={label}
        onPointerDown={({ clientX, clientY }) => (landed.current = { x: clientX, y: clientY })}
        onPointerMove={move}
        onClick={go}
      >
        {values.map((value, index) => (
          <g key={value} className={value === 0 ? styles.zero : styles.grid}>
            <line x1={plot.left} x2={plot.right} y1={yOf(value)} y2={yOf(value)} />
            <text x={plot.left - 8} y={yOf(value)} textAnchor="end" dominantBaseline="middle">
              {inWords[index]}
            </text>
          </g>
        ))}
        {roundBetween(from, to, (plot.right - plot.left) / 38).map((x) => (
          <text key={x} x={xOf(x)} y={plot.bottom + 18} textAnchor="middle">
            {x}
          </text>
        ))}
        <line className={styles.at} x1={xOf(at)} x2={xOf(at)} y1={plot.top} y2={plot.bottom} />
        <text className={styles.here} x={Math.min(plot.right - 26, Math.max(plot.left + 26, xOf(at)))} y={14} textAnchor="middle">
          {xName} {at}
        </text>
        <Lines lines={lines} strong={strong} scale={scale} xOf={xOf} yOf={yOf} />
        {drawn.map(({ id, color, here }) =>
          here === null ? null : (
            <circle key={id} cx={xOf(at)} cy={yOf(here)} r={4} fill={color} className={styles.dot} opacity={strong && strong !== id ? 0.2 : 1} />
          ),
        )}
        {atTheEnd.map(({ id, name, color, y }, index) => (
          <g key={id} className={styles.name} opacity={strong && strong !== id ? 0.35 : 1}>
            <path d={`M${plot.right + 2} ${y}L${plot.right + 12} ${places[index]}`} stroke={color} />
            <text x={plot.right + 16} y={places[index]} dominantBaseline="middle">
              {name}
            </text>
          </g>
        ))}
        {stopped.map(({ id, name, x, y }) => (
          <text key={id} className={styles.stopped} x={xOf(x) + 7} y={y} dominantBaseline="middle" opacity={strong && strong !== id ? 0.35 : 1}>
            {name}
          </text>
        ))}
      </svg>
      <input
        type="range"
        aria-label={xName}
        aria-valuetext={says}
        min={from}
        max={to}
        value={at}
        onChange={(event) => onAt(Number(event.target.value))}
        style={{ marginLeft: plot.left - thumb, width: plot.right - plot.left + 2 * thumb }}
      />
    </div>
  );
}

interface LinesProps {
  lines: ChartLine[];
  strong?: string;
  /** Changes with the two functions, which are new each time. */
  scale: string;
  xOf: (x: number) => number;
  yOf: (y: number) => number;
}

/** They stay as they are while the reader goes from one place to the next. */
const Lines = memo(
  function Lines({ lines, strong, xOf, yOf }: LinesProps) {
    // The thick ones on top.
    return lines
      .toSorted((one, other) => Number(one.isThick ?? false) - Number(other.isThick ?? false))
      .map(({ id, color, dash, isThick, points }) => (
        <path
          key={id}
          data-line={id}
          d={pathOf(points, xOf, yOf)}
          stroke={color}
          strokeWidth={isThick ? 3.5 : 2}
          strokeDasharray={dash}
          opacity={strong && strong !== id ? 0.2 : 1}
          className={styles.line}
        />
      ));
  },
  (before, after) => before.lines === after.lines && before.strong === after.strong && before.scale === after.scale,
);

function pathOf(points: ChartLine["points"], xOf: LinesProps["xOf"], yOf: LinesProps["yOf"]): string {
  return points
    .map(({ x, y }, index) => {
      if (y === null) return "";
      const place = `${xOf(x).toFixed(1)} ${yOf(y).toFixed(1)}`;
      if (index > 0 && points[index - 1].y !== null) return `L${place}`;
      // One alone is a dot.
      return `M${place}L${place}`;
    })
    .join("");
}

/** The room that it has. jsdom draws nothing, so it has no widths. */
function useWidth(element: RefObject<HTMLElement | null>): number {
  const [width, setWidth] = useState(900);
  useLayoutEffect(() => {
    if (!element.current || !window.ResizeObserver) return;
    const measure = () => setWidth(element.current?.clientWidth || 900);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element.current);
    return () => observer.disconnect();
  }, [element]);
  return width;
}

/** The line of a list that says which is which. */
export function LineKey({ line: { color, dash, isThick } }: { line: Pick<ChartLine, "color" | "dash" | "isThick"> }) {
  return (
    <svg width={30} height={8} aria-hidden="true" className={styles.key}>
      <line x1={2} x2={28} y1={4} y2={4} stroke={color} strokeWidth={isThick ? 3.5 : 2} strokeDasharray={dash} />
    </svg>
  );
}
