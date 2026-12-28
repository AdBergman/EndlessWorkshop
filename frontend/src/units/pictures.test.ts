import { units as answer } from "@/game/answers/units";
import type { Ref } from "@/game/types";
import type { Unit } from "@/game/unitTypes";
import { withPaths } from "./paths";
import { files, pictureOf, pictures } from "./pictures";

const [any] = answer.units;
const ref = (kind: Ref["kind"], key: string): Ref => ({ kind, key, name: key });
const unit = (key: string, unitClass: string, from?: string): Unit => ({
  ...any,
  ref: ref("unit", key),
  unitClass: ref("unitClass", unitClass),
  evolvesFrom: from ? ref("unit", from) : undefined,
});

/** The names of the files without what a build adds to them. */
const picturesOf = (...units: Unit[]) => withPaths(units).map((one) => pictureOf(one)?.match(/(\w+)\.webp/)?.[1]);

describe("the picture of a unit", () => {
  it("is the same for every form of a line", () => {
    expect(
      picturesOf(
        unit("Unit_KinOfSheredyn_Archer", "Ranged"),
        unit("Bloodletter", "Ranged", "Unit_KinOfSheredyn_Archer"),
        unit("Executor", "Ranged", "Bloodletter"),
      ),
    ).toEqual(["kin_ranged", "kin_ranged", "kin_ranged"]);
  });

  it("tells two lines of one faction and one class apart", () => {
    expect(
      picturesOf(
        unit("Unit_KinOfSheredyn_Messenger", "Cavalry"),
        unit("Harrier", "Cavalry", "Unit_KinOfSheredyn_Messenger"),
        unit("Unit_KinOfSheredyn_Faithful", "Cavalry"),
        unit("Clarion", "Cavalry", "Unit_KinOfSheredyn_Faithful"),
      ),
    ).toEqual(["kin_cavalry", "kin_cavalry", "kin_herald", "kin_herald"]);
  });

  it("changes with the class, and is never that of the class before", () => {
    expect(
      picturesOf(
        unit("Unit_Necrophage_Swarm_Larva", "Swarm"),
        unit("Unit_Necrophage_Spitter", "Ranged", "Unit_Necrophage_Swarm_Larva"),
        unit("Corrupter", "Ranged", "Unit_Necrophage_Spitter"),
        unit("Something new", "Cavalry", "Unit_Necrophage_Swarm_Larva"),
      ),
    ).toEqual(["necrophages_swarm", "necrophages_ranged", "necrophages_ranged", undefined]);
  });

  it("is none for a unit of the same name in another faction", () => {
    expect(picturesOf(unit("Unit_UnitedEmpire_Archer", "Ranged"))).toEqual([undefined]);
  });

  it("is there for each line that is said to have one, and no file is left over", () => {
    const named = Object.values(pictures).map((picture) => `./pictures/${picture}.webp`);
    expect(named.sort()).toEqual(Object.keys(files).sort());
  });
});
