import { getCodexRowIcon } from "@/features/icons/codexRowIcons";
import { IconImg } from "@/features/icons/IconImg";
import type { CodexEntry } from "@/types/dataTypes";

type Props = {
    entry: CodexEntry;
    size?: number;
};

export default function CodexRowIcon({ entry, size = 24 }: Props) {
    const icon = getCodexRowIcon(entry);
    // Keep the column, so names line up with the rows that do have a symbol.
    if (!icon) return <span className="codex-kindIcon--row" style={{ width: size }} aria-hidden="true" />;

    return (
        <IconImg
            path={icon.path}
            title=""
            className={`codex-kindIcon codex-kindIcon--row ${icon.isMonochrome ? "codex-kindIcon--monochrome" : ""}`}
            size={size}
            decorative
        />
    );
}
