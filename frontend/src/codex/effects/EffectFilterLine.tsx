import { useAddress } from "@/app/useAddress";
import type { EffectRow } from "@/game/codexTypes";
import { allOfKind } from "@/game/kinds";
import { SearchNotes } from "@/game/SearchNotes";
import type { SearchResult } from "@/game/sentences";
import { countOf } from "@/parts/countOf";
import { FilterLine } from "@/parts/FilterLine";
import { Choice, SearchBox } from "@/parts/Toolbar";
import { doing, filtersOf, owners } from "./effectList";
import styles from "./EffectFilterLine.module.css";

const none = { q: null, kind: null, does: null, who: null, negative: null };

/** What to look for, and whether as a list or as icons. */
export function EffectFilterLine({ result, all }: { result: SearchResult<EffectRow>; all: number }) {
  const { params, adjust, go } = useAddress();
  const { kind, does, who, isNegative } = filtersOf(params);
  const areIcons = params.get("show") === "icons";
  const choices = (
    <>
      <Choice
        label="Abilities or statuses"
        all="All kinds"
        options={[
          { value: "ability", name: "Abilities" },
          { value: "status", name: "Statuses" },
        ]}
        value={kind ?? ""}
        onChange={(kind) => adjust({ kind }, "")}
      />
      {kind !== "status" && (
        <Choice
          label="What an ability does"
          all="What it does"
          options={Object.entries(doing).map(([value, name]) => ({ value, name }))}
          value={does ?? ""}
          onChange={(does) => adjust({ does }, "")}
        />
      )}
      <Choice
        label="Who has or brings it"
        all="Who has it"
        options={owners.map((value) => ({ value, name: allOfKind(value) }))}
        value={who ?? ""}
        onChange={(who) => adjust({ who }, "")}
      />
      {kind !== "ability" && (
        <label className={styles.negative}>
          <input type="checkbox" checked={isNegative} onChange={() => adjust({ negative: isNegative ? null : "1" }, "")} /> Only negative
        </label>
      )}
    </>
  );
  return (
    <>
      <FilterLine
        search={
          <SearchBox
            label="Search abilities and statuses"
            example="Names and what they do: against Flying, heal"
            short="Name, or what it does"
            value={params.get("q") ?? ""}
            onChange={(q) => adjust({ q }, "")}
          />
        }
        choices={choices}
        filters={[
          { name: "kind", words: kind && allOfKind(kind) },
          { name: "does", words: does && doing[does] },
          { name: "who", words: who && allOfKind(who) },
          { name: "negative", words: isNegative ? "Only negative" : undefined },
        ]}
        onRemove={(name) => adjust({ [name]: null }, "")}
        onReset={() => adjust(none, "")}
        count={countOf(result.found.length, all, "abilities and statuses")}
      >
        <div role="group" aria-label="Show as" className={styles.show}>
          <button aria-pressed={!areIcons} onClick={() => adjust({ show: null })}>
            List
          </button>
          <button aria-pressed={areIcons} onClick={() => adjust({ show: "icons" })}>
            Icons
          </button>
        </div>
      </FilterLine>
      <SearchNotes
        result={result}
        inside="with these filters"
        all="abilities and statuses"
        onShowMore={() => go({ ...none, q: params.get("q") })}
      />
    </>
  );
}
