import { getDescriptionTokenIcon } from "@/features/icons/descriptionTokenIcons";
import { IconImg } from "@/features/icons/IconImg";

type Props = {
    token: string;
    label: string;
    size?: number;
};

export default function CodexStatIcon({ token, label, size = 16 }: Props) {
    const path = getDescriptionTokenIcon(token)?.path;
    if (!path) return null;

    return <IconImg path={path} title={label} className="codex-statIcon" size={size} decorative />;
}
