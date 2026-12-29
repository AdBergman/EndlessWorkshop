import { Fragment, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { useAddress } from "@/app/useAddress";
import { Answer } from "@/game/Answer";
import type { Building, CitiesAnswer, District } from "@/game/cityTypes";
import { Emblem } from "@/game/Emblem";
import { theFactions } from "@/game/forWhom";
import { GameText } from "@/game/GameText";
import { nameOfYield } from "@/game/helpsWith";
import { useAnswer } from "@/game/load";
import type { Named } from "@/game/named";
import { ThingLink } from "@/game/ThingLink";
import type { Approval, ApprovalLoss, ApprovalStep, CapChange, EffectLine, Kind, Share, Vocation } from "@/game/types";
import { allOf, anyOf, signed, textInWords, turns } from "@/game/words";
import { Proof } from "@/parts/HowItWorks";
import { Reading, type Chapter } from "@/parts/Reading";
import type { Tab } from "@/parts/Tabs";
import { TitleLine } from "@/parts/TitleLine";
import { Choice } from "@/parts/Toolbar";
import { tabsLabel } from "./CityFilters";
import { eraOf } from "./cityList";
import { eraInWords } from "./words";

interface HowApprovalWorksProps extends RulesProps {
  tabs: Tab[];
  factions: Named[];
}

interface RulesProps {
  /** Undefined while it is on the way. */
  answer?: CitiesAnswer;
  /** Who reads it. */
  faction?: Named;
}

/** "Why is my Approval falling?" */
export function HowApprovalWorks({ tabs, factions, ...props }: HowApprovalWorksProps) {
  const { adjust } = useAddress();
  return (
    <>
      <TitleLine isLarge title="How Approval works" tabs={{ label: tabsLabel, tabs }}>
        <Choice
          label="Faction"
          all="For every faction"
          options={factions.map(({ key, name }) => ({ value: key, name: `For the ${name}` }))}
          value={props.faction?.key ?? ""}
          onChange={(key) => adjust({ faction: key || null })}
        />
      </TitleLine>
      <Answer of="rules of Approval">
        <Rules {...props} />
      </Answer>
    </>
  );
}

function Rules({ answer, faction }: RulesProps) {
  const approval = useAnswer<Approval>("/approval");
  return approval && answer && <Chapters approval={approval} {...answer} faction={faction} />;
}

interface ChaptersProps {
  approval: Approval;
  improvements: Building[];
  districts: District[];
  faction?: Named;
}

function Chapters({ approval, improvements, districts, faction }: ChaptersProps) {
  const { addressWith } = useAddress();
  const { start, steps, vocations, cityCap, fromEvents, fromFactions, losses, overthrow, noneByWater } = approval;
  const ownPeople = vocations.flatMap(({ name, exceptions }) =>
    exceptions.flatMap(({ faction: of, own }) => (own && (!faction || faction.key === of.key) ? [{ of, name, own }] : [])),
  );
  const lossesOf = (kind: Kind) => losses.filter(({ by }) => by.kind === kind);
  const beside = districts.flatMap(({ building, adjacency }) =>
    adjacency.flatMap((one) => (one.of === "approval" && one.amount && one.amount < 0 ? [{ ...one, name: building.ref.name, amount: one.amount }] : [])),
  );
  const [worst] = lossesOf("status");
  const chapters: Chapter[] = [
    {
      id: "gives",
      title: "What it gives",
      content: (
        <>
          {start !== null && <p>Every City starts with {start} Approval.</p>}
          <WhatMatters steps={steps} />
          {steps.length > 0 && <Steps steps={steps} />}
        </>
      ),
    },
    {
      id: "raises",
      title: "What raises it",
      content: (
        <>
          <p>
            <Link to={addressWith({ view: null, helps: "approval" })}>Improvements, Districts and Resource Boosters that give Approval</Link>
          </p>
          <FromTraits lines={fromFactions} faction={faction} />
        </>
      ),
    },
    {
      id: "lowers",
      title: "What lowers it",
      content: (
        <>
          {growthInWords(vocations).map((words) => (
            <p key={words}>{words}</p>
          ))}
          {ownPeople.map(({ of, name, own }) => (
            <p key={of.key + name}>
              {!faction && `For the ${of.name}: `}
              {signed(own.approval)} more for each {own.people.name} among your {name}.
            </p>
          ))}
          {(faction ? noneByWater.filter(({ key }) => key === faction.key) : noneByWater).map(({ key, name }) => (
            <p key={key}>For the {name} a tile beside a River or Lake gives no Approval, nor any other yield.</p>
          ))}
          {beside.map(({ name, beside: neighbours, amount }) => (
            <p key={name}>
              {name} beside {anyOf(neighbours.map((one) => one.name))}: {signed(amount)}.
            </p>
          ))}
          {worst?.lines[0] && (
            <p>
              <ThingLink thing={worst.by} />: <GameText text={worst.lines[0].text} />.
            </p>
          )}
          {fromEvents.map((some) => (
            <p key={some.turns}>
              Some events: {anyOf(some.amounts.map(signed))} for {turns(some.turns)}.
            </p>
          ))}
          <p>War Fatigue and a lack of Dust: how much they take is Not known.</p>
          {!(faction && ownPeople.length > 0) && <Example approval={approval} />}
        </>
      ),
    },
    {
      id: "to-do",
      title: "What to do, and what it costs",
      content: (
        <>
          <Moves vocations={vocations} faction={faction} />
          <p>Attach a Territory instead of founding a City above the cap.</p>
        </>
      ),
    },
    {
      id: "too-many-cities",
      title: "Too many Cities",
      content: (
        <>
          <p>
            {cityCap.first !== null && cityCap.further !== null
              ? `The first above your City Cap costs ${cityCap.first} in every City and Camp, each further one ${cityCap.further} more. Occupied Cities count too.`
              : "What they cost: Not known."}
          </p>
          <CityCapInWords {...cityCap} faction={faction} />
        </>
      ),
    },
    {
      id: "stays-low",
      title: "If it stays low",
      content: (
        <>
          <p>
            In a City that is {steps[0]?.name ?? "at the lowest step"} rebel Armies appear regularly and use up Population, says the game's text. After how many
            turns: Not known.
          </p>
          {overthrow && (
            <p>
              If the average of your empire stays there for {turns(overthrow.after)} at Normal speed, all Councilors lose their seats, all Decrees end, and
              every City has {sharesInWords(overthrow.inCities)} for {turns(overthrow.lasts)}. After that {signed(overthrow.gives)} Approval for{" "}
              {turns(overthrow.givesFor)}.
            </p>
          )}
        </>
      ),
    },
    {
      id: "costs",
      title: "All that costs Approval",
      content: (
        <>
          <Improvements losses={lossesOf("improvement")} improvements={improvements} faction={faction} />
          <Losses title="Peoples" losses={lossesOf("population")} />
          <Losses title="Councilors" losses={lossesOf("councilorEffect")} />
          <Losses title="Statuses" losses={lossesOf("status")} />
          <details>
            <summary>Where the amounts come from</summary>
            <Proof />
          </details>
        </>
      ),
    },
  ];
  return <Reading chapters={chapters} />;
}

/** What raises it without being built. */
function FromTraits({ lines, faction }: { lines: Approval["fromFactions"]; faction?: Named }) {
  // Two factions can have the same trait.
  const traits = Map.groupBy(
    lines.filter((one) => !faction || one.faction.key === faction.key),
    ({ trait }) => trait.key,
  );
  if (traits.size === 0) return null;
  return (
    <>
      <h3>From the traits of a faction</h3>
      <ul>
        {[...traits].map(([key, same]) => (
          <li key={key}>
            {same.map((one) => (
              <div key={one.faction.key}>
                <Emblem faction={one.faction} />
                <ThingLink thing={one.faction} />
              </div>
            ))}
            {same[0].lines.map(({ text }, index) => (
              <div key={index}>
                <GameText text={text} />
              </div>
            ))}
          </li>
        ))}
      </ul>
    </>
  );
}

/** "In a City only 25, 60 and 85 matter: below 60 it loses the +15%." */
function WhatMatters({ steps }: { steps: ApprovalStep[] }) {
  if (steps.length < 2) return null;
  const gain = steps.find(({ inCity }) => inCity.some(({ percent }) => percent > 0));
  const [percent, ...others] = new Set(gain?.inCity.map((share) => share.percent));
  return (
    <p>
      In a City only {allOf(steps.slice(1).map(({ from }) => `${from}`))} matter
      {gain && others.length === 0 && `: below ${gain.from} it loses the ${signed(percent)}%`}. For the average of your empire every point counts.
    </p>
  );
}

function Steps({ steps }: { steps: ApprovalStep[] }) {
  return (
    <table aria-label="What Approval gives">
      <thead>
        <tr>
          <th scope="col">Approval</th>
          <th scope="col">In the City</th>
          <th scope="col">The average of your Cities, for the empire</th>
        </tr>
      </thead>
      <tbody>
        {steps.map((step, index) => (
          <tr key={step.name}>
            <th scope="row">
              <strong>{step.name}</strong> {step.from} to {index < steps.length - 1 && "below "}
              {step.to}
            </th>
            <td>{sharesInWords(step.inCity)}</td>
            <td>{sharesInWords(step.inEmpire)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

interface OfSomeFactions {
  factions: Named[];
  says: ReactNode;
}

/** Whoever has chosen a faction reads its own lines at once, and the others behind one more step. */
function ForSomeFactions({ lines, faction }: { lines: OfSomeFactions[]; faction?: Named }) {
  const isOwn = ({ factions }: OfSomeFactions) => !faction || factions.some(({ key }) => key === faction.key);
  const others = lines.filter((line) => !isOwn(line));
  const inWords = (some: OfSomeFactions[]) => some.map(({ says }, index) => <p key={index}>{says}</p>);
  return (
    <>
      {inWords(lines.filter(isOwn))}
      {others.length > 0 && (
        <details>
          <summary>Other factions</summary>
          {inWords(others)}
        </details>
      )}
    </>
  );
}

/** "−20% Food and Industry". */
function sharesInWords(shares: Share[]): string {
  const percents = [...new Set(shares.map(({ percent }) => percent))];
  if (percents.length === 0) return "no change";
  return percents
    .map((percent) => `${signed(percent)}% ${allOf(shares.filter((share) => share.percent === percent).map(({ of }) => nameOfYield(of)))}`)
    .join(", ");
}

const approvalOf = ({ each }: Vocation) => each.find(({ of }) => of === "approval")?.amount ?? 0;

/** "−3 for each of your Citizens and Artisans, −5 for each of your Destitute." */
function growthInWords(vocations: Vocation[]): string[] {
  const costs = [...new Set(vocations.map(approvalOf))].filter((amount) => amount < 0);
  const namesWith = (amount: number) => allOf(vocations.filter((one) => approvalOf(one) === amount).map(({ name }) => name));
  if (costs.length === 0) return [];
  const free = namesWith(0);
  return [
    `Growth: ${costs.map((amount) => `${signed(amount)} for each of your ${namesWith(amount)}`).join(", ")}.${free && ` ${free} cost nothing.`}`,
  ];
}

/** How few people without anything that raises Approval are enough for the lowest step. */
function Example({ approval: { start, steps, vocations } }: { approval: Approval }) {
  const cost = Math.min(...vocations.filter(({ whenFull }) => !whenFull).map(approvalOf));
  const [lowest, next] = steps;
  if (start === null || !next || start < next.from || !(cost < 0)) return null;
  const people = Math.floor((start - next.from) / -cost) + 1;
  const names = allOf(vocations.filter((one) => approvalOf(one) === cost).map(({ name }) => name));
  return (
    <p className="muted">
      {people} {names} and nothing that raises Approval: {start} − {people * -cost} = {start + people * cost}, {lowest.name}.
    </p>
  );
}

/** Whoever costs Approval can work where nobody does. */
function Moves({ vocations, faction }: { vocations: Vocation[]; faction?: Named }) {
  const open = vocations.filter(({ whenFull }) => !whenFull);
  const free = open.find((one) => approvalOf(one) === 0);
  if (!free) return null;
  const moves = open.filter((one) => approvalOf(one) < 0);
  const oneOf = ({ name }: Vocation) => `one of your ${name} to the ${free.name}`;
  const factions = new Map(moves.flatMap(({ exceptions }) => exceptions.map((one) => [one.faction.key, one.faction])));
  const others = [...factions.values()].map((other) => ({
    factions: [other],
    says: `For the ${other.name}: ${moves
      .filter(({ exceptions }) => exceptions.some((one) => one.faction.key === other.key))
      .map((one) => `${oneOf(one)} ${changeInWords(one, free, other)}`)
      .join(", ")}.`,
  }));
  return (
    <>
      {moves.map((one) => (
        <p key={one.name}>
          Move {oneOf(one)}: {changeInWords(one, free, faction)}.
        </p>
      ))}
      <p>
        Before other bonuses, and only while the {free.name} have a free slot.
      </p>
      {!faction && <ForSomeFactions lines={others} />}
    </>
  );
}

/** "+3 Approval and +2 Science, but −4 Food and −1 Dust". */
function changeInWords(from: Vocation, to: Vocation, faction?: Named): string {
  const exceptionIn = ({ exceptions }: Vocation) => exceptions.find((one) => one.faction.key === faction?.key);
  const givenIn = (vocation: Vocation) => exceptionIn(vocation)?.each ?? vocation.each;
  const own = exceptionIn(from)?.own;
  const amountIn = (vocation: Vocation, kind: string) => givenIn(vocation).find(({ of }) => of === kind)?.amount ?? 0;
  const kinds = [...new Set(["approval" as const, ...[...givenIn(to), ...givenIn(from)].map(({ of }) => of)])];
  const changes = kinds.map((kind) => ({ kind, amount: amountIn(to, kind) - amountIn(from, kind) }));
  const forOwn = (amount: number) => (own ? ` (${signed(amount - own.approval)} for each ${own.people.name})` : "");
  const inWords = (some: typeof changes) =>
    allOf(some.map(({ kind, amount }) => `${signed(amount)} ${nameOfYield(kind)}${kind === "approval" ? forOwn(amount) : ""}`));
  const losses = changes.filter(({ amount }) => amount < 0);
  return `${inWords(changes.filter(({ amount }) => amount > 0))}${losses.length > 0 ? `, but ${inWords(losses)}` : ""}`;
}

function CityCapInWords({ start, changes, faction }: Approval["cityCap"] & { faction?: Named }) {
  const adding = ({ adds }: CapChange) => (adds === undefined ? "ends the City Cap" : `adds ${adds}`);
  const withEra = changes.filter(({ era, adds }) => era && adds);
  const sameEach = withEra.every(({ adds }) => adds === withEra[0].adds);
  const limits = [...new Set(changes.flatMap(({ most }) => most ?? []))];
  const ofFactions: OfSomeFactions[] = [
    ...limits.map((limit) => {
      const factions = changes.filter(({ most }) => most === limit).flatMap((change) => change.factions);
      return { factions, says: `For ${theFactions(factions)} it stays at ${limit}.` };
    }),
    ...changes
      .filter(({ adds, factions }) => adds && adds < 0 && factions.length > 0)
      .map(({ adds = 0, territories, factions }) => {
        const more = territories ? `, and each City can attach ${territories} ${territories === 1 ? "Territory" : "Territories"} more` : "";
        const isNone = start !== null && start + adds < 1 && withEra.length > 0;
        const first = isNone ? ` Whether the Capital alone is one too many before Era ${withEra[0].era}: Not known.` : "";
        return { factions, says: `For ${theFactions(factions)} it is ${-adds} less${more}.${first}` };
      }),
    ...changes.flatMap((change) => {
      const { gauge, factions } = change;
      if (!gauge) return [];
      return { factions, says: `For ${theFactions(factions)} ${gauge.name} at ${gauge.at}${gauge.unit ? ` ${gauge.unit}` : ""} ${adding(change)}.` };
    }),
  ];
  return (
    <>
      {start !== null && (
        <p>
          The City Cap is {start}
          {withEra.length > 0 && sameEach && `, and ${withEra[0].adds} more with Era ${allOf(withEra.map(({ era }) => `${era}`))}`}.
        </p>
      )}
      {changes.map(
        (change) =>
          change.deed && (
            <p key={change.deed.ref.key}>
              The deed <ThingLink thing={change.deed.ref} /> of Tidefall {change.deed.tidefall} {adding(change)}
              {change.deed.text ? (
                <>
                  : <GameText text={change.deed.text} />
                </>
              ) : (
                "."
              )}
            </p>
          ),
      )}
      <ForSomeFactions lines={ofFactions} faction={faction} />
    </>
  );
}

interface ImprovementsProps {
  losses: ApprovalLoss[];
  improvements: Building[];
  faction?: Named;
}

/** What each of them takes, and beside it all that it gives. */
function Improvements({ losses, improvements, faction }: ImprovementsProps) {
  const { addressWith } = useAddress();
  const known = losses.flatMap(({ by }) => improvements.find(({ ref }) => ref.key === by.key) ?? []);
  if (known.length === 0) return null;
  return (
    <Fold title={`Improvements, and what they give (${known.length})`}>
      {known.map((building) => (
        <li key={building.ref.key}>
          <Link to={addressWith({ view: null, open: building.ref.key })}>{building.ref.name}</Link> ({eraInWords(eraOf({ building }, faction))}):{" "}
          <Lines lines={building.effects} />
        </li>
      ))}
    </Fold>
  );
}

/** Long lists that not every reader wants. */
const Fold = ({ title, children }: { title: string; children: ReactNode }) => (
  <details>
    <summary>{title}</summary>
    <ul>{children}</ul>
  </details>
);

/** In one sentence. */
const Lines = ({ lines }: { lines: EffectLine[] }) =>
  lines.map(({ text }, index) => (
    <Fragment key={index}>
      {index > 0 && ", "}
      <GameText text={text} />
    </Fragment>
  ));

/** What takes the same stands together: "−3 Approval on Citizens: Hydracorn, Last Lord". */
function Losses({ title, losses }: { title: string; losses: ApprovalLoss[] }) {
  const groups = Map.groupBy(losses, ({ lines }) => lines.map(({ text }) => textInWords(text)).join());
  if (groups.size === 0) return null;
  return (
    <Fold title={`${title} (${losses.length})`}>
      {[...groups].map(([words, same]) => (
        <li key={words}>
          {words ? <Lines lines={same[0].lines} /> : "Not one number"}:{" "}
          {same.map(({ by }, index) => (
            <Fragment key={by.key}>
              {index > 0 && ", "}
              <ThingLink thing={by} />
            </Fragment>
          ))}
        </li>
      ))}
    </Fold>
  );
}
