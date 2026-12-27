import {
    buildCodexStatSheet,
    getCodexRosterStatColumns,
    type CodexRosterSort,
    type CodexStatKey,
} from "@/lib/codex/codexStatSheet";
import type { CodexEntry } from "@/types/dataTypes";
import CodexStatIcon from "./CodexStatIcon";

type CellsProps = {
    entry: CodexEntry;
    cellClassName: string;
};

export function CodexRosterStatCells({ entry, cellClassName }: CellsProps) {
    const { values } = buildCodexStatSheet(entry);

    return (
        <>
            {getCodexRosterStatColumns(entry.exportKind).map((column) => {
                const value = values[column.key];

                return (
                    <span
                        className={`codex-rosterStat ${cellClassName} ${value ? "" : "is-empty"}`}
                        key={column.key}
                    >
                        <span className="codex-rosterStat__value">{value?.text ?? "–"}</span>{" "}
                        <span className="codex-rosterStat__label" title={column.fullLabel}>{column.label}</span>
                    </span>
                );
            })}
        </>
    );
}

type HeaderProps = {
    kind: string;
    sort: CodexRosterSort | null;
    onToggleSort: (key: CodexStatKey) => void;
};

export function CodexRosterHeader({ kind, sort, onToggleSort }: HeaderProps) {
    return (
        <div className={`codex-rosterHeader codex-rosterHeader--${kind}`} role="group" aria-label="Sort by stat">
            <span className="codex-rosterHeader__name">Name</span>
            {getCodexRosterStatColumns(kind).map((column) => {
                const direction = sort?.key === column.key ? sort.direction : null;
                const directionLabel = direction === "desc"
                    ? ", high to low"
                    : direction === "asc"
                        ? ", low to high"
                        : "";

                return (
                    <button
                        type="button"
                        className={`codex-rosterHeader__stat ${direction ? `is-sorted is-${direction}` : ""}`}
                        key={column.key}
                        aria-label={`Sort by ${column.fullLabel}${directionLabel}`}
                        aria-pressed={Boolean(direction)}
                        title={column.fullLabel}
                        onClick={() => onToggleSort(column.key)}
                    >
                        <CodexStatIcon token={column.token} label={column.fullLabel} size={15} />
                        <span>{column.label}</span>
                    </button>
                );
            })}
        </div>
    );
}
