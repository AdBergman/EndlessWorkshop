import { listed } from "@/game/listed";
import type { MajorFactionAnswer } from "@/game/factionTypes";
import { EffectLines } from "@/game/GameText";
import { Names } from "@/game/Names";
import { ThingLink } from "@/game/ThingLink";
import type { Ref } from "@/game/types";
import { NamesToo } from "./NamesToo";
import { Rows, type Row } from "./Rows";
import { isTechnologyFromTheStart, lineInWords, oncePerName } from "./words";

/** What is there on the first turn. */
export function StartsWith({ faction }: { faction: MajorFactionAnswer }) {
  const { startsWith, units, heroes, traits, technologies } = faction;
  const rows: Row[] = startsWith
    .filter(({ kind }) => kind === "hero")
    .map((hero) => {
      const row = heroes.find(({ ref }) => ref.key === hero.key);
      return { title: "Hero", content: <InFirstArmy thing={hero} facts={row && [row.heroClass, row.unitClass.name]} /> };
    });
  rows.push({
    title: "Units",
    content: listed(
      oncePerName(startsWith.filter(({ kind }) => kind !== "hero")).map(({ thing, amount }) => {
        const row = units.find(({ ref }) => ref.key === thing.key);
        const health = row?.health === null ? "Health not known" : `${row?.health} Health`;
        return <InFirstArmy thing={thing} amount={amount} facts={row && [row.unitClass.name, health]} />;
      }),
    ),
  });
  for (const { gives, effects } of traits.filter(isTechnologyFromTheStart)) {
    // Its own answer can know more than the trait of the same name.
    const own = technologies.find((technology) => gives.some(({ key }) => key === technology.ref.key));
    const said = new Set(effects.map(lineInWords));
    const lines = [...effects, ...(own?.effects.filter((line) => !said.has(lineInWords(line))) ?? [])];
    rows.push({
      title: <Names things={gives} />,
      note: "Technology",
      content: (
        <>
          <EffectLines effects={lines} />
          {lines.length === 0 && own && own.opens.length + own.opensToo.length > 0 && (
            <>
              Opens <NamesToo things={own.opens} names={own.opensToo} />
            </>
          )}
        </>
      ),
    });
  }
  return <Rows rows={rows} />;
}

/** "2 Larva (Swarm, 90 Health)". */
const InFirstArmy = ({ thing, amount = 1, facts }: { thing: Ref; amount?: number; facts?: string[] }) => (
  <>
    {amount > 1 && `${amount} `}
    <ThingLink thing={thing} />
    {facts && <span className="muted"> ({facts.join(", ")})</span>}
  </>
);
