import { renderCodexLabel } from "@/lib/codex/codexLabelRenderer";
import {
    formatCodexMajorFactionText,
    getCodexEntryLabel,
    type CodexListItem,
} from "@/lib/codex/codexPresentation";
import type { CodexTechUnlockSummary as TechUnlockSummary } from "@/lib/codex/codexTechUnlockSummaries";
import { renderDescriptionLine } from "@/lib/descriptionLine/descriptionLineRenderer";
import type { CodexEntry } from "@/types/dataTypes";
import CodexInlineEntityLink from "./CodexInlineEntityLink";
import type {
    TechArchiveMetadataItem,
} from "./CodexSummaryDetailViewModel";

type ProgressionRowProps = {
    entry: CodexEntry;
    onSelectEntry: (entry: CodexListItem) => void;
};

type TechArchiveRowProps = ProgressionRowProps & {
    techArchiveMetadata: TechArchiveMetadataItem[];
    techEffectPreviewLines: string[];
    techUnlockOverflowCount: number;
    visibleTechUnlockLinks: TechUnlockSummary[];
};

export function TechArchiveRow({
    entry,
    onSelectEntry,
    techArchiveMetadata,
    techEffectPreviewLines,
    techUnlockOverflowCount,
    visibleTechUnlockLinks,
}: TechArchiveRowProps) {
    return (
        <div
            key={entry.entryKey}
            className="codex-summaryList__item codex-summaryList__item--techArchive"
        >
            <button
                type="button"
                className="codex-summaryList__entryButton codex-summaryList__entryButton--tech"
                onClick={() => onSelectEntry(entry)}
            >
                <span className="codex-summaryList__titleLine">
                    <span className="codex-summaryList__titleIdentity">
                        <span className="codex-summaryList__name">
                            {renderCodexLabel(getCodexEntryLabel(entry))}
                        </span>
                    </span>
                    {techArchiveMetadata.length > 0 ? (
                        <span
                            className="codex-summaryList__metadata codex-summaryList__metadata--tech"
                            aria-label="Tech metadata"
                        >
                            {techArchiveMetadata.map((item) => (
                                <span
                                    key={`${item.key}-${item.value}`}
                                    className="codex-summaryList__metadataText"
                                >
                                    {item.value}
                                </span>
                            ))}
                        </span>
                    ) : null}
                </span>

                <span
                    className="codex-summaryList__techEffects"
                    aria-label="Tech effect preview"
                >
                    {techEffectPreviewLines.length > 0 ? (
                        techEffectPreviewLines.map((line, index) => (
                            <span
                                className="codex-summaryList__techEffectLine"
                                key={`${entry.entryKey}-tech-preview-${index}`}
                            >
                                {renderDescriptionLine(formatCodexMajorFactionText(line))}
                            </span>
                        ))
                    ) : (
                        <span className="codex-summaryList__statusFallback">
                            No public tech effects exported yet.
                        </span>
                    )}
                </span>
            </button>

            {visibleTechUnlockLinks.length > 0 ? (
                <div
                    className="codex-summaryList__grantedAbilityLinks"
                    aria-label="Tech unlocks"
                >
                    <span className="codex-summaryList__grantedAbilityLinksLabel">
                        Unlocks:
                    </span>
                    <span className="codex-summaryList__grantedAbilityLinkList">
                        {visibleTechUnlockLinks.map((unlock, index) => (
                            <span
                                className="codex-summaryList__grantedAbilityLinkItem"
                                key={`${entry.entryKey}-${unlock.target.entryKey}`}
                            >
                                {index > 0 ? (
                                    <span
                                        className="codex-summaryList__grantedAbilitySeparator"
                                        aria-hidden="true"
                                    >
                                        ·
                                    </span>
                                ) : null}
                                <CodexInlineEntityLink
                                    entry={unlock.target}
                                    onSelect={(unlockEntry) => onSelectEntry(unlockEntry)}
                                >
                                    {renderCodexLabel(unlock.label)}
                                </CodexInlineEntityLink>
                            </span>
                        ))}
                        {techUnlockOverflowCount > 0 ? (
                            <span className="codex-summaryList__grantedAbilityOverflow">
                                +{techUnlockOverflowCount} more
                            </span>
                        ) : null}
                    </span>
                </div>
            ) : null}
        </div>
    );
}
