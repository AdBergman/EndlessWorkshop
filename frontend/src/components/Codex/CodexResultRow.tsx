import { renderCodexLabel } from "@/lib/codex/codexLabelRenderer";
import {
    formatCodexKindLabel,
    getCodexDescriptionPreviewLine,
    getCodexEntryLabel,
    getCodexSecondaryContext,
    isCodexSummaryEntry,
    type CodexListItem,
} from "@/lib/codex/codexPresentation";
import { getCodexReadablePreviewLine } from "@/lib/codex/codexStructuredDescription";
import { CodexEntryIcon } from "@/features/icons/CodexEntryIcon";

type Props = {
    entry: CodexListItem;
    isSelected: boolean;
    /** The category is worth naming only where rows from several categories are mixed. */
    showKind?: boolean;
    onSelect: (entry: CodexListItem) => void;
};

export default function CodexResultRow({ entry, isSelected, showKind = true, onSelect }: Props) {
    const isSummary = isCodexSummaryEntry(entry);
    const readablePreview = !isSummary ? getCodexReadablePreviewLine(entry) : "";
    const previewLine = readablePreview || getCodexDescriptionPreviewLine(entry.descriptionLines);
    const entryLabel = getCodexEntryLabel(entry);
    const secondaryContext = isSummary ? "" : getCodexSecondaryContext(entry);
    const kindLabel = isSummary ? "Overview" : formatCodexKindLabel(entry.exportKind);
    const isContextRedundant = !showKind && secondaryContext
        .split("/")
        .every((part) => kindLabel.toLowerCase().includes(part.trim().toLowerCase()));
    const visibleContext = isContextRedundant ? "" : secondaryContext;
    const visibleKind = isSummary || showKind ? kindLabel : "";
    const accessibilityLabel = [entryLabel, kindLabel, secondaryContext, previewLine].filter(Boolean).join(" ");
    const iconClassName = [
        "codex-kindIcon codex-kindIcon--result",
        isSummary ? "codex-kindIcon--monochrome" : null,
    ].filter(Boolean).join(" ");

    return (
        <button
            type="button"
            className={`codex-resultRow ${isSelected ? "is-selected" : ""}`}
            data-entry-key={entry.entryKey}
            aria-pressed={isSelected}
            aria-label={accessibilityLabel}
            onClick={() => onSelect(entry)}
        >
            <span className="codex-resultRow__titleLine">
                <CodexEntryIcon
                    entry={entry}
                    label={kindLabel}
                    className={iconClassName}
                    size={18}
                />
                <span className="codex-resultRow__title">{renderCodexLabel(entryLabel)}</span>
            </span>
            {visibleKind || visibleContext ? (
                <span className="codex-resultRow__meta">
                    {visibleKind ? <span className="codex-resultRow__kind">{visibleKind}</span> : null}
                    {visibleContext ? (
                        <span className="codex-resultRow__context">{visibleContext}</span>
                    ) : null}
                </span>
            ) : null}

            {previewLine ? <span className="codex-resultRow__preview">{previewLine}</span> : null}
        </button>
    );
}
