import { use } from "react";
import type { HeroesAnswer, HeroNumbers as Numbers } from "@/game/heroTypes";
import { textIcon } from "@/game/icons";
import { Icon } from "@/parts/Icon";
import { RowSays } from "@/parts/standsAlone";
import styles from "./HeroNumbers.module.css";
import type { KnownHero } from "./heroList";

interface HeroNumbersProps extends Pick<HeroesAnswer, "attributes" | "traits"> {
  hero: KnownHero;
  heroes: KnownHero[];
}

const range = (from: number, to: number) => `${from}–${to}`;
const damage = ({ damageMin, damageMax }: Numbers) => range(damageMin, damageMax);
const critical = ({ criticalChance }: Numbers) => `${Number((criticalChance * 100).toFixed(1))}%`;

/** The numbers of a hero at level 1, and beside them what comes with a level and what there would be without the gear. */
export function HeroNumbers({ hero, heroes, attributes, traits }: HeroNumbersProps) {
  const { start, withGear, perLevel } = hero;
  const rowSays = use(RowSays);
  const line = (title: string, of: (numbers: Numbers) => number | string, { icon = title, each = 0 } = {}) => (
    <div key={title}>
      <dt>
        {textIcon(icon) && <Icon {...textIcon(icon)!} />} {title}
      </dt>
      <dd>{of(withGear)}</dd>
      <dd className="muted">
        {[each > 0 && `+${each} a level`, of(start) !== of(withGear) && `${of(start)} without gear`].filter(Boolean).join(", ")}
      </dd>
    </div>
  );
  const counted = hero.traits.filter(({ key }) => traits.some((trait) => trait.ref.key === key && trait.counted));
  return (
    <>
      <dl className={styles.numbers}>
        {line("Health", ({ health }) => health, { each: perLevel.health })}
        {line("Damage", damage, { each: perLevel.damage })}
        {line("Defense", ({ defense }) => defense)}
        {line("Critical", critical, { icon: "Focus" })}
        {line("Range", () => hero.range, { icon: "AttackRange" })}
        {line("Move", ({ movement }) => movement, { icon: "MovementPoints" })}
        {attributes
          .filter(({ number }) => !rowSays.has(number) || start[number] !== withGear[number])
          .map(({ number, ref }) => line(ref.name, (numbers) => numbers[number]))}
      </dl>
      {counted.length > 0 && (
        <small className={styles.note}>
          What {counted.map(({ name }) => name).join(" and ")} {counted.length > 1 ? "give" : "gives"} is counted.
        </small>
      )}
      <StrangeDamage hero={hero} heroes={heroes} />
    </>
  );
}

/** One hero has far less than all the others. That is said, or it would look like a mistake of this site. */
function StrangeDamage({ hero, heroes }: Pick<HeroNumbersProps, "hero" | "heroes">) {
  const others = heroes.filter((other) => other !== hero).map((other) => other.start);
  const lowest = Math.min(...others.map(({ damageMin }) => damageMin));
  if (hero.start.damageMax >= lowest) return null;
  return (
    <small className={styles.note}>
      Without gear the Damage is {damage(hero.start)} in the game's data, every other Hero's{" "}
      {range(lowest, Math.max(...others.map(({ damageMax }) => damageMax)))}. Not yet seen in play.
    </small>
  );
}
