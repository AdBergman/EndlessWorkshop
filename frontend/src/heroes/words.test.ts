import type { HeroSkill, SkillTree } from "@/game/heroTypes";
import type { Active } from "@/game/types";
import { withLearners } from "./skillList";
import { activeInWords } from "./words";

describe("a skill", () => {
  it.each<[Partial<Active>, string]>([
    [{ range: 3, tiles: 7, around: true }, "up to 3 tiles away · hits 7 tiles"],
    [{ range: 1, tiles: 1 }, "1 tile away"],
    [{ range: 0, tiles: 1 }, "where the Hero stands"],
    [{ range: 0, tiles: 7, around: true }, "around the Hero, up to 1 tile away"],
    [{ tiles: null }, "as far as its own attack · how many tiles it hits is not known"],
  ])("with %j is used %s", (active, words) => {
    expect(activeInWords({ use: "Once in a battle", tiles: 1, growsWith: [], ...active })).toBe(`once in a battle · ${words}`);
  });

  it("of several minor factions, and not of all, says so", () => {
    const skill: HeroSkill = { ref: { kind: "heroSkill", key: "nap", name: "Nap" }, level: 1, effects: [], needs: [], replacedBy: [] };
    const treeOf = (kind: "majorFaction" | "minorFaction", name: string, ...skills: HeroSkill[]): SkillTree => ({
      ref: { kind: "heroSkillTree", key: name, name },
      type: "faction",
      faction: { kind, key: name, name },
      levels: [{ level: 1, skills: skills.map(({ ref }) => ref) }],
    });
    const trees = [treeOf("majorFaction", "Lanterns"), treeOf("minorFaction", "Moss", skill), treeOf("minorFaction", "Mud", skill)];
    expect(withLearners([skill], trees)[0].learners).toBe("Heroes of minor factions");
  });
});
