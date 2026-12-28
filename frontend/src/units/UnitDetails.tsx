import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { useAddress } from "@/app/useAddress";
import { abilityIcon } from "@/game/abilityIcons";
import { Costs } from "@/game/Costs";
import { EffectLines, GameText } from "@/game/GameText";
import { FirstWays } from "@/game/HowToGetIt";
import { heroIcon, textIcon, unitClassIcon } from "@/game/icons";
import { listed } from "@/game/listed";
import { useMyGame } from "@/game/myGame";
import { NotKnown } from "@/game/NotKnown";
import { ThingLink } from "@/game/ThingLink";
import type { Ability, Active, Ref } from "@/game/types";
import type { ClassBonus, Unit, UnitClass } from "@/game/unitTypes";
import { damage } from "@/game/unitWords";
import { WithStatusWords } from "@/game/WithStatusWords";
import { Icon } from "@/parts/Icon";
import { Facts, ForModders } from "@/parts/Opened";
import { goodAgainst, weakAgainst, withoutBonuses, type Against } from "./against";
import { critical } from "./columns";
import { eraOf, isRecruited, priceAt, priceEra, recruitingByEra, wholePrice, type PathUnit } from "./paths";
import { pictureOf } from "./pictures";
import { abilitiesOf, relatedTo } from "./unitList";
import { withGained, type Gained } from "./veterancy";
import styles from "./UnitDetails.module.css";

interface UnitDetailsProps {
  unit: PathUnit;
  units: PathUnit[];
  /** As the answer has it. */
  raw: Unit;
  classes: UnitClass[];
  abilities: Map<string, Ability>;
  classBonuses: ClassBonus[];
  gained: Gained;
  /** The Era of the filters. */
  era?: number;
  /** Said when the unit is not in the table. */
  outsideFilters: boolean;
  /** The button for the comparison. */
  comparing: ReactNode;
  onOpen: (unit: Ref) => void;
  /** Shows every unit that shares an ability or a way to get it. */
  onShowSharing: (ref: Ref) => void;
}

/** What a unit is, under its row: how it looks, what it does, and the facts. */
export function UnitDetails(props: UnitDetailsProps) {
  const { unit, units, classes, gained, outsideFilters, comparing, onShowSharing } = props;
  const sharing = (thing: Ref) => (
    <Sharing
      count={units.filter((other) => relatedTo(other).some((own) => own.key === thing.key)).length}
      thing={thing}
      onShow={() => onShowSharing(thing)}
    />
  );
  const own = abilitiesOf(unit, props.abilities).filter((ability) => !ability.ofClass);
  const unitClass = classes.find((one) => one.ref.key === unit.unitClass.key);
  const ofClass = withoutBonuses(unitClass?.effects ?? []);
  const picture = pictureOf(unit);
  return (
    <WithStatusWords lines={[...own.flatMap(({ effects }) => effects), ...ofClass]}>
      <div>
        {/* Else its name stands in the row above. */}
        {outsideFilters && (
          <div className={styles.outside}>
            <h2>{unit.ref.name}</h2>
            <small>Outside the current filters</small>
          </div>
        )}
        {picture ? (
          // With its key, or the picture of the unit before would stay until this one has come.
          <img key={picture} src={picture} alt="" width={300} height={250} className={styles.picture} />
        ) : (
          <div className={`${styles.picture} ${styles.noPicture}`}>
            <Icon src={unitClassIcon(unit.unitClass.key) ?? ""} />
          </div>
        )}
        {unit.lore && (
          <p className={styles.lore}>
            <GameText text={unit.lore} />
          </p>
        )}
        {comparing}
      </div>
      <div>
        <Figures unit={unit} gained={gained} />
        <ul className={styles.abilities}>
          {own.map(({ ref, effects, never, active }) => {
            const icon = abilityIcon(ref.key);
            return (
              <li key={ref.key}>
                {icon && <Icon src={icon} className={styles.sign} />}
                <div>
                  <h3>{ref.name}</h3> {sharing(ref)}
                  {active && <small className={styles.use}>{howToUse(active)}</small>}
                  <EffectLines effects={effects} never={never} />
                </div>
              </li>
            );
          })}
          {ofClass.length > 0 && (
            <li>
              <Icon src={unitClassIcon(unit.unitClass.key) ?? ""} className={styles.sign} />
              <div>
                <h3>Every {unit.unitClass.name} Unit</h3>
                <EffectLines effects={ofClass} />
              </div>
            </li>
          )}
        </ul>
      </div>
      <div>
        <UnitFacts {...props} sharing={sharing} saysClass={ofClass.length === 0} />
        <ForModders thing={props.raw} />
      </div>
    </WithStatusWords>
  );
}

/** "You use it yourself. Once in a battle, up to 5 tiles away." */
function howToUse({ use, range, tiles }: Active): string {
  const more = [range && `up to ${range} tile${range > 1 ? "s" : ""} away`, tiles && tiles > 1 && `on ${tiles} tiles at once`];
  return `You use it yourself. ${[use, ...more].filter(Boolean).join(", ")}.`;
}

/** In a small window the table has room for a few numbers only. Then all of them stand here. */
function Figures({ unit, gained }: { unit: Unit; gained: Gained }) {
  const combat = unit.combat && withGained(unit.combat, gained);
  const figures: [title: string, icon: string, value: ReactNode][] = [
    ["Health", "Health", combat?.health],
    ["Damage", "Damage", combat && damage(combat)],
    ["Defense", "Defense", combat?.defense],
    ["Critical", "Focus", combat && critical(combat)],
    ["Range", "AttackRange", unit.range],
    ["Move", "MovementPoints", combat?.movement],
    ["Upkeep", "DustColored", unit.upkeep],
  ];
  return (
    <dl className={styles.figures}>
      {figures.map(([title, icon, value]) => (
        <div key={title}>
          <dt>{title}</dt>
          <dd>
            {textIcon(icon) && <Icon {...textIcon(icon)} />}
            {value ?? <NotKnown />}
          </dd>
        </div>
      ))}
    </dl>
  );
}

interface UnitFactsProps extends UnitDetailsProps {
  sharing: (thing: Ref) => ReactNode;
  /** Its class has not been named yet. */
  saysClass: boolean;
}

function UnitFacts({ unit, units, classBonuses, era: wantedEra, onOpen, sharing, saysClass }: UnitFactsProps) {
  const { addressWith } = useAddress();
  const era = priceEra(unit, wantedEra);
  const before = unit.path.at(-2);
  const after = units.filter((other) => other.path.at(-2) === unit);
  const name = (form: PathUnit) => (
    <button className="link" onClick={() => onOpen(form.ref)}>
      {form.ref.name}
    </button>
  );
  return (
    <Facts
      facts={[
        [
          "Price",
          <>
            <Price unit={unit} />
            {before && !isRecruited(unit) && <div>as an upgrade of the {name(before)}</div>}
          </>,
        ],
        [
          "All steps",
          before && (
            <>
              <Costs costs={wholePrice(unit.path, era)} />
              <div>
                from the {name(unit.path[0])} on{recruitingByEra(unit.path[0]).length > 1 && <>, recruited in Era&nbsp;{era}</>}
              </div>
            </>
          ),
        ],
        ["Needs", unit.sources.some(({ way }) => way !== "evolution") && <FirstWays thing={unit} sharing={sharing} />],
        [
          "Becomes",
          after.length > 0 && (
            <ul>
              {after.map((form) => (
                <li key={form.ref.key}>
                  {name(form)} for <Costs costs={priceAt(form, priceEra(form, wantedEra))} />
                  {(eraOf(form) ?? 0) > 0 && <>, from Era&nbsp;{form.era}</>}
                </li>
              ))}
            </ul>
          ),
        ],
        ["Class", saysClass && <OneClass of={unit.unitClass} />],
        ["Good against", <Classes of={goodAgainst(unit.unitClass, classBonuses)} says="more Damage to them" />],
        ["Weak against", <Classes of={weakAgainst(unit.unitClass, classBonuses)} says="more Damage from them" />],
        ["Faction", unit.faction && <ThingLink thing={unit.faction} />],
        ["In a fight", <Link to={addressWith({ explain: "fight" })}>How a fight works</Link>],
      ]}
    />
  );
}

/** What the last step costs. Recruiting gets dearer with the Eras; specializing does not. */
function Price({ unit }: { unit: PathUnit }) {
  const [{ era: myEra = 0 }] = useMyGame();
  const prices = isRecruited(unit) ? recruitingByEra(unit) : [];
  if (prices.length < 2) return unit.costs.length > 0 ? <Costs costs={priceAt(unit, priceEra(unit))} /> : <NotKnown />;
  return (
    <table aria-label="Price by Era" className={styles.eras}>
      <tbody>
        {prices.map(({ from, to = Infinity, costs }) => (
          <tr key={from}>
            <th scope="row">{to === Infinity ? `From Era ${from}` : to > from ? `Era ${from} to ${to}` : `Era ${from}`}</th>
            <td>
              <Costs costs={costs} />
              {from <= myEra && myEra <= to && <small> your Era</small>}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function Classes({ of, says }: { of: Against[]; says: string }) {
  if (of.length === 0) return "No class in particular";
  return [...new Set(of.map(({ percent }) => percent))].map((percent) => {
    const classes = of.filter((one) => one.percent === percent).flatMap((one) => (one.classes.length > 0 ? one.classes : undefined));
    return (
      <div key={percent}>
        {listed(classes.map((one) => <OneClass of={one} />))}
        <div className="muted">
          {percent}% {says}
        </div>
      </div>
    );
  });
}

/** Without a class it is about Heroes. */
const OneClass = ({ of }: { of?: Ref }) => (
  <span className={styles.oneClass}>
    <Icon src={(of ? unitClassIcon(of.key) : heroIcon) ?? ""} /> {of?.name ?? "Heroes"}
  </span>
);

function Sharing({ count, thing, onShow }: { count: number; thing: Ref; onShow: () => void }) {
  if (count < 2) return null;
  return (
    <button className={`link ${styles.sharing}`} onClick={onShow} aria-label={`Show the ${count} units with ${thing.name}`}>
      {count} units
    </button>
  );
}
