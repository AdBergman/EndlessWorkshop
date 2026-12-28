import { useMemo, useState } from "react";
import { useStep } from "@/app/useAddress";
import { NotKnown } from "@/game/NotKnown";
import { allOf, numberInWords } from "@/game/words";
import { roundBetween } from "@/parts/chartScale";
import { DataTable, type Column } from "@/parts/DataTable";
import { LineChart, LineKey, type ChartLine } from "@/parts/LineChart";
import { Choice, Toolbar } from "@/parts/Toolbar";
import { phone, useMedia } from "@/parts/useMedia";
import { inWords } from "./empires";
import { isSilent, isWithoutCity, linesOfAll, linesOfEconomy, titles } from "./chartLines";
import { measures } from "./readReport";
import { inOrder, type TabProps } from "./tabs";
import styles from "./OverTime.module.css";

/** How it went, turn by turn: one number of every empire, or the economy of one. */
export function OverTime({ report, names, you }: TabProps) {
  const { params, adjust } = useStep();
  const { empires } = report;
  const whose = empires.find(({ index }) => `economy-${index}` === params.get("show"));
  const measure = measures.find((one) => one === params.get("show")) ?? "score";
  const hidden = params.get("hidden")?.split(" ") ?? [];
  const order = useMemo(() => inOrder(names, you), [names, you]);
  const lines = useMemo(() => (whose ? linesOfEconomy(whose) : linesOfAll(empires, order, measure)), [whose, empires, order, measure]);
  const hiddenIds = hidden.join(" ");
  // The same list until another one is ticked: the chart then does not draw its lines again for each turn.
  const shown = useMemo(() => lines.filter(({ id }) => !hiddenIds.split(" ").includes(id)), [lines, hiddenIds]);

  const last = Math.max(1, ...lines.flatMap(({ points }) => points.at(-1)?.x ?? 1));
  const first = Math.min(last, ...lines.flatMap(({ points }) => points[0]?.x ?? last));
  const [wanted, setWanted] = useState(last);
  // One empire may have fewer turns than another.
  const turn = Math.min(last, Math.max(first, wanted));
  const [strong, setStrong] = useState<string>();

  const title = whose ? `Economy of ${inWords(names.get(whose.index)!)}` : titles[measure];
  const silent = lines.filter(isSilent);
  const saysNothing = silent.length === lines.length;
  /** Why an empire has no number there. */
  const isWithout = ({ id }: ChartLine, at: number) =>
    !whose && isWithoutCity(empires.find(({ index }) => `${index}` === id)?.turns.find((one) => one.turn === at), measure);
  const words = (line: ChartLine, at: number) => {
    const value = valueAt(line, at);
    // Plus 0, or -0.3 would become "-0".
    return value !== null ? numberInWords(Math.round(value) + 0) : isWithout(line, at) ? "no City" : "not known";
  };
  const byValue = lines.toSorted((one, other) => (valueAt(other, turn) ?? -Infinity) - (valueAt(one, turn) ?? -Infinity) || 0);

  return (
    <div className={styles.tab}>
      <Toolbar>
        <label className={styles.show}>
          Show{" "}
          <Choice
            label="Show"
            options={[
              ...measures.map((one) => ({ value: one, name: titles[one], group: "Of all empires" })),
              ...order
                .filter(([index]) => empires.some((empire) => empire.index === index))
                .map(([index, name]) => ({ value: `economy-${index}`, name: `Economy: ${inWords(name)}`, group: "The economy of one empire" })),
            ]}
            value={whose ? `economy-${whose.index}` : measure}
            onChange={(show) => adjust({ show: show === "score" ? null : show, hidden: null })}
          />
        </label>
        <button disabled={shown.length === lines.length} onClick={() => adjust({ hidden: null })}>
          All
        </button>
        <button disabled={shown.length === 0} onClick={() => adjust({ hidden: lines.map(({ id }) => id).join(" ") })}>
          None
        </button>
      </Toolbar>
      {saysNothing ? (
        <p className={styles.nothing}>The report has no numbers for {whose ? "the economy" : title}.</p>
      ) : (
        <>
          <div className={styles.both}>
            <LineChart
              label={`${title}, turn ${first} to ${last}. The slider goes through the turns, and the list has the numbers.`}
              xName="Turn"
              lines={shown}
              from={first}
              to={last}
              at={turn}
              onAt={setWanted}
              says={`Turn ${turn}. ${byValue.filter((line) => shown.includes(line)).map((line) => `${line.name} ${words(line, turn)}`).join(", ")}`}
              strong={strong}
            />
            <section className={styles.list}>
              <h2>
                {title} <span>on turn {turn}</span>
              </h2>
              <ul>
                {byValue.map((line) => {
                  const isShown = shown.includes(line);
                  return (
                    <li
                      key={line.id}
                      onPointerEnter={() => isShown && setStrong(line.id)}
                      onPointerLeave={() => setStrong(undefined)}
                      onFocus={() => isShown && setStrong(line.id)}
                      onBlur={() => setStrong(undefined)}
                    >
                      <label className={isShown ? undefined : styles.hidden}>
                        <input
                          type="checkbox"
                          aria-label={`${line.name} ${words(line, turn)}`}
                          checked={isShown}
                          onChange={() => {
                            const now = isShown ? [...hidden, line.id] : hidden.filter((id) => id !== line.id);
                            adjust({ hidden: now.join(" ") });
                            setStrong(undefined);
                          }}
                        />
                        <LineKey line={line} />
                        <span className={styles.name}>{line.name}</span>
                        <Value words={words(line, turn)} />
                      </label>
                    </li>
                  );
                })}
              </ul>
            </section>
          </div>
          {silent.length > 0 && <p className={styles.silent}>The report has no numbers for {allOf(silent.map(({ name }) => name))}.</p>}
          <details>
            <summary>As a table</summary>
            <ByTurn title={title} lines={shown} turns={roundBetween(first, last, 12)} words={words} />
          </details>
        </>
      )}
    </div>
  );
}

const valueAt = ({ points }: ChartLine, turn: number) => points.find(({ x }) => x === turn)?.y ?? null;

function Value({ words }: { words: string }) {
  if (words === "not known") return <NotKnown />;
  return words === "no City" ? <span className="muted">{words}</span> : <strong>{words}</strong>;
}

interface ByTurnProps {
  title: string;
  lines: ChartLine[];
  turns: number[];
  words: (line: ChartLine, turn: number) => string;
}

function ByTurn({ title, lines, turns, words }: ByTurnProps) {
  const onPhone = useMedia(phone);
  const columns: Column<number>[] = [
    { id: "turn", title: "Turn", cell: (turn) => (onPhone ? `Turn ${turn}` : turn) },
    ...lines.map(
      (line): Column<number> => ({ id: line.id, title: line.name, numeric: true, wraps: 72, cell: (turn) => <Value words={words(line, turn)} /> }),
    ),
    ...(onPhone
      ? [
          {
            id: "all",
            title: "Values",
            place: "text",
            // Spaces that do not break: a line that begins with "2 112,171" says nothing.
            cell: (turn) => lines.map((line) => `${line.name}: ${words(line, turn)}`.replaceAll(" ", "\u00a0")).join("\u00a0· "),
          } satisfies Column<number>,
        ]
      : []),
  ];
  return (
    <div className={styles.table}>
      <DataTable label={`${title} by turn`} compact columns={columns} rows={turns} rowKey={(turn) => `${turn}`} empty="" />
    </div>
  );
}

