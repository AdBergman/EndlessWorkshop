import type { ReactNode } from "react";
import { addressOf } from "@/app/addresses";
import { useAddress } from "@/app/useAddress";
import { linesOf, neighbourLinesOf, ranks, rowLine } from "@/game/buildings/linesOf";
import type { District } from "@/game/cityTypes";
import { emblemOf } from "@/game/emblems";
import { forWhom } from "@/game/forWhom";
import { GameText } from "@/game/GameText";
import { isHelping, nameOfYield, pictureOf } from "@/game/helpsWith";
import { isFor } from "@/game/isFor";
import { ThingLink } from "@/game/ThingLink";
import type { ApprovalFromTechnology, ApprovalFromTrait, EffectLine } from "@/game/types";
import { textInWords } from "@/game/words";
import { capitalized } from "@/parts/capitalized";
import { DataTable, type Column } from "@/parts/DataTable";
import { GroupHeading } from "@/parts/GroupHeading";
import { Notes } from "@/parts/HowItWorks";
import { RowName } from "@/parts/RowName";
import { sorted } from "@/parts/sorted";
import { BuildingName } from "../BuildingName";
import { asDistrictEntry, eraOf, findImprovements, inOrder, traitsFor, type Entry } from "../cityList";
import { improvementColumns, rowOf, sortingOf, type Row } from "../columns";
import { iconOfResource } from "../look";
import { findResources, pictureOfResource } from "../resourceList";
import { RowLines } from "../RowLines";
import { boosterInWords } from "../words";
import styles from "./Approval.module.css";
import { Folds } from "./Folds";
import type { ApprovalProps } from "./HowApprovalWorks";
import { Section } from "./Section";

/** What a City can build or use, a technology, or a trait. A District can have some only from traits. */
type Giver = Row & { technology?: ApprovalFromTechnology; traits?: ApprovalFromTrait[] };

const helps = "approval";

/** The words of the columns here. */
const titles: Record<string, string> = { name: "Source", gives: "Effect", with: "Unlocked by", limit: "Limit" };

/** Everything that gives Approval, by Era, with the columns of the improvements: what it gives besides stands back. */
export function Raises(props: ApprovalProps) {
  const { approval, answer, factions, player, openKey, opened } = props;
  const { params, adjust } = useAddress();
  const { faction } = player;
  const { era } = props.filters;
  const columns = columnsOf(props);
  const sorting = sortingOf(params.get("sort"), columns, { q: "" });
  const rows = sorted(giversOf(props), columns, sorting);

  const eraOfRow = ({ technology, entry }: Giver) => technology?.era ?? (entry && eraOf(entry, faction));
  // Nobody can say when something without a fixed Era comes, so it stays with what can be had.
  const isLater = (row: Giver) => era !== undefined && (eraOfRow(row) ?? 0) > era;
  const industry = columns.find(({ id }) => id === "industry");
  // Next to amounts of Industry another price would seem to be the lowest.
  const costsOther = (row: Giver) => sorting.column === "industry" && industry?.sortValue?.(row) === undefined;
  const group = (later: boolean, other: boolean) => {
    const its = rows.filter((row) => isLater(row) === later && costsOther(row) === other);
    const time = later ? `From Era ${era! + 1} on` : era && `By Era ${era}`;
    const title = capitalized([time, other && "other costs"].filter(Boolean).join(", "));
    const heading = title && <GroupHeading title={title} amount={its.length} />;
    return { id: `${later ? "later" : "now"}${other ? "-other" : ""}`, heading, rows: its };
  };
  const groups = [group(false, false), group(false, true), group(true, false), group(true, true)].filter((one) => one.rows.length > 0);
  const boosterRule = boosterInWords(answer.resourceRules);
  return (
    <Section id="raises" title="Gains">
      <DataTable
        label="Gains"
        columns={columns}
        rows={rows}
        groups={groups}
        rowKey={({ key }) => key}
        sorting={sorting}
        onSort={(sort) => adjust({ sort })}
        openKey={openKey}
        opened={opened}
        empty="Nothing that this faction can have."
      />
      {boosterRule && rows.some(({ booster }) => booster) && (
        <Notes>
          <p>{boosterRule}</p>
        </Notes>
      )}
      <Folds causes={approval.gains} events={approval.givenByEvents} factions={factions} faction={faction} />
    </Section>
  );
}

/** A search of the other lists can still stand in the address. Here is everything. */
function giversOf({ approval, answer, player }: ApprovalProps): Giver[] {
  const { faction } = player;
  const filters = { q: "", faction, helps } as const;
  const givesByItself = ({ building, district }: Entry) =>
    [...linesOf(building, player, helps), ...(district ? neighbourLinesOf(district, player, helps) : [])].some(({ rank }) => rank === ranks.gives);
  const traits = approval.fromFactions.filter((one) => !faction || one.faction.key === faction.key);
  const traitsOn = (district?: District) => (district ? traits.filter((one) => isAbout(one, district)) : []);
  const isAboutNone = (one: ApprovalFromTrait) => !answer.districts.some((district) => isAbout(one, district));

  const buildings = [
    ...findImprovements(answer.improvements, filters, player).found,
    ...answer.districts.filter(({ building }) => isFor(building, faction)).map(asDistrictEntry),
  ].filter((entry) => givesByItself(entry) || traitsOn(entry.district).length > 0);
  return [
    ...inOrder(buildings, filters, player).map((entry) => ({ ...rowOf(entry), traits: traitsOn(entry.district) })),
    ...approval.technologies.filter((one) => isFor(one, faction)).map((technology) => ({ key: technology.by.key, technology })),
    ...findResources(answer.resources, filters).found.map((booster) => ({ key: booster.ref.key, booster })),
    ...traits.filter(isAboutNone).map((one) => ({ key: `${one.faction.key} ${one.trait.key}`, traits: [one] })),
  ];
}

/** The trait gives it to this District: both say the same line. */
const isAbout = ({ faction, lines }: ApprovalFromTrait, district: District) =>
  traitsFor(district, faction)?.lines.some((line) => isHelping(line, helps) && lines.some((one) => textInWords(one.text) === textInWords(line.text))) ??
  false;

function columnsOf({ approval, answer, factions, player, plan, onOpen }: ApprovalProps): Column<Giver>[] {
  const { faction } = player;
  const linesFrom = (lines: EffectLine[]) => <RowLines lines={lines.map((line) => rowLine(line, helps))} nothing="" />;

  /** What a column says of a row that is no building. Undefined: the same as in the list of improvements. */
  const cells: Record<string, (row: Giver) => ReactNode> = {
    name({ entry, booster, technology, traits = [] }) {
      if (entry) {
        const also = traits.map((one) => `Trait ${faction ? one.trait.name : `${one.trait.name} of the ${one.faction.name}`}`);
        return <BuildingName {...{ entry, factions, faction, helps, onOpen, also }} />;
      }
      if (booster) {
        return <RowName name={booster.ref.name} icon={iconOfResource(booster)} note="Resource Booster" onOpen={() => onOpen(booster.ref)} />;
      }
      if (technology) {
        const who = !faction && capitalized(forWhom(technology.onlyFor, factions) ?? "");
        return <RowName name={technology.by.name} note={["Technology", who]} link={{ to: addressOf(technology.by) }} />;
      }
      const [{ trait, faction: of }] = traits;
      return <RowName name={trait.name} icon={emblemOf(of)} note={faction ? "Trait" : `Trait of the ${of.name}`} link={{ to: addressOf(trait) }} />;
    },
    gives(row) {
      const { entry, technology, traits = [] } = row;
      if (technology) return linesFrom(technology.lines);
      if (!entry) return traits.length > 0 ? linesFrom(traits[0].lines) : undefined;
      const [example] = approval.gains.filter(({ by }) => by.kind === "pointOfInterest");
      if (approval.ofTheirTile.some(({ key }) => key === entry.building.ref.key)) {
        return (
          <>
            {columns.gives.cell(row)}
            <div>Only the yields of its own tile{example && `, such as Approval from ${example.by.name}`}</div>
          </>
        );
      }
      if (traits.length === 0) return undefined;
      const lines = traits.flatMap((one) => one.lines).filter((line) => isHelping(line, helps));
      return <RowLines lines={[...lines.map((line) => rowLine(line, helps)), ...linesOf(entry.building, player, helps)]} isAsked nothing="" />;
    },
    resources({ booster, technology }) {
      if (technology?.lowestPrice !== undefined) {
        return <Amount before="from " number={technology.lowestPrice} icon={pictureOf("science")} name={nameOfYield("science")} />;
      }
      const amount = answer.resourceRules.boosterForEachCity;
      if (!booster || amount === null) return undefined;
      return <Amount number={amount} icon={pictureOfResource(booster)} name={booster.ref.name} after=" per City" />;
    },
    with({ entry, traits: [one] = [] }) {
      if (entry || !one) return undefined;
      return one.quest ? <>Quest <ThingLink thing={one.quest} /></> : "From the start";
    },
    era: ({ technology }) => technology?.era,
  };
  const shared = improvementColumns({ factions, player, helps, plan, onOpen });
  const columns = Object.fromEntries(shared.map((column) => [column.id, column]));
  return shared.map((column): Column<Giver> => ({
    ...column,
    title: titles[column.id] ?? column.title,
    cell: (row) => cells[column.id]?.(row) ?? column.cell(row),
    sortValue: column.sortValue && ((row) => valueOf(row, column.id) ?? column.sortValue!(row)),
  }));
}

interface AmountProps {
  before?: string;
  number: number;
  icon?: string;
  name: string;
  after?: string;
}

/** "from 245 Science", "10 Klax per City". The icon stands for the name, which is only heard. */
const Amount = ({ before = "", number, icon, name, after }: AmountProps) => (
  <span className={styles.amount}>
    <GameText text={[{ text: `${before}${number.toLocaleString("en")} ` }, ...(icon ? [{ icon }] : [])]} />
    <span className={icon && "heard"}>{name}</span>
    {after}
  </span>
);

/** What a row that is no building is sorted by. */
function valueOf({ entry, technology, traits: [one] = [] }: Giver, column: string): string | number | undefined {
  if (column === "name") return entry ? undefined : (technology?.by.name ?? one?.trait.name);
  return column === "era" ? technology?.era : undefined;
}
