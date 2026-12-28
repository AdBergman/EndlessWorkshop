import { useDeferredValue, useMemo, useRef } from "react";
import { usePlaceOfAddress } from "@/app/place";
import { useAddress } from "@/app/useAddress";
import { PlaceName } from "@/app/whereFrom";
import PageSeo from "@/components/Seo/PageSeo";
import { publicRouteSeo } from "@/components/Seo/routeSeo";
import { Answer, Loading } from "@/game/Answer";
import type { EffectsAnswer } from "@/game/codexTypes";
import { useAnswer } from "@/game/load";
import { NothingFound } from "@/game/NothingFound";
import art from "@/parts/art/codex.webp";
import smallArt from "@/parts/art/codex-small.webp";
import { Banner } from "@/parts/Banner";
import { useMarks } from "@/parts/useMarks";
import { intoNames, walkNames } from "@/parts/walkNames";
import { CodexTabs } from "../CodexTabs";
import { groupNames } from "../lists";
import { EffectFilterLine } from "./EffectFilterLine";
import { filtersOf, found, inGroups } from "./effectList";
import { Icons } from "./Icons";
import { Rows } from "./Rows";
import { useOpenGroups } from "./useOpenGroups";
import styles from "./EffectsPage.module.css";

/** All abilities and statuses in one list, because a player who sees an icon cannot know which of the two it is. */
export default function EffectsPage() {
  return (
    <main className="page">
      <PageSeo
        title={`Abilities and statuses | ${publicRouteSeo.codex.title}`}
        description="Every ability and status of Endless Legend 2 with its icon: what it does, how long it stays, and who brings it."
        path="/codex?view=effects"
      />
      <Banner subject="Codex" title="Abilities and statuses" art={art} smallArt={smallArt} />
      <CodexTabs current="Abilities and statuses" />
      <Answer of="abilities and statuses">
        <PlaceName value="Abilities and statuses">
          <Effects />
        </PlaceName>
      </Answer>
    </main>
  );
}

function Effects() {
  const { params, adjust } = useAddress();
  const rows = useAnswer<EffectsAnswer>("/effects")?.effects;
  usePlaceOfAddress(!!rows);
  // Letters come first, and then the many rows.
  const query = useDeferredValue(params.toString());
  const filters = useMemo(() => filtersOf(new URLSearchParams(query)), [query]);
  const result = useMemo(() => rows && found(rows, filters), [rows, filters]);
  const groups = useMemo(() => inGroups(result?.found ?? []), [result]);
  const { isOpen, toggle } = useOpenGroups(filters, groups[0]?.group);
  const place = useRef<HTMLDivElement>(null);
  useMarks(place, filters.question);
  if (!rows || !result) return <Loading of="abilities and statuses" />;

  const areIcons = params.get("show") === "icons";
  const Group = areIcons ? Icons : Rows;
  const withoutFilters = { kind: null, does: null, who: null, negative: null };
  return (
    <div className={styles.content} onKeyDown={intoNames}>
      <EffectFilterLine result={result} all={rows.length} />
      <div ref={place} onKeyDown={walkNames}>
        {!areIcons && groups.length > 0 && (
          <div className={styles.titles}>
            <span>Name</span>
            <span>What it does</span>
            <span>Who has or brings it</span>
          </div>
        )}
        {groups.map(({ group, rows }) => (
          <section key={group} className={styles.group}>
            <h2>
              <button aria-expanded={isOpen(group)} onClick={() => toggle(group)}>
                {groupNames[group]} <small>{rows.length}</small>
              </button>
            </h2>
            {isOpen(group) && <Group rows={rows} />}
          </section>
        ))}
        {groups.length === 0 && (
          <NothingFound
            one="ability or status"
            question={filters.question}
            onWithoutFilters={result.more > 0 || !filters.question ? () => adjust(withoutFilters) : undefined}
          />
        )}
      </div>
    </div>
  );
}
