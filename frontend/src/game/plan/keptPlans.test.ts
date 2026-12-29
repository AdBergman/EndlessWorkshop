import { newPlan, readPlans, type Plan } from "./keptPlans";

const [moles, herons] = [
  { key: "Faction_Mole", name: "Moles" },
  { key: "Faction_Heron", name: "Herons" },
];
const rope = { key: "Tech_Rope", name: "Rope" };
const good: Plan = { id: 4, name: "Dig fast", faction: moles, technologies: [rope] };

describe("the plans in the browser", () => {
  it("come back as they were kept", () => {
    const later = { ...good, id: 5, known: 8 };
    expect(readPlans(JSON.parse(JSON.stringify([good, later])))).toEqual([good, later]);
  });

  it.each([undefined, null, 7, "plans", {}, [null, 7, "x", {}, { faction: "Moles" }, { faction: { key: "", name: "Moles" } }]])(
    "are none in %j",
    (kept) => expect(readPlans(kept)).toEqual([]),
  );

  it("keep what can be read of a damaged one", () => {
    const damaged = { id: "4", name: 12, faction: { ...moles, kind: "x" }, technologies: [rope, null, { key: 3, name: "Lamp" }, rope, "Cart"] };
    expect(readPlans([damaged])).toEqual([{ id: 1, name: "Moles plan", faction: moles, technologies: [rope] }]);
    expect(readPlans([{ ...good, known: "8" }, { ...good, id: 5, known: -8 }]).map(({ known }) => known)).toEqual([undefined, undefined]);
    expect(readPlans([{ ...good, technologies: "all" }])).toEqual([{ ...good, technologies: [] }]);
  });

  it("have numbers of their own", () => {
    expect(readPlans([good, { ...good, name: "Dig deep" }]).map(({ id }) => id)).toEqual([4, 5]);
  });

  it("begin with a name that is free", () => {
    const first = newPlan([], moles);
    expect([first.name, first.id]).toEqual(["Moles plan", 1]);
    expect(newPlan([first], moles)).toMatchObject({ id: 2, name: "Moles plan 2" });
    expect(newPlan([first], herons)).toMatchObject({ id: 2, name: "Herons plan" });
  });
});
