import type { ReactNode } from "react";
import { GameText } from "@/game/GameText";
import { theFactions } from "@/game/forWhom";
import type { Named } from "@/game/named";
import { NotKnown } from "@/game/NotKnown";
import { ThingLink } from "@/game/ThingLink";
import type { Approval, CapChange, Ref } from "@/game/types";
import { allOf, signed } from "@/game/words";
import { DataTable, type Column } from "@/parts/DataTable";
import { capitalized } from "@/parts/capitalized";
import styles from "./Approval.module.css";
import { Section } from "./Section";

interface CityCapProps {
  cap: Approval["cityCap"];
  faction?: Named;
}

interface CapRow {
  key: string;
  name: ReactNode;
  note?: ReactNode;
  cap: ReactNode;
}

/** How many Cities a player can have before the next one costs Approval everywhere. */
export function CityCap({ cap, faction }: CityCapProps) {
  const rows = [...forEverybody(cap), ...forSome(cap).filter(({ factions }) => !faction || factions.some(({ key }) => key === faction.key))];
  return (
    <Section id="too-many-cities" title="City Cap" begins={<p>Up to this many Cities cost no Approval.</p>}>
      <DataTable label="City Cap" columns={columns} rows={rows} rowKey={({ key }) => key} empty={<NotKnown />} />
    </Section>
  );
}

const columns: Column<CapRow>[] = [
  {
    id: "name",
    title: "From",
    className: styles.first,
    cell: ({ name, note }) => (
      <>
        <strong className={styles.name}>{name}</strong>
        {note && <small>{note}</small>}
      </>
    ),
  },
  { id: "cap", title: "Cities", wraps: 300, place: "text", cell: ({ cap }) => cap },
];

const byEras = (changes: CapChange[]) => changes.filter(({ era, adds }) => era && adds);

function forEverybody({ start, changes }: Approval["cityCap"]): CapRow[] {
  const byAmount = Map.groupBy(byEras(changes), ({ adds }) => adds!);
  return [
    ...(start === null ? [] : [{ key: "start", name: "At the start", cap: start }]),
    ...[...byAmount].map(([adds, some]) => ({
      key: `eras ${adds}`,
      name: `Era ${allOf(some.map(({ era }) => `${era}`))}`,
      cap: `${signed(adds)}${some.length > 1 ? " with each" : ""}`,
    })),
    ...changes.flatMap((change) =>
      change.deed
        ? {
            key: change.deed.ref.key,
            name: <ThingLink thing={change.deed.ref} />,
            note: (
              <>
                Deed of Tidefall {change.deed.tidefall}
                {change.deed.text && (
                  <>
                    : <GameText text={change.deed.text} />
                  </>
                )}
              </>
            ),
            cap: adding(change),
          }
        : [],
    ),
  ];
}

/** Those that have the same limit stand together. */
function forSome({ start, changes }: Approval["cityCap"]): (CapRow & { factions: Ref[] })[] {
  const rowFor = (factions: Ref[], key: string, cap: string) => ({ key, name: capitalized(theFactions(factions)), cap, factions });
  const limits = [...new Set(changes.flatMap(({ most }) => most ?? []))];
  const [firstEra] = byEras(changes);
  return [
    ...limits.map((limit) =>
      rowFor(
        changes.filter(({ most }) => most === limit).flatMap(({ factions }) => factions),
        `most ${limit}`,
        `It stays at ${limit}`,
      ),
    ),
    ...changes.flatMap((change) => {
      const { adds = 0, territories, factions, gauge } = change;
      const key = factions.map((one) => one.key).join();
      if (gauge) return rowFor(factions, `${key} ${gauge.name}`, `${adding(change)} with ${gauge.name} at ${gauge.at}${gauge.unit ? ` ${gauge.unit}` : ""}`);
      if (adds >= 0 || factions.length === 0) return [];
      const more = territories ? `, and each City can attach ${territories} ${territories === 1 ? "Territory" : "Territories"} more` : "";
      const isNone = start !== null && start + adds < 1 && firstEra;
      return rowFor(factions, key, `${signed(adds)}${more}${isNone ? `. Whether the Capital alone is one too many before Era ${firstEra.era}: Not known` : ""}`);
    }),
  ];
}

const adding = ({ adds }: CapChange) => (adds === undefined ? "No limit any more" : signed(adds));
