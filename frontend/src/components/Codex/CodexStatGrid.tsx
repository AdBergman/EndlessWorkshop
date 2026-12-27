import type { CodexStatColumn, CodexStatSheet } from "@/lib/codex/codexStatSheet";
import CodexStatIcon from "./CodexStatIcon";

type Props = {
    columns: readonly CodexStatColumn[];
    sheet: CodexStatSheet;
};

/** The entry's plain numbers, in the same bordered cells as its facts. */
export default function CodexStatGrid({ columns, sheet }: Props) {
    return (
        <dl className="codex-statGrid" aria-label="Stats">
            {columns.map((column) => {
                const value = sheet.values[column.key];
                if (!value) return null;

                return (
                    <div className="codex-statGrid__cell" key={column.key}>
                        <dt>
                            <CodexStatIcon token={column.token} label={column.fullLabel} />
                            <span>{column.fullLabel}</span>
                        </dt>
                        <dd>{value.text}</dd>
                    </div>
                );
            })}
        </dl>
    );
}
