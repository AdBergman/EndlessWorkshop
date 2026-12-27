import { useEffect } from "react";
import { getCodexEntryLabel } from "@/lib/codex/codexPresentation";
import { renderCodexLabel } from "@/lib/codex/codexLabelRenderer";
import type { CodexEntry } from "@/types/dataTypes";

type Props = {
    entries: readonly CodexEntry[];
    selectedEntryKey: string;
    listLabel: string;
    onBackToList: () => void;
    onSelect: (entry: CodexEntry) => void;
};

function isTypingTarget(target: EventTarget | null): boolean {
    return target instanceof HTMLElement &&
        Boolean(target.closest("input, textarea, select, [contenteditable='true']"));
}

/** Steps through the list the reader came from, in the same order and with the same filters. */
export default function CodexEntryNav({
    entries,
    selectedEntryKey,
    listLabel,
    onBackToList,
    onSelect,
}: Props) {
    const index = entries.findIndex((entry) => entry.entryKey === selectedEntryKey);
    const previous = index > 0 ? entries[index - 1] : undefined;
    const next = index >= 0 ? entries[index + 1] : undefined;

    useEffect(() => {
        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
            if (isTypingTarget(event.target)) return;

            const target = event.key === "ArrowLeft" ? previous : event.key === "ArrowRight" ? next : undefined;
            if (!target) return;

            event.preventDefault();
            onSelect(target);
        };

        window.addEventListener("keydown", handleKeyDown);
        return () => window.removeEventListener("keydown", handleKeyDown);
    }, [next, onSelect, previous]);

    return (
        <nav className="codex-entryNav" aria-label="Entry navigation">
            <button type="button" className="codex-entryNav__back" onClick={onBackToList}>
                <span aria-hidden="true">←</span> {listLabel}
            </button>

            {index >= 0 ? (
                <div className="codex-entryNav__steps">
                    <button
                        type="button"
                        className="codex-entryNav__step"
                        disabled={!previous}
                        aria-label={previous ? `Previous entry: ${getCodexEntryLabel(previous)}` : "No previous entry"}
                        onClick={() => previous && onSelect(previous)}
                    >
                        <span aria-hidden="true">‹</span>
                        <span className="codex-entryNav__stepName">
                            {previous ? renderCodexLabel(getCodexEntryLabel(previous)) : "Start"}
                        </span>
                    </button>
                    <span className="codex-entryNav__position">
                        {index + 1} of {entries.length}
                    </span>
                    <button
                        type="button"
                        className="codex-entryNav__step codex-entryNav__step--next"
                        disabled={!next}
                        aria-label={next ? `Next entry: ${getCodexEntryLabel(next)}` : "No next entry"}
                        onClick={() => next && onSelect(next)}
                    >
                        <span className="codex-entryNav__stepName">
                            {next ? renderCodexLabel(getCodexEntryLabel(next)) : "End"}
                        </span>
                        <span aria-hidden="true">›</span>
                    </button>
                </div>
            ) : null}
        </nav>
    );
}
