import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import type { KindRow } from "@/game/codexTypes";
import type { Ref } from "@/game/types";
import { WhereFrom } from "./KindCells";
import { kindFilters, passesAll } from "./kindFilters";

const faction = (name: string): Ref => ({ kind: "majorFaction", key: `Faction_${name}`, name });
const power = (name: string, more: Partial<KindRow>): KindRow => ({ ref: { kind: "factionAction", key: name, name }, ...more });

const nap = power("Nap", { faction: faction("Owls") });
const hum = power("Hum", { onlyFor: [faction("Owls"), faction("Reeds")] });
const wave = power("Wave", {});
const rows = [nap, hum, wave];

describe("a power that several factions have", () => {
  it("stays with the filter of each of them", () => {
    const [filter] = kindFilters(rows, rows, new URLSearchParams());
    expect(filter.options.map(({ value }) => [value, filter.count!(value)])).toEqual([
      ["Faction_Owls", 2],
      ["Faction_Reeds", 1],
      ["none", 1],
    ]);
    expect(rows.filter((row) => passesAll(row, new URLSearchParams("faction=Faction_Reeds")))).toEqual([hum]);
    expect(rows.filter((row) => passesAll(row, new URLSearchParams("faction=none")))).toEqual([wave]);
  });

  it("names them all", () => {
    render(<WhereFrom {...hum} />, { wrapper: MemoryRouter });
    expect(screen.getAllByRole("link").map((link) => link.textContent)).toEqual(["Owls", "Reeds"]);
  });
});
