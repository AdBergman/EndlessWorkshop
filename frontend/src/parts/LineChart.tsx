import { memo, useLayoutEffect, useMemo, useRef, useState, type MouseEvent, type PointerEvent, type RefObject } from "react";
import { apart, roundBetween, valuesAtTheSide } from "./chartScale";
import { inRem, letterScale } from "./inRem";
import { keepsFocus } from "./keepsFocus";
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
  /** Those that the reader has taken away. */
  hidden: string[];
  onHide: (ids: string[]) => void;
  from: number;
  to: number;
  /** Where the reader is. The names at the lines have the values there. */
  at: number;
  onAt: (x: number) => void;
  /** The value of a line at one place. */
  words: (line: ChartLine, x: number) => string;
  /** This one stands out, and the others step back. */
  strong?: string;
  onStrong: (id: string | undefined) => void;
  /** It stands in the details of a row. */
  isLow?: true;
}

/** Half of the round thing on the slider, so that it stands exactly under the line in the chart. */
const thumb = 10;
const top = 26;
const bottom = 26;
const right = 16;
const nameHeight = 24;

const valueAt = ({ points }: ChartLine, at: number) => points.find(({ x }) => x === at)?.y ?? null;

/** Lines over time, each with its name and its value at its end. The mouse, a finger and the arrow keys go to another place. */
export function LineChart(props: LineChartProps) {
  const { label, xName, lines, hidden, onHide, from, to, at, onAt, words, strong, onStrong, isLow } = props;
  const whole = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const isNarrow = useWidth(whole) < 640;
  const width = useWidth(box);
  const height = isNarrow || isLow ? 280 : 420;

  const hiddenIds = hidden.join(" ");
  // The same list until another one is taken away: the lines are then not drawn again for each place.
  const shown = useMemo(() => lines.filter(({ id }) => !hiddenIds.split(" ").includes(id)), [lines, hiddenIds]);
  const taken = lines.filter((line) => !shown.includes(line));
  const [lowest, values] = useMemo(() => {
    const all = shown.flatMap(({ points }) => points.flatMap(({ y }) => y ?? []));
    const lowest = Math.min(0, ...all);
    return [lowest, valuesAtTheSide(lowest, Math.max(0, ...all))];
  }, [shown]);
  const inWords = values.map((value) => value.toLocaleString("en"));
  const longest = Math.max(...inWords.map((one) => one.length));
  const plot = { left: 14 + 8 * longest, right: width - right, top, bottom: height - bottom };
  const xOf = (x: number) => plot.left + ((x - from) / Math.max(1, to - from)) * (plot.right - plot.left);
  const yOf = (y: number) => plot.bottom - ((y - lowest) / (values.at(-1)! - lowest)) * (plot.bottom - plot.top);

  const ends = shown.map((line) => ({ line, end: line.points.findLast(({ y }) => y !== null) }));
  const places = apart(ends.map(({ end }) => yOf(end?.y ?? lowest)), nameHeight, plot.top - 6, plot.bottom + 6);
  const named = ends.map((one, index) => ({ ...one, place: places[index], here: valueAt(one.line, at) }));
  const byValue = named.toSorted((one, other) => (other.here ?? -Infinity) - (one.here ?? -Infinity) || 0);
  // As the reader sees them from above: beside the lines where these end, and under them by their value.
  const inOrder = isNarrow ? byValue : named.toSorted((one, other) => one.place - other.place);
  const fade = (id: string, to: number) => (strong && strong !== id && shown.some((line) => line.id === strong) ? to : 1);

  const toggle = (id: string) => {
    onStrong(undefined);
    onHide(hidden.includes(id) ? hidden.filter((one) => one !== id) : [...hidden, id]);
  };

  const landed = useRef({ x: 0, y: 0 });
  const move = (event: PointerEvent<SVGSVGElement>) => {
    const [aside, along] = [event.clientX - landed.current.x, event.clientY - landed.current.y].map(Math.abs);
    // This finger scrolls the page. The browser tells of its first steps, too.
    if (event.pointerType === "touch" && aside <= along) return;
    go(event);
  };
  const go = (event: MouseEvent<SVGSVGElement>) => {
    const place = (event.clientX - event.currentTarget.getBoundingClientRect().left) / letterScale();
    const x = Math.round(from + ((place - plot.left) / (plot.right - plot.left)) * (to - from));
    onAt(Math.min(to, Math.max(from, x)));
  };
  const scale = `${from},${to},${plot.left},${plot.right},${plot.top},${plot.bottom},${lowest},${values.at(-1)}`;
  return (
    <div ref={whole} className={`${styles.chart} ${isNarrow ? "" : styles.wide}`}>
      <div ref={box} className={styles.box}>
        <svg
          viewBox={`0 0 ${width} ${height}`}
          style={{ width: inRem(width), height: inRem(height) }}
          role="img"
          aria-label={label}
          onPointerDown={({ clientX, clientY }) => (landed.current = { x: clientX, y: clientY })}
          onPointerMove={move}
          onClick={go}
        >
          {values.map((value, index) => (
            <g key={value} className={styles.grid}>
              <line x1={plot.left} x2={plot.right} y1={yOf(value)} y2={yOf(value)} />
              <text x={plot.left - 8} y={yOf(value)} textAnchor="end" dominantBaseline="middle">
                {inWords[index]}
              </text>
            </g>
          ))}
          {roundBetween(from, to, (plot.right - plot.left) / 40).map((x) => (
            <text key={x} x={xOf(x)} y={plot.bottom + 18} textAnchor="middle">
              {x}
            </text>
          ))}
          <line className={styles.at} x1={xOf(at)} x2={xOf(at)} y1={plot.top} y2={plot.bottom} />
          <text className={styles.here} x={Math.min(plot.right - 20, Math.max(plot.left + 26, xOf(at)))} y={14} textAnchor="middle">
            {xName} {at}
          </text>
          <Lines lines={shown} strong={strong} scale={scale} xOf={xOf} yOf={yOf} />
          {named.map(({ line: { id, color }, end, here, place }) => (
            <g key={id} opacity={fade(id, 0.2)}>
              {here !== null && <circle cx={xOf(at)} cy={yOf(here)} r={4} style={{ fill: color }} className={styles.dot} />}
              {/* To its name. One that stops before the end goes on as a thin line. */}
              {!isNarrow && end && (
                <path className={styles.toName} style={{ stroke: color }} d={`M${xOf(end.x)} ${yOf(end.y!)}H${plot.right + 3}L${width} ${place}`} />
              )}
            </g>
          ))}
        </svg>
        <input
          type="range"
          aria-label={xName}
          aria-valuetext={`${xName} ${at}. ${byValue.map(({ line }) => `${line.name} ${words(line, at)}`).join(", ")}`}
          min={from}
          max={to}
          value={at}
          onChange={(event) => onAt(Number(event.target.value))}
          style={{ marginLeft: inRem(plot.left - thumb), width: inRem(plot.right - plot.left + 2 * thumb) }}
        />
      </div>
      <ul aria-label={`On ${xName.toLowerCase()} ${at}`} className={styles.names}>
        {/* At the end the lines and the numbers say the same. */}
        {!isNarrow && at < to && (
          <li aria-hidden="true" className={styles.on}>
            on {xName.toLowerCase()} {at}
          </li>
        )}
        {inOrder.map(({ line, place }) => (
          <li key={line.id} style={isNarrow ? undefined : { translate: `0 ${inRem(place - nameHeight / 2)}` }}>
            <button
              role="checkbox"
              aria-checked={true}
              // Pressed it goes to another place, and the keyboard with it.
              ref={keepsFocus(`line ${line.id}`)}
              className={`${line.isThick ? styles.thick : ""} ${fade(line.id, 0) === 1 ? "" : styles.back}`}
              onClick={() => toggle(line.id)}
              onPointerEnter={() => onStrong(line.id)}
              onPointerLeave={() => onStrong(undefined)}
              onFocus={() => onStrong(line.id)}
              onBlur={() => onStrong(undefined)}
            >
              {isNarrow && <LineKey line={line} />}
              <span>{line.name}</span>{" "}
              {/* As wide as the longest, or the lines would change with each step. */}
              <b style={{ minWidth: `${longest}ch` }}>{words(line, at)}</b>
            </button>
          </li>
        ))}
      </ul>
      <p className={styles.taken}>
        {taken.length === 0 ? (
          <span>Press a name to hide its line.</span>
        ) : (
          <>
            <span>Hidden:</span>
            {taken.map((line) => (
              <button key={line.id} role="checkbox" aria-checked={false} aria-label={`${line.name} ${words(line, at)}`} ref={keepsFocus(`line ${line.id}`)} className="link" onClick={() => toggle(line.id)}>
                {line.name}
              </button>
            ))}
            <button className="link" onClick={() => onHide([])}>
              Show all
            </button>
          </>
        )}
        {shown.length > 0 && (
          <button className="link" onClick={() => onHide(lines.map(({ id }) => id))}>
            Hide all
          </button>
        )}
      </p>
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
    const isOneStrong = lines.some(({ id }) => id === strong);
    // The thick ones on top.
    return lines
      .toSorted((one, other) => Number(one.isThick ?? false) - Number(other.isThick ?? false))
      .map(({ id, color, dash, isThick, points }) => (
        <path
          key={id}
          data-drawn={id}
          d={pathOf(points, xOf, yOf)}
          style={{ stroke: color }}
          strokeWidth={isThick ? 3.5 : 2}
          strokeDasharray={dash}
          opacity={isOneStrong && strong !== id ? 0.2 : 1}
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

/** The room that it has, in px at the usual size of the letters. jsdom draws nothing, so it has no widths. */
function useWidth(element: RefObject<HTMLElement | null>): number {
  const [width, setWidth] = useState(900);
  useLayoutEffect(() => {
    if (!element.current || !window.ResizeObserver) return;
    const measure = () => setWidth((element.current?.clientWidth || 900) / letterScale());
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element.current);
    return () => observer.disconnect();
  }, [element]);
  return width;
}

/** Where the names stand under the chart: which line is whose. */
const LineKey = ({ line: { color, dash, isThick } }: { line: ChartLine }) => (
  <svg viewBox="0 0 30 8" className={styles.key} aria-hidden="true">
    <line x1={2} x2={28} y1={4} y2={4} style={{ stroke: color }} strokeWidth={isThick ? 3.5 : 2} strokeDasharray={dash} />
  </svg>
);
