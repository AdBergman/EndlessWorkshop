import type { Unit } from "@/game/unitTypes";

/** What a unit is better or worse at than the form before it: "+50 Health, +5 maximum Damage, Upkeep 8 Dust instead of 5". */
export function gainInWords(unit: Unit, before: Unit): string {
  const [now, then] = [unit.combat, before.combat];
  const fight: [string, number, number, string?][] = now && then ? [
    ["Health", then.health, now.health],
    ["minimum Damage", then.damageMin, now.damageMin],
    ["maximum Damage", then.damageMax, now.damageMax],
    ["Defense", then.defense, now.defense],
    ["Critical", then.criticalChance * 100, now.criticalChance * 100, "%"],
    ["Move", then.movement, now.movement],
  ] : [];
  const gains = [...fight, ["Range", before.range, unit.range] as const]
    .map(([name, from, to, sign = ""]) => ({ name, sign, difference: Number((to - from).toFixed(1)) }))
    .filter(({ difference }) => difference !== 0)
    .map(({ name, sign, difference }) => `${difference > 0 ? "+" : "−"}${Math.abs(difference)}${sign} ${name}`);
  if (unit.upkeep !== null && before.upkeep !== null && unit.upkeep !== before.upkeep) {
    gains.push(`Upkeep ${unit.upkeep} Dust instead of ${before.upkeep}`);
  }
  return gains.join(", ");
}
