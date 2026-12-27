import { renderCodexLabel } from "@/lib/codex/codexLabelRenderer";
import type {
    CodexHeroStartingSkill,
    CodexHeroLink,
    CodexHeroRichEnrichment,
    CodexHeroSkillOption,
    CodexHeroSkillUnlockGroup,
    CodexHeroSkillTree,
} from "@/lib/codex/codexHeroRichEnrichment";
import type { CodexHeroStatGroup } from "@/lib/codex/codexHeroStats";
import { renderDescriptionLine } from "@/lib/descriptionLine/descriptionLineRenderer";
import {
    getCodexRosterStatColumns,
    hasCodexStatValues,
    type CodexStatSheet,
} from "@/lib/codex/codexStatSheet";
import type { CodexEntry } from "@/types/dataTypes";
import type { ReactNode } from "react";
import CodexInlineEntityLink from "./CodexInlineEntityLink";
import CodexStatGrid from "./CodexStatGrid";

type Props = {
    enrichment: CodexHeroRichEnrichment;
    statGroups: CodexHeroStatGroup[];
    statSheet: CodexStatSheet;
    onSelect: (entry: CodexEntry) => void;
};

export default function CodexHeroProfileSection({ enrichment, statGroups, statSheet, onSelect }: Props) {
    if (
        !enrichment.origin &&
        !enrichment.classLabel &&
        statGroups.length === 0 &&
        enrichment.skillPathTypes.length === 0 &&
        enrichment.startingSkills.length === 0 &&
        enrichment.skillOptions.length === 0
    ) {
        return null;
    }

    return (
        <section className="codex-detail__section codex-heroProfile" aria-labelledby="codex-hero-profile-heading">
            <div className="codex-sectionLabel" id="codex-hero-profile-heading">
                Hero profile
            </div>

            <div className="codex-heroProfile__groups">
                {enrichment.origin ? (
                    <HeroProfileGroup label="Faction">
                        <HeroProfileLink link={enrichment.origin} onSelect={onSelect} />
                    </HeroProfileGroup>
                ) : null}

                {enrichment.classLabel ? (
                    <HeroProfileGroup label="Class">
                        {renderCodexLabel(enrichment.classLabel)}
                    </HeroProfileGroup>
                ) : null}

                {statGroups.length > 0 ? (
                    <HeroProfileGroup label="Stats">
                        <HeroStatGroups statGroups={statGroups} statSheet={statSheet} />
                    </HeroProfileGroup>
                ) : null}

                {enrichment.skillPathTypes.length > 0 ? (
                    <HeroProfileGroup label="Skill paths">
                        <span className="codex-heroProfile__inlineList">
                            {enrichment.skillPathTypes.map((label, index) => (
                                <span className="codex-heroProfile__inlineItem" key={label}>
                                    {index > 0 ? <span className="codex-heroProfile__separator">·</span> : null}
                                    <span>{label}</span>
                                </span>
                            ))}
                        </span>
                    </HeroProfileGroup>
                ) : null}

                {enrichment.startingSkills.length > 0 ? (
                    <HeroProfileGroup label="Starting skills">
                        <div className="codex-heroProfile__skillList">
                            {enrichment.startingSkills.map((skill) => (
                                <HeroStartingSkill key={skill.key} skill={skill} onSelect={onSelect} />
                            ))}
                        </div>
                    </HeroProfileGroup>
                ) : null}

                {enrichment.skillOptions.length > 0 ? (
                    <HeroProfileGroup label="Skill options">
                        <div className="codex-heroProfile__treeList">
                            {enrichment.skillOptions.map((tree) => (
                                <HeroSkillTreeOptions
                                    key={tree.key}
                                    tree={tree}
                                    onSelect={onSelect}
                                />
                            ))}
                        </div>
                    </HeroProfileGroup>
                ) : null}
            </div>
        </section>
    );
}

function HeroStatGroups({
    statGroups,
    statSheet,
}: {
    statGroups: readonly CodexHeroStatGroup[];
    statSheet: CodexStatSheet;
}) {
    return (
        <div className="codex-heroProfile__statGroups">
            {statGroups.map((group) => (
                <section
                    className="codex-heroProfile__statGroup"
                    aria-label={group.label}
                    key={group.key}
                >
                    <div className="codex-heroProfile__statGroupLabel">{group.label}</div>
                    {group.key === "base" && hasCodexStatValues(statSheet) ? (
                        <CodexStatGrid columns={getCodexRosterStatColumns("heroes")} sheet={statSheet} />
                    ) : (
                        <div className="codex-heroProfile__statGrid">
                            {group.lines.map((line, index) => (
                                <span className="codex-heroProfile__statLine" key={`${group.key}-${index}`}>
                                    {renderDescriptionLine(line)}
                                </span>
                            ))}
                        </div>
                    )}
                </section>
            ))}
        </div>
    );
}

function HeroProfileGroup({
    label,
    children,
}: {
    label: string;
    children: ReactNode;
}) {
    return (
        <div className="codex-heroProfile__group">
            <div className="codex-heroProfile__label">{label}</div>
            <div className="codex-heroProfile__value">{children}</div>
        </div>
    );
}

function HeroProfileLink({
    link,
    onSelect,
}: {
    link: CodexHeroLink;
    onSelect: (entry: CodexEntry) => void;
}) {
    return (
        <CodexInlineEntityLink entry={link.entry} onSelect={onSelect}>
            {renderCodexLabel(link.label)}
        </CodexInlineEntityLink>
    );
}

function HeroStartingSkill({
    skill,
    onSelect,
}: {
    skill: CodexHeroStartingSkill;
    onSelect: (entry: CodexEntry) => void;
}) {
    return (
        <article className="codex-heroProfile__skill">
            <div className="codex-heroProfile__skillHeader">
                <HeroSkillTitle skill={skill} onSelect={onSelect} />
                {skill.mechanicKind ? (
                    <span className="codex-heroProfile__skillKind">{skill.mechanicKind}</span>
                ) : null}
            </div>

            {skill.summaryLines.length > 0 ? (
                <div className="codex-heroProfile__skillLines">
                    {skill.summaryLines.map((line, index) => (
                        <div className="codex-heroProfile__skillLine" key={`${skill.key}-line-${index}`}>
                            {renderDescriptionLine(line)}
                        </div>
                    ))}
                </div>
            ) : null}

        </article>
    );
}

function HeroSkillTitle({
    skill,
    onSelect,
}: {
    skill: CodexHeroStartingSkill;
    onSelect: (entry: CodexEntry) => void;
}) {
    return (
        <span className="codex-heroProfile__skillName">
            {skill.primaryAbility ? (
                <CodexInlineEntityLink entry={skill.primaryAbility.entry} onSelect={onSelect}>
                    {renderCodexLabel(skill.label)}
                </CodexInlineEntityLink>
            ) : (
                renderCodexLabel(skill.label)
            )}
        </span>
    );
}

function HeroSkillTreeOptions({
    tree,
    onSelect,
}: {
    tree: CodexHeroSkillTree;
    onSelect: (entry: CodexEntry) => void;
}) {
    return (
        <section className="codex-heroProfile__tree" aria-label={`${tree.label} skill options`}>
            <div className="codex-heroProfile__treeTitle">{renderCodexLabel(tree.label)}</div>
            <div className="codex-heroProfile__unlockGroupList">
                {tree.unlockGroups.map((group) => (
                    <HeroSkillUnlockGroupOptions
                        key={group.key}
                        group={group}
                        onSelect={onSelect}
                    />
                ))}
            </div>
        </section>
    );
}

function HeroSkillUnlockGroupOptions({
    group,
    onSelect,
}: {
    group: CodexHeroSkillUnlockGroup;
    onSelect: (entry: CodexEntry) => void;
}) {
    const ariaLabel = typeof group.unlockThreshold === "number"
        ? `Unlock threshold ${group.unlockThreshold}`
        : "Skill option group";

    return (
        <section className="codex-heroProfile__unlockGroup" aria-label={ariaLabel}>
            <div className="codex-heroProfile__unlockGroupHeader">
                {typeof group.unlockThreshold === "number" ? (
                    <span>Unlock threshold: {group.unlockThreshold}</span>
                ) : (
                    <span>Unlock threshold unavailable</span>
                )}
            </div>
            <div className="codex-heroProfile__optionList">
                {group.skills.map((skill) => (
                    <HeroSkillOption key={skill.key} skill={skill} onSelect={onSelect} />
                ))}
            </div>
        </section>
    );
}

function HeroSkillOption({
    skill,
    onSelect,
}: {
    skill: CodexHeroSkillOption;
    onSelect: (entry: CodexEntry) => void;
}) {
    return (
        <article className="codex-heroProfile__option">
            <div className="codex-heroProfile__optionHeader">
                <HeroSkillTitle skill={skill} onSelect={onSelect} />
            </div>

            {skill.summaryLines.length > 0 ? (
                <div className="codex-heroProfile__skillLines">
                    {skill.summaryLines.map((line, index) => (
                        <div className="codex-heroProfile__skillLine" key={`${skill.key}-option-line-${index}`}>
                            {renderDescriptionLine(line)}
                        </div>
                    ))}
                </div>
            ) : null}
        </article>
    );
}
