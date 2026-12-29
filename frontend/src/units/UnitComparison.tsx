import type { CSSProperties, ReactNode } from "react";
import { useAddress } from "@/app/useAddress";
import { abilityIcon } from "@/game/abilityIcons";
import { Emblem } from "@/game/Emblem";
import { erasToChoose, readEra } from "@/game/eras";
import { EffectLines } from "@/game/GameText";
import { textIcon, unitClassIcon } from "@/game/icons";
import { NotKnown } from "@/game/NotKnown";
import type { Ability } from "@/game/types";
import { figures, isBetter, type Figure } from "@/game/units/figures";
import { firstEraOf, type PathUnit } from "@/game/units/paths";
import type { Fight, UnitClass, VeterancyLevel } from "@/game/unitTypes";
import { WithStatusWords } from "@/game/WithStatusWords";
import { signed } from "@/game/words";
import { Fold } from "@/parts/HowItWorks";
import { Icon } from "@/parts/Icon";
import { NumberChoice } from "@/parts/NumberChoice";
import { useMedia } from "@/parts/useMedia";
import { WholeWindow } from "@/parts/WholeWindow";
import { AbilitySigns } from "./AbilitySigns";
import { HowAFightWorks } from "./HowAFightWorks";
import { LevelChoice } from "./LevelChoice";
import { priceFigures } from "./priceFigures";
import { abilitiesOf, noComparison } from "./unitList";
import { UnitPicture } from "./UnitPicture";
import { gainedAt, gainedInWords, withGained } from "./veterancy";
import { stepAndEra } from "./words";
import styles from "./UnitComparison.module.css";
import details from "./UnitDetails.module.css";

interface UnitComparisonProps {
  units: PathUnit[];
  classes: UnitClass[];
  abilities: Map<string, Ability>;
  /** See UnitsAnswer. */
  criticalDamagePercent: number | null;
  veterancy: VeterancyLevel[];
  /** That of the table. A unit without a level of its own has it. */
  level: number;
  fight: Fight;
  /** Leaves the comparison for the list of who is good against a class. */
  onAgainst: (foe: string) => void;
}

/** A unit with the values of its level. The enemy's veterancy is not mine. */
interface AtLevel extends PathUnit {
  level: number;
}

/** The comparison is open when the address names the units, so it can be shared and Back closes it. */
export function UnitComparison(props: UnitComparisonProps) {
  const { params } = useAddress();
  const { units, veterancy } = props;
  const levels = params.get("levels")?.split(",") ?? [];
  const compared = (params.get("compare")?.split(",") ?? []).flatMap((key, place): AtLevel[] => {
    const unit = units.find(({ ref }) => ref.key === key);
    if (!unit) return [];
    const level = [0, ...veterancy.map((one) => one.level)].find((one) => `${one}` === levels[place]) ?? props.level;
    return [{ ...unit, level, combat: unit.combat && withGained(unit.combat, gainedAt(level, veterancy)) }];
  });
  return compared.length > 1 && <Compared {...props} compared={compared} />;
}

/** As the address has them. */
const inAddress = (some: AtLevel[]) => ({ compare: some.map(({ ref }) => ref.key).join(","), levels: some.map(({ level }) => level).join(",") });

/** Units beside each other, as large as the window. */
function Compared({ compared, units, veterancy, ...known }: UnitComparisonProps & { compared: AtLevel[] }) {
  const { params, go, adjust } = useAddress();
  // Never the Era of the reader's own game: a link shows the same to everyone.
  const era = readEra(params.get("at")) ?? firstEraOf(...compared);
  const isPair = compared.length === 2;
  // There the numbers come first, and under them what changes them.
  const isSmall = useMedia("(max-width: 850px)");
  const Numbers = isPair ? Pair : Several;
  const levels = [...new Set(compared.map(({ level }) => level))].filter((level) => level > 0).sort();
  const change = (unit: AtLevel, changes: Partial<AtLevel>) =>
    adjust(inAddress(compared.map((one) => (one === unit ? { ...one, ...changes } : one))));
  const choicesOf = (unit: AtLevel) => (
    <Choices
      unit={unit}
      forms={units.filter((form) => form.line === unit.line && (form.ref.key === unit.ref.key || !compared.some((one) => one.ref.key === form.ref.key)))}
      onForm={({ ref }) => change(unit, { ref })}
    >
      <LevelChoice levels={veterancy.map(({ level }) => level)} chosen={unit.level} onChoose={(level) => change(unit, { level })} />
    </Choices>
  );
  const sideOf = (unit: AtLevel) => (
    <div role="group" aria-label={unit.ref.name} className={styles.side}>
      <Who unit={unit} onFirst={isPair ? undefined : () => adjust(inAddress([unit, ...compared.filter((other) => other !== unit)]))} />
      {!isSmall && choicesOf(unit)}
    </div>
  );
  const under = (unit: AtLevel) => (
    <div role="group" aria-label={`${unit.ref.name}: veterancy and forms`} className={styles.side}>
      <strong>{unit.ref.name}</strong>
      {choicesOf(unit)}
    </div>
  );
  return (
    <WholeWindow
      label="Compare units"
      title="Compare"
      onClose={() => go(noComparison)}
      className={`${styles.content} ${isPair ? styles.pair : ""}`}
      style={{ "--many": compared.length } as CSSProperties}
    >
      <Numbers
        compared={compared}
        shown={[...figures, ...priceFigures(compared, era)]}
        sideOf={sideOf}
        under={isSmall ? under : undefined}
        percent={known.criticalDamagePercent}
      >
        <NumberChoice
          label="Prices in Era"
          numbers={Array.from({ length: erasToChoose }, (_, index) => index + 1)}
          chosen={era}
          onChoose={(one) => adjust({ at: `${one}` })}
        />
        {!isPair && <p>Differences from the {compared[0].ref.name}. Press another name to compare with that one.</p>}
        {levels.map((level) => (
          <p key={level}>{gainedInWords(level, gainedAt(level, veterancy))}</p>
        ))}
        {compared.some(({ path }) => path.length > 1) && <p>All steps: recruiting it and each upgrade up to this one.</p>}
        <p>Class, terrain and retaliation are not included.</p>
      </Numbers>
      <Fold title="How a fight works">
        <HowAFightWorks {...known} units={units} />
      </Fold>
      <WhatTheyDo compared={compared} {...known} />
    </WholeWindow>
  );
}

interface WhoProps {
  unit: PathUnit;
  /** Makes it the one that the others are measured from. */
  onFirst?: () => void;
}

/** How a unit looks, and who it is. */
function Who({ unit, onFirst }: WhoProps) {
  const { ref, unitClass, faction } = unit;
  return (
    <>
      <UnitPicture unit={unit} />
      <h3>{onFirst ? <button onClick={onFirst}>{ref.name}</button> : ref.name}</h3>
      <p>
        <Icon src={unitClassIcon(unitClass.key) ?? ""} /> {unitClass.name}
      </p>
      {faction && (
        <p>
          <Emblem faction={faction} />
          {faction.name}
        </p>
      )}
      <p>{stepAndEra(unit)}</p>
      {/* The form before the first of its line is another kind of unit. */}
      {ref.key === unit.line.ref.key && unit.evolvesFrom && <p>Evolves from the {unit.evolvesFrom.name}</p>}
    </>
  );
}

interface ChoicesProps {
  unit: PathUnit;
  /** Those of its upgrade line that can stand here, with itself. */
  forms: PathUnit[];
  onForm: (form: PathUnit) => void;
  /** Its level of veterancy. */
  children: ReactNode;
}

/** What can be changed about a unit, and changes its numbers. */
function Choices({ unit: { ref, line }, forms, onForm, children }: ChoicesProps) {
  return (
    <>
      <div className={styles.level}>{children}</div>
      {forms.length > 1 && (
        <ul aria-label={`Forms of the ${line.ref.name}`} className={styles.forms}>
          {forms.map((form) => (
            <li key={form.ref.key}>
              <button aria-pressed={form.ref.key === ref.key} onClick={() => onForm(form)}>
                {form.ref.name}
              </button>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

interface NumbersProps {
  compared: AtLevel[];
  /** The numbers, a line each. */
  shown: Figure<PathUnit>[];
  sideOf: (unit: AtLevel) => ReactNode;
  /** In a small window: what stands under the numbers of a unit. */
  under?: (unit: AtLevel) => ReactNode;
  /** Of a critical hit, in percent of the highest Damage. */
  percent: number | null;
  /** What to know about the numbers, a paragraph each. */
  children: ReactNode;
}

/** Two units, and between them their numbers. */
function Pair({ compared: [one, other], shown, sideOf, under, percent, children }: NumbersProps) {
  return (
    <div className={styles.duel}>
      {sideOf(one)}
      <div className={styles.middle}>
        <table aria-label="Numbers">
          <thead className="heard">
            <tr>
              <th scope="col">{one.ref.name}</th>
              <td />
              <th scope="col">{other.ref.name}</th>
            </tr>
          </thead>
          <tbody>
            {shown.map((figure) => (
              <tr key={figure.title}>
                <Value figure={figure} unit={one} others={[other]} from={isBetter(figure, one, other) ? other : undefined} percent={percent} />
                <Title {...figure} />
                <Value figure={figure} unit={other} others={[one]} from={isBetter(figure, other, one) ? one : undefined} percent={percent} />
              </tr>
            ))}
          </tbody>
        </table>
        {!under && <div className={styles.notes}>{children}</div>}
      </div>
      {sideOf(other)}
      {under && (
        <>
          {under(one)}
          {under(other)}
          <div className={styles.notes}>{children}</div>
        </>
      )}
    </div>
  );
}

/** Three or four, measured from the first. */
function Several({ compared, shown, sideOf, under, percent, children }: NumbersProps) {
  return (
    <>
      <div className={styles.several}>
        <table aria-label="Numbers">
          <thead>
            <tr>
              <td />
              {/* By its place: whoever changes the form of one goes on from the same button. */}
              {compared.map((unit, place) => (
                <th key={place} scope="col">
                  {sideOf(unit)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {shown.map((figure) => (
              <tr key={figure.title}>
                <Title {...figure} />
                {compared.map((unit) => (
                  <Value
                    key={unit.ref.key}
                    figure={figure}
                    unit={unit}
                    others={compared.filter((one) => one !== unit)}
                    from={compared[0]}
                    percent={percent}
                  />
                ))}
              </tr>
            ))}
          </tbody>
          {under && (
            <tfoot>
              <tr>
                <td />
                {compared.map((unit, place) => (
                  <td key={place}>{under(unit)}</td>
                ))}
              </tr>
            </tfoot>
          )}
        </table>
      </div>
      <div className={styles.notes}>{children}</div>
    </>
  );
}

const Title = ({ title, icon }: Figure<PathUnit>) => (
  <th scope="row">
    {textIcon(icon) && <Icon {...textIcon(icon)} />} {title}
  </th>
);

interface ValueProps {
  figure: Figure<PathUnit>;
  unit: PathUnit;
  others: PathUnit[];
  /** The one that the difference is from. */
  from?: PathUnit;
  percent: number | null;
}

/** A number, in orange where nobody has a better one and somebody a worse. */
function Value({ figure, unit, others, from, percent }: ValueProps) {
  const words = figure.words(unit);
  const isBest = others.some((other) => isBetter(figure, unit, other)) && !others.some((other) => isBetter(figure, other, unit));
  const Words = isBest ? "strong" : "span";
  const [mine, theirs] = [figure.amounts(unit), from && figure.amounts(from)];
  // A range has no one difference.
  const difference = mine?.length === 1 && theirs ? Number((mine[0] - theirs[0]).toFixed(2)) : 0;
  const note = figure.note ? figure.note(unit, percent) : difference !== 0 && signed(difference);
  return (
    <td>
      <div className={styles.value}>
        {words === undefined ? <NotKnown /> : <Words className={styles.words}>{words}</Words>}
        {isBest && <span className="heard"> better </span>}
        {note && <small>{note}</small>}
      </div>
    </td>
  );
}

/** What all of them do, and what the others do not. The class stands for the abilities that only repeat it. */
function WhatTheyDo({ compared, classes, abilities }: Pick<UnitComparisonProps, "classes" | "abilities"> & { compared: PathUnit[] }) {
  const doneBy = (unit: PathUnit): Ability[] => [
    ...abilitiesOf(unit, abilities).filter((ability) => !ability.ofClass),
    ...classes.filter((one) => one.ref.key === unit.unitClass.key),
  ];
  const isShared = ({ ref }: Ability) => compared.every((unit) => doneBy(unit).some((other) => other.ref.key === ref.key));
  const shared = doneBy(compared[0]).filter(isShared);
  return (
    <section>
      <div className={styles.title}>
        <h3>Abilities</h3>
        {shared.length > 0 && (
          <div className={styles.shared}>
            {compared.length === 2 ? "Both" : "All"}: <AbilitySigns abilities={shared} />
          </div>
        )}
      </div>
      <div className={styles.columns}>
        {compared.map((unit) => {
          const own = doneBy(unit).filter((ability) => !isShared(ability));
          return (
            <section key={unit.ref.key}>
              {/* Of three units, two can have the same. */}
              <h4>{compared.length === 2 ? `Only the ${unit.ref.name}` : unit.ref.name}</h4>
              {own.length === 0 && <p className="muted">None</p>}
              <WithStatusWords lines={own.flatMap(({ effects }) => effects)}>
                <ul className={details.abilities}>
                  {own.map(({ ref, effects, never }) => {
                    const icon = abilityIcon(ref.key) ?? (ref.key === unit.unitClass.key ? unitClassIcon(ref.key) : undefined);
                    return (
                      <li key={ref.key}>
                        {icon && <Icon src={icon} className={details.sign} />}
                        <div>
                          <h5>{ref.name}</h5>
                          <EffectLines effects={effects} never={never} />
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </WithStatusWords>
            </section>
          );
        })}
      </div>
    </section>
  );
}
