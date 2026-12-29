import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { expect, it } from "vitest";
import { AboutAmounts } from "./AboutAmounts";
import type { EffectLine } from "./types";

const thing = (name: string, ...effects: EffectLine[]) => ({ ref: { kind: "ability", key: name, name } as const, effects });
const nod = thing("Nod", { text: [{ text: "Nods" }] });
const glare = thing(
  "Glare",
  { text: [{ text: "Takes 3 extra Copper per Patience\nTakes 1 extra Copper per Wit" }], really: { of: "Shield", amount: "3 per Patience" } },
  { text: [{ text: "Wakes everybody" }] },
);
const supper = thing("Late Supper", { text: [{ text: "After a late Supper:" }], really: { amount: "+4 Say", leftOpen: true } });

it("says at the foot of a page what the tooltips of the game say instead, once for each thing and closed at first", async () => {
  render(<AboutAmounts things={[supper, glare, nod, glare]} />, { wrapper: MemoryRouter });
  expect(screen.queryByRole("listitem")).toBeNull();
  await userEvent.click(screen.getByRole("button", { name: "Where the amounts come from" }));
  expect(screen.getAllByRole("listitem").map((item) => item.textContent)).toEqual([
    "Glare Takes 3 extra Copper per Patience, Takes 1 extra Copper per Wit",
    "Late Supper No amount",
  ]);
});

it("is not there where every tooltip is right", () => {
  render(<AboutAmounts things={[nod]} />, { wrapper: MemoryRouter });
  expect(screen.queryByRole("button")).toBeNull();
});
