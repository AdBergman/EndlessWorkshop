import { useRef, useState, type CSSProperties, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { addressOf } from "@/app/addresses";
import { useAddress } from "@/app/useAddress";
import { AboutAmounts } from "@/game/AboutAmounts";
import { Emblem } from "@/game/Emblem";
import { emblemOf } from "@/game/emblems";
import type { FactionsAnswer, FormsAnswer, MajorFactionAnswer, MajorFactionLine, TreatiesAnswer } from "@/game/factionTypes";
import { GameText } from "@/game/GameText";
import { LinkOnThisPage } from "@/game/LinkOnThisPage";
import { useExtra, useExtraOrFailure } from "@/game/load";
import type { Ref } from "@/game/types";
import type { UnitsAnswer } from "@/game/unitTypes";
import { Waiting } from "@/game/Waiting";
import { Icon } from "@/parts/Icon";
import { Choice } from "@/parts/Toolbar";
import { phone, useMedia } from "@/parts/useMedia";
import { WholeWindow } from "@/parts/WholeWindow";
import { linksOf } from "../linksOf";
import { beginningOf } from "../words";
import { comparedIn, comparing, mostCompared, noComparison } from "./address";
import { groupsFor, knownRows, type ComparedGroup, type ComparedRow } from "./rows";
import styles from "./FactionComparison.module.css";

const pathOf = (faction: MajorFactionLine | undefined) => faction && `/factions/${encodeURIComponent(faction.ref.key)}`;

/** Factions beside each other, as large as the window. The address names them, so it can be shared and Back closes it. */
export function FactionComparison() {
  const { params, go, adjust } = useAddress();
  const { answer } = useExtraOrFailure<FactionsAnswer>("/factions");
  const all = answer?.major ?? [];
  const compared = comparedIn(params, all);
  const left = all.filter((one) => !compared.includes(one));
  const chosen = useRef<HTMLDivElement>(null);
  const isPhone = useMedia(phone);
  const areHeadings = isPhone && compared.length === 2;
  function change(some: MajorFactionLine[]) {
    adjust(comparing(some.map(({ ref }) => ref)));
    // The button that was pressed goes.
    chosen.current?.focus();
  }
  const add = (faction: MajorFactionLine) => change([...compared, faction]);
  const another = compared.length > 1 && compared.length < mostCompared && (
    <Choice
      label="Add to comparison"
      all="Add a faction"
      options={left.map(({ ref: { key, name } }) => ({ value: key, name }))}
      value=""
      onChange={(key) => left.filter(({ ref }) => ref.key === key).forEach(add)}
    />
  );
  return (
    <WholeWindow
      label="Compare factions"
      title="Compare"
      beside={isPhone && another && <div className={styles.another}>{another}</div>}
      head={
        <>
          <div ref={chosen} role="group" aria-label="Compared factions" tabIndex={-1} className={areHeadings ? styles.headings : styles.chosen}>
            {compared.map((faction) => (
              <div key={faction.ref.key}>
                {areHeadings && <Link to={addressOf(faction.ref) ?? ""}>{faction.ref.name}</Link>}
                <button
                  aria-label={`Remove ${faction.ref.name} from comparison`}
                  onClick={() => change(compared.filter((other) => other !== faction))}
                >
                  {!areHeadings && faction.ref.name} <span className="muted">×</span>
                </button>
              </div>
            ))}
          </div>
          {!isPhone && another}
        </>
      }
      onClose={() => go({ ...noComparison, explain: null })}
      className={styles.content}
      style={{ "--many": compared.length } as CSSProperties}
    >
      {!answer && <Waiting path="/factions" of="factions" />}
      {answer && compared.length < 2 && <Choosing first={compared.at(0)?.ref} left={left} onChoose={add} />}
      {compared.length > 1 && <SideBySide compared={compared} />}
    </WholeWindow>
  );
}

interface ChoosingProps {
  /** Who is compared already. */
  first?: Ref;
  left: MajorFactionLine[];
  onChoose: (faction: MajorFactionLine) => void;
}

/** While there is nobody to compare with. */
const Choosing = ({ first, left, onChoose }: ChoosingProps) => (
  <>
    <h3>{first ? `Compare the ${first.name} with` : "Choose the first faction"}</h3>
    <ul className={styles.choosing}>
      {left.map((faction) => (
        <li key={faction.ref.key}>
          <button onClick={() => onChoose(faction)}>
            <Emblem faction={faction.ref} />
            {faction.ref.name}
          </button>
          <span className="muted">{kindInWords(faction)}</span>
          <span>
            <GameText text={beginningOf(faction.summary)} />
          </span>
        </li>
      ))}
    </ul>
  </>
);

/** "Warmongers, difficulty Expert" */
const kindInWords = ({ archetype, difficulty }: MajorFactionLine) => `${archetype}, difficulty ${difficulty}`;

function SideBySide({ compared }: { compared: MajorFactionLine[] }) {
  const [one, two, three] = compared.map(pathOf);
  // Three questions at any time. That of a faction that is not there asks nothing.
  const answers = [
    useExtraOrFailure<MajorFactionAnswer>(one).answer,
    useExtraOrFailure<MajorFactionAnswer>(two).answer,
    useExtraOrFailure<MajorFactionAnswer>(three).answer,
  ];
  // Without it, much of what they share would stand there as unique.
  const forms = useExtraOrFailure<FormsAnswer>("/factions/forms").answer;
  const units = useExtraOrFailure<UnitsAnswer>("/units").answer;
  const treaties = useExtra<TreatiesAnswer>("/treaties");
  const factions = answers.filter((answer) => answer !== undefined);
  const areAllThere = factions.length === compared.length;
  // Two stand beside each other on a phone too. Their names are in the head of the window there, which stays in view.
  const areNamed = useMedia(phone) && compared.length === 2;
  return (
    <>
      <table aria-label="Factions side by side" className={compared.length === 2 ? `${styles.table} ${styles.two}` : styles.table}>
        <thead className={areNamed ? "heard" : undefined}>
          <tr>
            <td />
            {compared.map((faction) => (
              <th key={faction.ref.key} scope="col">
                {areNamed ? faction.ref.name : <WhoTheyAre faction={faction} />}
              </th>
            ))}
          </tr>
        </thead>
        {areNamed && (
          <tbody>
            <Row row={{ title: "Type", cells: compared.map((faction) => <KindInWords faction={faction} />) }} factions={compared} />
          </tbody>
        )}
        {areAllThere && forms ? (
          groupsFor(factions, { forms, units, treaties }).map((group) => <Group key={group.title ?? ""} group={group} factions={factions} />)
        ) : (
          <tbody>
            {knownRows(compared).map((row) => (
              <Row key={row.title} row={row} factions={compared} />
            ))}
            <tr>
              <td />
              {compared.map((faction, index) => (
                <td key={faction.ref.key}>{!answers[index] && <Waiting path={pathOf(faction)!} of={faction.ref.name} />}</td>
              ))}
            </tr>
            {areAllThere && (
              <tr>
                <td />
                <td colSpan={compared.length}>
                  <Waiting path="/factions/forms" of="comparison" />
                </td>
              </tr>
            )}
          </tbody>
        )}
      </table>
      <AboutAmounts things={factions.flatMap(({ traits }) => traits)} />
    </>
  );
}

function WhoTheyAre({ faction }: { faction: MajorFactionLine }) {
  const { ref } = faction;
  const emblem = emblemOf(ref);
  return (
    <div className={styles.who}>
      {emblem && <Icon {...emblem} />}
      <div>
        <h3>
          <Link to={addressOf(ref) ?? ""}>{ref.name}</Link>
        </h3>
        <p>
          <KindInWords faction={faction} />
        </p>
      </div>
    </div>
  );
}

const KindInWords = ({ faction }: { faction: MajorFactionLine }) =>
  `${kindInWords(faction)}${faction.variantOf ? `, a version of the ${faction.variantOf.name}` : ""}`;

/** For a phone, where cells stand one below the other. The head of the table has told a screen reader. */
const NameOnPhone = ({ faction }: { faction: Ref }) => (
  <div aria-hidden="true" className={styles.whose}>
    <Emblem faction={faction} />
    {faction.name}
  </div>
);

interface GroupProps {
  group: ComparedGroup;
  factions: MajorFactionAnswer[];
}

/** Those with a title are long lists. A phone has them folded. */
function Group({ group: { title, rows }, factions }: GroupProps) {
  const isFolding = useMedia(phone) && !!title;
  const [isOpen, setOpen] = useState(false);
  return (
    <tbody>
      {title && (
        <tr className={styles.group}>
          <th scope="rowgroup" colSpan={factions.length + 1}>
            {isFolding ? (
              <button className="link" aria-expanded={isOpen} onClick={() => setOpen(!isOpen)}>
                {title}
              </button>
            ) : (
              title
            )}
          </th>
        </tr>
      )}
      {(!isFolding || isOpen) && rows.map((row) => <Row key={row.title} row={row} factions={factions} />)}
    </tbody>
  );
}

interface RowProps {
  row: ComparedRow;
  factions: (MajorFactionLine | MajorFactionAnswer)[];
}

/** What all of them have alike stands once and muted, like a number on Units that has not changed. */
function Row({ row: { title, note, cells, shared, isWide }, factions }: RowProps) {
  const isDifferent = cells.some(Boolean);
  const head = (
    <th scope="row" rowSpan={shared && isDifferent ? 2 : undefined}>
      {title}
      {note && <small>{note}</small>}
    </th>
  );
  // Its actions stand on the page of a faction.
  const of = (faction: MajorFactionLine | MajorFactionAnswer, content: ReactNode) =>
    "gauges" in faction ? <LinkOnThisPage value={linksOf(faction, addressOf(faction.ref))}>{content}</LinkOnThisPage> : content;
  return (
    <>
      {isDifferent && (
        <tr className={isWide ? styles.wide : undefined}>
          {head}
          {cells.map((cell, index) => (
            <td key={factions[index].ref.key}>
              <NameOnPhone faction={factions[index].ref} />
              {cell ? of(factions[index], cell) : <span className="muted">–</span>}
            </td>
          ))}
        </tr>
      )}
      {shared && (
        <tr className={styles.shared}>
          {!isDifferent && head}
          <td colSpan={factions.length}>
            {factions.length === 2 ? "Both" : "All"}: {of(factions[0], shared)}
          </td>
        </tr>
      )}
    </>
  );
}
