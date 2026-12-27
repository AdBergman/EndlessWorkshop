import { useEffect, useRef } from "react";
import CodexSearch from "@/components/Codex/CodexSearch";
import { CodexKindIcon } from "@/features/icons/CodexKindIcon";
import type { CodexEntry } from "@/types/dataTypes";

export type CodexCategoryShelfOption = {
    kind: string;
    label: string;
};

type Props = {
    activeKind: string;
    categoryShelfOptions: readonly CodexCategoryShelfOption[];
    enableCategoryShelf: boolean;
    resultCount: number;
    searchSuggestions: CodexEntry[];
    searchValue: string;
    totalSearchCount: number;
    useCompactHeader: boolean;
    onConfirmSearch: () => void;
    onSearchChange: (nextValue: string) => void;
    onSelectCategory: (kind: string) => void;
    onSelectSearchSuggestion: (entry: CodexEntry) => void;
};

export default function CodexTopPanel({
    activeKind,
    categoryShelfOptions,
    enableCategoryShelf,
    resultCount,
    searchSuggestions,
    searchValue,
    totalSearchCount,
    useCompactHeader,
    onConfirmSearch,
    onSearchChange,
    onSelectCategory,
    onSelectSearchSuggestion,
}: Props) {
    const shelfRef = useRef<HTMLDivElement>(null);

    // On a phone the shelf is one row to swipe; keep the open category in sight.
    useEffect(() => {
        const shelf = shelfRef.current;
        const activeChip = shelf?.querySelector<HTMLElement>("[aria-pressed='true']");
        if (!shelf || !activeChip) return;

        shelf.scrollLeft = activeChip.offsetLeft - (shelf.clientWidth - activeChip.offsetWidth) / 2;
    }, [activeKind, categoryShelfOptions.length]);

    const search = (
        <CodexSearch
            value={searchValue}
            onChange={onSearchChange}
            resultCount={resultCount}
            totalCount={totalSearchCount}
            suggestions={searchSuggestions}
            onSelectSuggestion={onSelectSearchSuggestion}
            onConfirmQuery={onConfirmSearch}
            enableAutocomplete={false}
        />
    );

    return (
        <header className={`codex-header ${useCompactHeader ? "codex-header--compact" : ""}`}>
            <div className={`codex-header__top ${useCompactHeader ? "codex-header__top--compact" : ""}`}>
                {!useCompactHeader ? (
                    <div className="codex-header__copy">
                        <h2 className="codex-pageTitle" id="codex-page-title">
                            Encyclopedia
                        </h2>
                    </div>
                ) : null}
            </div>

            <div className="codex-controlBand">
                {search}
            </div>
            {enableCategoryShelf ? (
                <div
                    className="codex-categoryShelf"
                    aria-label="Codex categories"
                >
                    <div
                        ref={shelfRef}
                        className="codex-categoryShelf__chips codex-categoryShelf__chips--wrap"
                        role="toolbar"
                        aria-label="Filter codex by category"
                    >
                        {categoryShelfOptions.map((option) => {
                            const isActive = option.kind === activeKind;

                            return (
                                <button
                                    key={option.kind}
                                    type="button"
                                    className={`codex-categoryShelf__chip codex-kindFilter__chip ${
                                        isActive ? "is-active" : ""
                                    }`}
                                    onClick={() => onSelectCategory(option.kind)}
                                    aria-pressed={isActive}
                                    aria-label={option.label}
                                >
                                    <CodexKindIcon
                                        kind={option.kind}
                                        label={option.label}
                                        className="codex-kindIcon codex-kindIcon--chip"
                                        size={15}
                                    />
                                    <span>{option.label}</span>
                                </button>
                            );
                        })}
                    </div>
                </div>
            ) : null}
        </header>
    );
}
