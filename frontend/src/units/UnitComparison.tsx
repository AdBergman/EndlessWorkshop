import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { useAddress } from "@/app/useAddress";
import { abilityIcon } from "@/game/abilityIcons";
import { Costs } from "@/game/Costs";
import { Emblem } from "@/game/Emblem";
import { erasToChoose, readEra } from "@/game/eras";
import { EffectLines } from "@/game/GameText";
import { textIcon, unitClassIcon } from "@/game/icons";
import { NotKnown } from "@/game/NotKnown";
import type { Ability } from "@/game/types";
import type { Fight, UnitClass, VeterancyLevel } from "@/game/unitTypes";
import { stepInWords } from "@/game/unitWords";
import { WithStatusWords } from "@/game/WithStatusWords";
import { signed } from "@/game/words";
import { Fold } from "@/parts/HowItWorks";
import { Icon } from "@/parts/Icon";
import { NumberChoice } from "@/parts/NumberChoice";
import { Facts } from "@/parts/Opened";
import { thenToCount } from "@/parts/thenToCount";
import { AbilitySigns } from "./AbilitySigns";
import { figures, isBetter, type Figure } from "./figures";
import { HowAFightWorks } from "./HowAFightWorks";
import { LevelChoice } from "./LevelChoice";
import { firstEraOf, wholePrice, type PathUnit } from "./paths";
import { abilitiesOf, noComparison } from "./unitList";
import { UnitPicture } from "./UnitPicture";
import { Price } from "./values";
import { gainedAt, gainedInWords, withGained } from "./veterancy";
import { eraInWords } from "./words";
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
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (!dialog.current?.open) dialog.current?.showModal();
  }, []);
  // Never the Era of the reader's own game: a link shows the same to everyone.
  const era = readEra(params.get("at")) ?? firstEraOf(...compared);
  const isPair = compared.length === 2;
  const Numbers = isPair ? Pair : Several;
  const levels = [...new Set(compared.map(({ level }) => level))].filter((level) => level > 0).sort();
  const change = (unit: AtLevel, changes: Partial<AtLevel>) =>
    adjust(inAddress(compared.map((one) => (one === unit ? { ...one, ...changes } : one))));
  const sideOf = (unit: AtLevel) => (
    <Side
      unit={unit}
      forms={units.filter((form) => form.line === unit.line && (form.ref.key === unit.ref.key || !compared.some((one) => one.ref.key === form.ref.key)))}
      onForm={({ ref }) => change(unit, { ref })}
      onFirst={isPair ? undefined : () => adjust(inAddress([unit, ...compared.filter((other) => other !== unit)]))}
      choice={<LevelChoice levels={veterancy.map(({ level }) => level)} chosen={unit.level} onChoose={(level) => change(unit, { level })} />}
    />
  );
  return (
    <dialog
      ref={dialog}
      className={`${styles.dialog} ${isPair ? styles.pair : ""}`}
      style={{ "--many": compared.length } as CSSProperties}
      aria-label="Compare units"
      onClose={() => {
        // Opened by its address, it has no button to go back to.
        if (document.activeElement === document.body) thenToCount(() => go(noComparison));
        else go(noComparison);
      }}
    >
      <div className={styles.head}>
        <h2>Compare</h2>
        <button className={styles.close} aria-label="Close" onClick={() => dialog.current?.close()}>
          ✕
        </button>
      </div>
      <div className={styles.content}>
        <Numbers compared={compared} sideOf={sideOf} percent={known.criticalDamagePercent}>
          {!isPair && <p>The differences are from the {compared[0].ref.name}. Press another name to measure from that one.</p>}
          {levels.map((level) => (
            <p key={level}>{gainedInWords(level, gainedAt(level, veterancy))}</p>
          ))}
          <p>This does not say who wins: class, ground and striking back are not counted.</p>
        </Numbers>
        <Fold title="How a fight works">
          <HowAFightWorks {...known} units={units} />
        </Fold>
        <WhatTheyDo compared={compared} {...known} />
        <section>
          <div className={styles.title}>
            <h3>What they cost</h3>
            <NumberChoice
              label="Prices in Era"
              numbers={Array.from({ length: erasToChoose }, (_, index) => index + 1)}
              chosen={era}
              onChoose={(one) => adjust({ at: `${one}` })}
            />
          </div>
          <div className={styles.columns}>
            {compared.map((unit) => (
              <Getting key={unit.ref.key} unit={unit} chosenEra={era} />
            ))}
          </div>
        </section>
      </div>
    </dialog>
  );
}

interface SideProps {
  unit: PathUnit;
  /** Those of its upgrade line that can stand here, with itself. */
  forms: PathUnit[];
  onForm: (form: PathUnit) => void;
  /** Makes it the one that the others are measured from. */
  onFirst?: () => void;
  /** Its level of veterancy. */
  choice: ReactNode;
}

/** How a unit looks, and who it is. */
function Side({ unit, forms, onForm, onFirst, choice }: SideProps) {
  const { ref, unitClass, faction, tier } = unit;
  return (
    <div role="group" aria-label={ref.name} className={styles.side}>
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
      <p>{stepInWords(tier)}</p>
      <div className={styles.level}>{choice}</div>
      {forms.length > 1 && (
        <ul aria-label={`Forms of the ${unit.line.ref.name}`} className={styles.forms}>
          {forms.map((form) => (
            <li key={form.ref.key}>
              <button aria-pressed={form.ref.key === ref.key} onClick={() => onForm(form)}>
                {form.ref.name}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

interface NumbersProps {
  compared: AtLevel[];
  sideOf: (unit: AtLevel) => ReactNode;
  /** Of a critical hit, in percent of the highest Damage. */
  percent: number | null;
  /** What to know about the numbers, a paragraph each. */
  children: ReactNode;
}

/** Two units, and between them their numbers. */
function Pair({ compared: [one, other], sideOf, percent, children }: NumbersProps) {
  return (
    <div className={styles.duel}>
      {sideOf(one)}
      <div className={styles.middle}>
        <table aria-label="Their numbers">
          <thead className="heard">
            <tr>
              <th scope="col">{one.ref.name}</th>
              <td />
              <th scope="col">{other.ref.name}</th>
            </tr>
          </thead>
          <tbody>
            {figures.map((figure) => (
              <tr key={figure.title}>
                <Value figure={figure} unit={one} others={[other]} from={isBetter(figure, one, other) ? other : undefined} percent={percent} />
                <Title {...figure} />
                <Value figure={figure} unit={other} others={[one]} from={isBetter(figure, other, one) ? one : undefined} percent={percent} />
              </tr>
            ))}
          </tbody>
        </table>
        <div className={styles.notes}>{children}</div>
      </div>
      {sideOf(other)}
    </div>
  );
}

/** Three or four, measured from the first. */
function Several({ compared, sideOf, percent, children }: NumbersProps) {
  return (
    <>
      <div className={styles.several}>
        <table aria-label="Their numbers">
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
            {figures.map((figure) => (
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
        </table>
      </div>
      <div className={styles.notes}>{children}</div>
    </>
  );
}

const Title = ({ title, icon }: Figure) => (
  <th scope="row">
    <Icon src={textIcon(icon)?.src ?? ""} color={textIcon(icon)?.color} /> {title}
  </th>
);

interface ValueProps {
  figure: Figure;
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
  const [mine, theirs] = [figure.amounts(unit), from && figure.amounts(from)];
  // A range has no one difference.
  const difference = mine?.length === 1 && theirs ? Number((mine[0] - theirs[0]).toFixed(2)) : 0;
  const note = figure.note ? figure.note(unit, percent) : difference !== 0 && signed(difference);
  return (
    <td>
      <div className={styles.value}>
        {words === undefined ? <NotKnown /> : isBest ? <strong>{words}</strong> : words}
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
        <h3>What they can do</h3>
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
              {own.length === 0 && <p className="muted">{compared.length === 2 ? "Nothing" : "Nothing that the others cannot"}</p>}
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

/** What a unit costs in the chosen Era, or if it comes later, in the first Era in which it can be had. */
function Getting({ unit, chosenEra }: { unit: PathUnit; chosenEra: number }) {
  const era = Math.max(chosenEra, firstEraOf(unit));
  const later = era > chosenEra && <small> from Era {era}</small>;
  return (
    <section>
      <h4>{unit.ref.name}</h4>
      <Facts
        facts={[
          ["Era", eraInWords(unit)],
          ["Last step", <><Price unit={unit} era={era} />{later}</>],
          ["Whole path", <><Costs costs={wholePrice(unit.path, era)} />{later}</>],
          ["Comes from", unit.evolvesFrom?.name],
        ]}
      />
    </section>
  );
}
