import type { CSSProperties } from "react";
import { useMemo } from "react";
import { renderCodexLabel } from "@/lib/codex/codexLabelRenderer";
import { getCodexEntryLabel } from "@/lib/codex/codexPresentation";
import {
    buildCodexUnitComparison,
    type CodexUnitComparisonAbility,
    type CodexUnitComparisonRole,
} from "@/lib/codex/codexUnitComparison";
import type { CodexUnitRichEnrichment } from "@/lib/codex/codexUnitRichEnrichment";
import type { CodexEntry } from "@/types/dataTypes";
import CodexInlineEntityLink from "./CodexInlineEntityLink";
import CodexStatIcon from "./CodexStatIcon";

type Props = {
    entry: CodexEntry;
    enrichment: CodexUnitRichEnrichment;
    allEntries: readonly CodexEntry[];
    onSelect: (entry: CodexEntry) => void;
};

const ROLE_LABELS: Record<CodexUnitComparisonRole, string> = {
    previous: "Previous",
    current: "This unit",
    next: "Evolves into",
};

export default function CodexUnitProfileSection({ entry, enrichment, allEntries, onSelect }: Props) {
    const comparison = useMemo(
        () => buildCodexUnitComparison(entry, getCodexEntryLabel(entry), enrichment),
        [entry, enrichment]
    );

    if (!enrichment.previousUnit && enrichment.evolvesInto.length === 0) {
        return null;
    }

    const showAddedAbilities = comparison.addedAbilities.some((abilities) => abilities.length > 0);
    const showMissingAbilities = comparison.missingAbilities.some((abilities) => abilities.length > 0);

    return (
        <section className="codex-detail__section codex-unitProfile" aria-labelledby="codex-unit-profile-heading">
            <div className="codex-sectionLabel" id="codex-unit-profile-heading">
                Evolution
            </div>

            <div className="codex-unitCompare__scroll">
                <table
                    className="codex-unitCompare"
                    style={{ "--codex-compare-units": comparison.columns.length } as CSSProperties}
                >
                    <thead>
                        <tr>
                            <td />
                            {comparison.columns.map((column, index) => (
                                <th
                                    scope="col"
                                    className={`codex-unitCompare__unit is-${column.role}`}
                                    key={column.entry.entryKey}
                                >
                                    <span className="codex-unitCompare__role">
                                        {column.role === "next" && comparison.columns[index - 1]?.role === "next"
                                            ? "Or"
                                            : ROLE_LABELS[column.role]}
                                    </span>
                                    {column.role === "current" ? (
                                        <span className="codex-unitCompare__name">{renderCodexLabel(column.label)}</span>
                                    ) : (
                                        <CodexInlineEntityLink entry={column.entry} onSelect={onSelect}>
                                            {renderCodexLabel(column.label)}
                                        </CodexInlineEntityLink>
                                    )}
                                </th>
                            ))}
                        </tr>
                    </thead>
                    <tbody>
                        {comparison.rows.map((row) => (
                            <tr key={row.stat.key}>
                                <th scope="row">
                                    <CodexStatIcon token={row.stat.token} label={row.stat.fullLabel} />
                                    <span title={row.stat.fullLabel}>{row.stat.label}</span>
                                </th>
                                {row.cells.map((cell, index) => (
                                    <td
                                        className={`is-${comparison.columns[index]?.role ?? "next"}`}
                                        key={comparison.columns[index]?.entry.entryKey ?? index}
                                    >
                                        <span className="codex-unitCompare__value">{cell.value?.text ?? "–"}</span>
                                        {cell.delta ? (
                                            <span
                                                className={`codex-unitCompare__delta ${
                                                    cell.delta.isBetter ? "is-better" : "is-worse"
                                                }`}
                                            >
                                                {cell.delta.text}
                                            </span>
                                        ) : null}
                                    </td>
                                ))}
                            </tr>
                        ))}
                        {showAddedAbilities ? (
                            <AbilityRow
                                label="Adds"
                                abilities={comparison.addedAbilities}
                                roles={comparison.columns.map((column) => column.role)}
                                allEntries={allEntries}
                                onSelect={onSelect}
                            />
                        ) : null}
                        {showMissingAbilities ? (
                            <AbilityRow
                                label="Lacks"
                                abilities={comparison.missingAbilities}
                                roles={comparison.columns.map((column) => column.role)}
                                allEntries={allEntries}
                                onSelect={onSelect}
                            />
                        ) : null}
                    </tbody>
                </table>
            </div>
        </section>
    );
}

function AbilityRow({
    label,
    abilities,
    roles,
    allEntries,
    onSelect,
}: {
    label: string;
    abilities: readonly CodexUnitComparisonAbility[][];
    roles: readonly CodexUnitComparisonRole[];
    allEntries: readonly CodexEntry[];
    onSelect: (entry: CodexEntry) => void;
}) {
    return (
        <tr className="codex-unitCompare__abilities">
            <th scope="row">{label}</th>
            {abilities.map((items, index) => (
                <td className={`is-${roles[index] ?? "next"}`} key={`${label}-${index}`}>
                    {items.map((ability) => {
                        const abilityEntry = allEntries.find((candidate) => (
                            candidate.exportKind === "abilities" && candidate.entryKey === ability.referenceKey
                        ));

                        return (
                            <span className="codex-unitCompare__ability" key={ability.referenceKey ?? ability.label}>
                                {abilityEntry ? (
                                    <CodexInlineEntityLink entry={abilityEntry} onSelect={onSelect}>
                                        {renderCodexLabel(ability.label)}
                                    </CodexInlineEntityLink>
                                ) : renderCodexLabel(ability.label)}
                            </span>
                        );
                    })}
                </td>
            ))}
        </tr>
    );
}
