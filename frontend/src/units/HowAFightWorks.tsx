import { Fragment } from "react";
import { goodAgainst, heroes, nobodysTarget } from "@/game/against";
import { ThingLink } from "@/game/ThingLink";
import type { Ref } from "@/game/types";
import type { PathUnit } from "@/game/units/paths";
import type { Fight, UnitsAnswer } from "@/game/unitTypes";
import type { UnitBonus } from "@/game/winningTypes";
import { allOf, anyOf, article, signed } from "@/game/words";
import { capitalized } from "@/parts/capitalized";
import { FirstSentence, Part, Proof } from "@/parts/HowItWorks";
import { phone, useMedia } from "@/parts/useMedia";
import styles from "./HowAFightWorks.module.css";

type HowAFightWorksProps = Pick<UnitsAnswer, "fight" | "criticalDamagePercent"> & {
  units: PathUnit[];
  /** Shows who is good against a class, by its key, or against heroes. */
  onAgainst: (foe: string) => void;
};

/** What is the same for all units, said once. What the game's data does not say is said where a player would ask for it, and else left out. */
export function HowAFightWorks({ fight, criticalDamagePercent, units, onAgainst }: HowAFightWorksProps) {
  const { strikingBack, charge, slippingAway, higherDamage, guardShield, retreatHealth, commandPostHealth, minorFactionHealth, mostRounds, outlooks } = fight;
  const bonus = commonBonus(fight);
  return (
    <>
      <WhatHelpsMost {...fight} />
      <Part title="One hit">
        <p>
          A hit does between the lowest and the highest Damage of a Unit. Unless an ability says otherwise, Defense takes a fixed amount off
          {example(units)}. What is left when Defense is as high as the Damage: Not known.
        </p>
        {bonus !== undefined && higherDamage !== null && (
          <p>
            Percents on Damage are added up: {signed(bonus)}% and {signed(higherDamage)}% are {signed(bonus + higherDamage)}%.
          </p>
        )}
        {criticalDamagePercent !== null && <p>A Critical Strike does {criticalDamagePercent}% of the highest Damage.</p>}
        <p>Shield is extra Health: it is used up first, and gone after the enemy's next turn.</p>
        <p>The numbers on this page are exact, with their decimals. How the game rounds them: Not known.</p>
      </Part>
      <Part title="Striking back">
        <p>
          Unless an ability says otherwise, a Unit attacked from the next tile strikes back
          {strikingBack
            ? ` ${strikingBack.times === 1 ? "once" : `${strikingBack.times} times`} in a Battle Round, with ${strikingBack.percent}% of its Damage`
            : ""}
          , and nobody strikes back at a shot from afar
          {charge && `, or at ${allOf(namesOf(charge.by))} after ${charge.tiles} tiles of movement`}.
          {!strikingBack && " How often, and with how much of its Damage: Not known."}
        </p>
        <p>
          Step out of the tiles around a close-combat enemy, and it hits you for free
          {slippingAway.length > 0 && `, but not ${allOf(namesOf(slippingAway))}`}.
        </p>
      </Part>
      {fight.classBonuses.length > 0 && (
        <Part title={bonus !== undefined ? `Class against class, ${signed(bonus)}% Damage` : "Class against class"}>
          <ul className={styles.list}>
            {fight.classBonuses.map(({ by, against, percent }) => {
              const word = commonName(against) ?? "Heroes";
              const others = namesOf(against).filter((name) => name !== word);
              return (
                <li key={word}>
                  <button className="link" onClick={() => onAgainst(against.find(({ name }) => name === word)?.key ?? heroes)}>
                    Against {word}
                  </button>
                  {allOf([word, ...others]).slice(word.length)}: {allOf(namesOf(by))}
                  {bonus === undefined && `, ${signed(percent)}% Damage`}
                </li>
              );
            })}
          </ul>
          <Spared {...fight} classes={units.map(({ unitClass }) => unitClass)} />
        </Part>
      )}
      <Part title="Where a Unit stands">
        <Ground {...fight} />
      </Part>
      <Part title="Before the fight">
        <p>
          An army that guards and is attacked begins the battle{guardShield !== null && `, and each of its Units has ${guardShield} Shield`}.
        </p>
        {retreatHealth !== null && (
          <p>
            A defender who retreats loses {retreatHealth}% of the highest Health of every Unit, and without a free tile to go to the whole army. An
            attacker only calls off the attack.
          </p>
        )}
        {outlooks.length > 0 && <p>Before a battle the game itself calls it {anyOf(outlooks)}.</p>}
      </Part>
      <Part title="How it ends">
        <p>
          All enemies are dead, or your Unit ends a Battle Round on their Command Post
          {commandPostHealth !== null && `: then the Units of the loser also lose ${commandPostHealth}% of their highest Health`}.
          {minorFactionHealth !== null && ` With a minor faction in the fight the data says ${minorFactionHealth}%. Whose Units: Not known.`}
        </p>
        <p>
          {mostRounds && `At most ${mostRounds} Battle Rounds, says the game's text, but its data has other numbers. `}Who wins after the last one: Not
          known.
        </p>
      </Part>
      <AgainstTheComputer computer={fight.computer} />
      <Proof />
    </>
  );
}

const namesOf = (classes: Ref[]) => classes.map(({ name }) => name);

/** "Ranged" for Ranged and Flying Ranged. Undefined for Heroes, who are no class. */
const commonName = (classes: Ref[]) => namesOf(classes).find((name) => classes.every((other) => other.name.includes(name))) ?? classes[0]?.name;

/** "No class has a bonus against Cavalry": who has to fear it, and what a Hero can wear against it. */
function Spared({ classBonuses, gearBonuses, classes }: Pick<Fight, "classBonuses" | "gearBonuses"> & { classes: Ref[] }) {
  const spared = nobodysTarget(classes, classBonuses);
  const names = [...new Set(namesOf(spared))].sort();
  // What holds for Cavalry holds for Cavalry Ranged.
  const widest = names.filter((name) => !names.some((other) => other !== name && name.includes(other)));
  return widest.map((name) => {
    const [target] = goodAgainst(spared.find((one) => one.name === name)!, classBonuses);
    const foe = target && commonName(target.classes);
    return (
      <p key={name}>
        No class has a bonus against {name}.
        {foe && ` Keep ${foe} away from it: ${name} does ${target.percent}% more Damage to ${foe}.`}
        {gearBonuses
          .filter(({ against }) => namesOf(against).includes(name))
          .map(({ item, heroClass, percent }) => (
            <Fragment key={item.key}>
              {" "}
              {heroClass ? `${capitalized(article(heroClass))} ${heroClass} Hero` : "A Hero"} with{" "}
              {/['’]s /.test(item.name) || "the "}
              <ThingLink thing={item} /> does {percent}% more Damage to {name}.
            </Fragment>
          ))}
      </p>
    );
  });
}

/** Whoever has a bonus against a class that also gets weaker with an enemy beside it. */
function WhatHelpsMost({ classBonuses, besideEnemy }: Fight) {
  if (!besideEnemy) return null;
  const isWeak = (one: Ref) => besideEnemy.classes.some(({ key }) => key === one.key);
  const best = classBonuses.find(({ against }) => against.length > 0 && against.every(isWeak));
  if (!best) return null;
  return (
    <FirstSentence>
      Send {allOf(namesOf(best.by))} at {commonName(best.against)} Units and stand beside them: {signed(best.percent)}% Damage for you,{" "}
      {signed(besideEnemy.damage)}% for them.
    </FirstSentence>
  );
}

/** The one number for all classes, or undefined when they differ. */
function commonBonus({ classBonuses }: Fight): number | undefined {
  const [first, ...others] = new Set(classBonuses.map(({ percent }) => percent));
  return others.length === 0 ? first : undefined;
}

/** ": 60 Damage against Defense 10 leaves 50", with what is in the middle of all units. */
function example(units: PathUnit[]): string {
  const fighters = units.flatMap(({ combat }) => combat ?? []);
  const middle = (amounts: number[]) => amounts.toSorted((a, b) => a - b)[Math.floor(amounts.length / 2)];
  const [damage, defense] = [middle(fighters.map(({ damageMax }) => damageMax)), middle(fighters.map((combat) => combat.defense))];
  return defense > 0 && damage > defense ? `: ${damage} Damage against Defense ${defense} leaves ${damage - defense}` : "";
}

function Ground(fight: Fight) {
  const { surrounded, wounded } = fight;
  const change = (where: string, amount: number | null | undefined, of: string) =>
    amount != null && <li>{`${where}: ${signed(amount)}${of}`}</li>;
  return (
    <ul className={styles.list}>
      {change("Higher than its target", fight.higherDamage, "% Damage")}
      {change("On a District, a Deposit or a Village", fight.securedDefense, " Defense")}
      {change("In a forest", fight.forestDefense, ` Defense${fight.securedDefense === null ? "" : `, not on top of the ${signed(fight.securedDefense)} of a District or Deposit`}`)}
      {change("In a river, not on a bridge", fight.riverDefense, " Defense")}
      {change(`${surrounded?.from} enemies beside it`, surrounded?.defense, "% Defense, and the same again for each further one")}
      {change("Ranged, with an enemy beside it", fight.besideEnemy?.damage, "% Damage")}
      {change("Defending instead of attacking", fight.defendingDefense, " Defense until its next Round. In Round 1 the side that moves second has it already")}
      {wounded && change("Wounded", wounded.damage, `% Damage at ${wounded.health}% of its Health, down to ${signed(wounded.most)}%`)}
      <li>Whether a forest blocks shots: Not known</li>
    </ul>
  );
}

function AgainstTheComputer({ computer }: Pick<Fight, "computer">) {
  const onPhone = useMedia(phone);
  const growing = computer.filter(({ theirUnits }) => theirUnits?.eachTidefall);
  const easier = computer.filter(({ yourUnits }) => yourUnits).map(({ name }) => name);
  if (growing.length === 0) return null;
  return (
    <Part title="Against the computer" isFolded={onPhone}>
      <table aria-label="Against the computer">
        <thead>
          <tr>
            <th scope="col">Difficulty</th>
            <th scope="col">Its Units</th>
            <th scope="col">More with every Tidefall</th>
          </tr>
        </thead>
        <tbody>
          {growing.map(({ name, theirUnits }) => (
            <tr key={name}>
              <th scope="row">{name}</th>
              <td>{inWords(theirUnits!)}</td>
              <td>{inWords(theirUnits!.eachTidefall!)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {easier.length > 0 && <p>On {allOf(easier)} your Units are the stronger ones.</p>}
    </Part>
  );
}

/** "+3% Health and Damage", or "+5.5% Health and +2.8% Damage". */
const inWords = ({ health, damage }: Pick<UnitBonus, "health" | "damage">) =>
  health === damage ? `${signed(health)}% Health and Damage` : `${signed(health)}% Health and ${signed(damage)}% Damage`;
