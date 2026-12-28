import { Fragment, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { useAddress } from "@/app/useAddress";
import type { Building, District } from "@/game/cityTypes";
import { theFactions } from "@/game/forWhom";
import { GameText } from "@/game/GameText";
import { nameOfYield } from "@/game/helpsWith";
import type { Named } from "@/game/named";
import { ThingLink } from "@/game/ThingLink";
import type { Approval, ApprovalStep, CapChange, Kind, Share, Vocation } from "@/game/types";
import { allOf, anyOf, signed, textInWords, turns } from "@/game/words";
import { HowItWorks, Part } from "@/parts/HowItWorks";
import { countPlace } from "@/parts/thenToCount";
import { eraOf } from "./cityList";
import { eraInWords } from "./words";
import styles from "./HowApprovalWorks.module.css";

interface HowApprovalWorksProps {
  /** Undefined while it is on the way. */
  approval?: Approval;
  improvements: Building[];
  districts: District[];
  faction?: Named;
  /** The list below has what raises it. */
  isAskedFor: boolean;
  onOpen: (improvement: Named) => void;
}

/** What go() leaves for the list: then it stands right under the filters. */
const toTheList = "list";

/** "Why is my Approval falling?" Whoever asks what helps with it reads this first. */
export function HowApprovalWorks({ approval, isAskedFor, ...cities }: HowApprovalWorksProps) {
  const { stepState } = useAddress();
  const startsOpen = isAskedFor && stepState !== toTheList;
  return (
    <HowItWorks
      key={`${startsOpen}`}
      sentence={approval && approval.start !== null && `Every City starts with ${approval.start} Approval`}
      title="How Approval works"
      startsOpen={startsOpen}
    >
      {approval && <Parts approval={approval} {...cities} />}
    </HowItWorks>
  );
}

type PartsProps = Omit<HowApprovalWorksProps, "approval" | "isAskedFor"> & { approval: Approval };

function Parts({ approval, improvements, districts, faction, onOpen }: PartsProps) {
  const { steps, vocations, cityCap, fromEvents } = approval;
  const { go } = useAddress();
  const beside = districts.flatMap(({ building, adjacency }) =>
    adjacency.flatMap((one) => (one.of === "approval" && one.amount && one.amount < 0 ? [{ ...one, name: building.ref.name, amount: one.amount }] : [])),
  );
  const eraOfImprovement = (key: string) => {
    const building = improvements.find(({ ref }) => ref.key === key);
    return building && eraInWords(eraOf({ building }, faction));
  };
  const showWhatRaisesIt = () => {
    flushSync(() => go({ view: null, open: null, helps: "approval" }, toTheList));
    // The fold is closed now, so the list stands under this.
    document.getElementById(countPlace.id)?.focus();
  };
  return (
    <>
      {steps.length > 0 && <Steps steps={steps} />}
      <Part title="What lowers it">
        {growthInWords(vocations).map((words) => (
          <p key={words}>{words}</p>
        ))}
        {beside.map(({ name, beside: neighbours, amount }) => (
          <p key={name}>
            {name} beside {anyOf(neighbours.map((one) => one.name))}: {signed(amount)}.
          </p>
        ))}
        {fromEvents.map((some) => (
          <p key={some.turns}>
            Some events: {anyOf(some.amounts.map(signed))} for {turns(some.turns)}.
          </p>
        ))}
        <p>There may be other causes.</p>
        <Example approval={approval} />
      </Part>
      <Part title="Too many Cities">
        <p>
          {cityCap.first !== null && cityCap.further !== null
            ? `The first above your City Cap costs ${cityCap.first} in every City and Camp, each further one ${cityCap.further} more.`
            : "What they cost: Not known."}
        </p>
        <CityCapInWords {...cityCap} />
      </Part>
      <Losses title="Improvements that pay with Approval" kind="improvement" losses={approval.losses}>
        {({ key, name }) => (
          <>
            <button className={styles.link} onClick={() => onOpen({ key, name })}>
              {name}
            </button>{" "}
            ({eraOfImprovement(key)})
          </>
        )}
      </Losses>
      <Losses title="Some peoples" kind="population" losses={approval.losses} />
      <Losses title="Some Councilors" kind="councilorEffect" losses={approval.losses} />
      <Part title="What to do, and what it costs">
        {movesInWords(vocations).map((words) => (
          <p key={words}>{words}</p>
        ))}
        <p>Attach a Territory instead of founding a City above the cap.</p>
        <p>
          <button className={styles.link} onClick={showWhatRaisesIt}>
            What raises Approval ›
          </button>
        </p>
      </Part>
      <Part title="If it stays low">
        <p>At some point a Rebel Army appears. From when, how often, and at which speed: Not known.</p>
        <p>
          If the whole empire stays {steps[0]?.name ?? "at the lowest step"} for several turns, Councilors are thrown out and their seats locked. After
          how many turns: Not known.
        </p>
      </Part>
    </>
  );
}

function Steps({ steps }: { steps: ApprovalStep[] }) {
  const gain = steps.find(({ inCity }) => inCity.some(({ percent }) => percent > 0));
  return (
    <Part title="What it gives">
      <table className={styles.steps}>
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
      {gain && (
        <p>
          Only the steps count: {gain.from} and {gain.to - 1} give the same.
        </p>
      )}
    </Part>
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
function movesInWords(vocations: Vocation[]): string[] {
  const open = vocations.filter(({ whenFull }) => !whenFull);
  const free = open.find((one) => approvalOf(one) === 0);
  if (!free) return [];
  return open
    .filter((one) => approvalOf(one) < 0)
    .map((one) => {
      const kinds = [...new Set(["approval" as const, ...free.each.map(({ of }) => of), ...one.each.map(({ of }) => of)])];
      const amountIn = ({ each }: Vocation, kind: string) => each.find(({ of }) => of === kind)?.amount ?? 0;
      const changes = kinds.map((kind) => ({ kind, amount: amountIn(free, kind) - amountIn(one, kind) }));
      const inWords = (some: typeof changes) => allOf(some.map(({ kind, amount }) => `${signed(amount)} ${nameOfYield(kind)}`));
      const losses = changes.filter(({ amount }) => amount < 0);
      return (
        `Move one of your ${one.name} to the ${free.name}: ${inWords(changes.filter(({ amount }) => amount > 0))}` +
        `${losses.length > 0 ? `, but ${inWords(losses)}` : ""}, before other bonuses.`
      );
    });
}

function CityCapInWords({ start, changes }: Approval["cityCap"]) {
  const adding = (change: CapChange) => (change.adds === undefined ? "ends the City Cap" : `adds ${change.adds}`);
  const withEra = changes.filter(({ era, adds }) => era && adds);
  const sameEach = withEra.every(({ adds }) => adds === withEra[0].adds);
  const cap = (limit: number) => changes.filter(({ most }) => most === limit).flatMap(({ factions }) => factions);
  const limits = [...new Set(changes.flatMap(({ most }) => most ?? []))];
  const less = changes.filter(({ adds, factions }) => adds && adds < 0 && factions.length > 0);
  return (
    <>
      {start !== null && (
        <p>
          The City Cap is {start}
          {withEra.length > 0 && sameEach && `, and ${withEra[0].adds} more with Era ${allOf(withEra.map(({ era }) => `${era}`))}`}.
        </p>
      )}
      {limits.map((limit) => (
        <p key={limit}>
          For {theFactions(cap(limit))} it stays at {limit}.
        </p>
      ))}
      {less.map(({ adds, factions }) => (
        <p key={factions[0].key}>
          For {theFactions(factions)} it is {-adds!} less.
        </p>
      ))}
      {changes.map(
        (change) =>
          change.deed && (
            <p key={change.deed.key}>
              The deed <ThingLink thing={change.deed} /> {adding(change)}.
            </p>
          ),
      )}
      {changes.map(
        (change) =>
          change.gauge && (
            <p key={change.gauge}>
              For {theFactions(change.factions)} a step of {change.gauge} {adding(change)}.
            </p>
          ),
      )}
    </>
  );
}

interface LossesProps {
  title: string;
  kind: Kind;
  losses: Approval["losses"];
  /** How a name is printed; without it as a link. */
  children?: (by: Named) => ReactNode;
}

/** What takes the same stands together: "−3 Approval on Citizens: Hydracorn, Last Lord". */
function Losses({ title, kind, losses, children }: LossesProps) {
  const groups = Map.groupBy(
    losses.filter(({ by }) => by.kind === kind),
    ({ lines }) => lines.map(({ text }) => textInWords(text)).join(),
  );
  if (groups.size === 0) return null;
  return (
    <Part title={title}>
      <ul className={styles.losses}>
        {[...groups].map(([words, same]) => (
          <li key={words}>
            {same[0].lines.map(({ text }, index) => (
              <Fragment key={index}>
                {index > 0 && ", "}
                <GameText text={text} />
              </Fragment>
            ))}
            :{" "}
            {same.map(({ by }, index) => (
              <Fragment key={by.key}>
                {index > 0 && ", "}
                {children ? children(by) : <ThingLink thing={by} />}
              </Fragment>
            ))}
          </li>
        ))}
      </ul>
    </Part>
  );
}
