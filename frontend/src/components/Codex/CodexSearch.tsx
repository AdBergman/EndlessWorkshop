type Props = {
    value: string;
    onChange: (nextValue: string) => void;
    resultCount: number;
    totalCount: number;
    onConfirmQuery: () => void;
};

export default function CodexSearch({ value, onChange, resultCount, totalCount, onConfirmQuery }: Props) {
    return (
        <div className="codex-search">
            <label className="seo-hidden" htmlFor="codex-search-input">
                Search the encyclopedia
            </label>

            <div className="codex-search__fieldWrap">
                <input
                    id="codex-search-input"
                    className="codex-search__input"
                    type="search"
                    value={value}
                    onChange={(event) => onChange(event.target.value)}
                    onKeyDown={(event) => {
                        if (event.key === "Enter") onConfirmQuery();
                    }}
                    placeholder="Search by name or description"
                    autoComplete="off"
                    spellCheck={false}
                    role="combobox"
                    aria-autocomplete="none"
                    aria-expanded={false}
                />

                <div className="codex-search__meta" aria-live="polite">
                    {resultCount === totalCount
                        ? `${totalCount} entries`
                        : `${resultCount} / ${totalCount}`}
                </div>
            </div>
        </div>
    );
}
