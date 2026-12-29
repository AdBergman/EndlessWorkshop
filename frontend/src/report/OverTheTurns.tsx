import { useEffect, useMemo, useRef } from "react";
import { useAddress, useStep } from "@/app/useAddress";
import { roundBetween } from "@/parts/chartScale";
import { toCsv } from "@/parts/csv";
import { DataTable, type Column } from "@/parts/DataTable";
import { Explained } from "@/parts/HowItWorks";
import type { ChartLine } from "@/parts/LineChart";
import { saveAs } from "@/parts/saveAs";
import { Choice } from "@/parts/Toolbar";
import { phone, useMedia } from "@/parts/useMedia";
import { isWithoutCity, leadOf, linesOfAll, titles, valueInWords } from "./chartLines";
import { measures, type Measure } from "./readReport";
import { inOrder, type TabProps } from "./tabs";
import { TurnLines, type TurnProps } from "./TurnLines";
import styles from "./ReportPage.module.css";

interface OverTheTurnsProps extends Pick<TabProps, "report" | "names" | "you">, TurnProps {
  /** Which number of every empire. */
  measure: Measure;
  onMeasure: (measure: Measure) => void;
  /** The empire in the table that the reader points at. */
  strong?: string;
}

/** Who was ahead when: one number of every empire, turn by turn. */
export function OverTheTurns({ report: { empires }, names, you, measure, onMeasure, strong, ...turns }: OverTheTurnsProps) {
  const { params, adjust } = useStep();
  const lines = useMemo(() => linesOfAll(empires, inOrder(names, you), measure), [empires, names, you, measure]);
  const lead = useMemo(() => leadOf(lines), [lines]);
  const hidden = params.get("hidden")?.split(" ") ?? [];
  const title = titles[measure];

  // It once was a part of its own, and an address can still ask for it.
  const place = useRef<HTMLElement>(null);
  const isAskedFor = useAddress().params.get("view") === "over-time";
  useEffect(() => {
    if (isAskedFor) place.current?.scrollIntoView?.();
  }, [isAskedFor]);

  const withoutCity = ({ id }: ChartLine, turn: number) =>
    isWithoutCity(empires.find(({ index }) => `${index}` === id)?.turns.find((one) => one.turn === turn), measure) ? "no City" : undefined;
  const words = (line: ChartLine, turn: number) => withoutCity(line, turn) ?? valueInWords(line, turn);
  const onPhone = useMedia(phone);
  const shown = lines.filter(({ id }) => !hidden.includes(id));
  const columns: Column<number>[] = [
    { id: "turn", title: "Turn", cell: (turn) => (onPhone ? `Turn ${turn}` : turn) },
    ...(onPhone
      ? [{ id: "all", title: "Values", place: "text", cell: (turn) => shown.map((line) => <div key={line.id}>{`${line.name}: ${words(line, turn)}`}</div>) } satisfies Column<number>]
      : shown.map((line): Column<number> => ({ id: line.id, title: line.name, numeric: true, wraps: 72, cell: (turn) => words(line, turn) }))),
  ];
  const everyTurn = Array.from({ length: turns.last - turns.first + 1 }, (_, index) => turns.first + index);
  const save = () => {
    const rows = everyTurn.map((turn) => [turn, ...lines.map(({ points }) => points.find(({ x }) => x === turn)?.y ?? undefined)]);
    saveAs(`${measure}.csv`, toCsv([["Turn", ...lines.map(({ name }) => name)], ...rows]));
  };
  return (
    <section ref={place} className={styles.turns}>
      <div className={styles.heading}>
        <h2>
          <Choice
            label="Lines of"
            options={measures.map((one) => ({ value: one, name: titles[one] }))}
            value={measure}
            onChange={(next) => onMeasure(measures.find((one) => one === next)!)}
          />{" "}
          over the turns
        </h2>
        {lead && (
          <p>
            {lead.name} {lead.since === turns.first ? "led on every turn" : `has led since turn ${lead.since}`}
            {lead.before && `, ${lead.before} before that`}.
          </p>
        )}
      </div>
      <TurnLines
        {...turns}
        title={title}
        lines={lines}
        hidden={hidden}
        onHide={(ids) => adjust({ hidden: ids.join(" ") })}
        words={withoutCity}
        strong={strong}
      />
      <Explained id="by-turn" title={`${title} by turn, as a table`}>
        <div className={styles.byTurn}>
          <DataTable label={`${title} by turn`} columns={columns} rows={roundBetween(turns.first, turns.last, 12)} rowKey={(turn) => `${turn}`} empty="" />
          <button className="link" onClick={save}>
            Save every turn as CSV
          </button>
        </div>
      </Explained>
    </section>
  );
}
