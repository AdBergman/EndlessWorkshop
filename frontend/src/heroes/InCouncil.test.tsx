import { render } from "@testing-library/react";
import { expect, it } from "vitest";
import type { CouncilorEffect } from "@/game/heroTypes";
import { TitleIsUnseen } from "@/parts/titleIsUnseen";
import { InCouncil } from "./InCouncil";

const councilor: CouncilorEffect = {
  ref: { kind: "councilorEffect", key: "CouncilorEffect_Cushions", name: "Cushions for All" },
  seat: "Cushion Councilor",
  yields: [],
  effects: [{ text: [{ text: "+1 Pillow" }] }, { text: [{ text: "+2 Blankets" }] }],
};

it("says the kind of Councilor in front of what it gives, and in full where nobody sees the title of the column", () => {
  const { container, rerender } = render(<InCouncil councilor={councilor} foundIn={[]} />);
  const lines = () => [...container.children].map((line) => line.textContent);
  expect(lines()).toEqual(["Cushion: +1 Pillow", "+2 Blankets"]);
  rerender(
    <TitleIsUnseen value>
      <InCouncil councilor={councilor} foundIn={[]} />
    </TitleIsUnseen>,
  );
  expect(lines()).toEqual(["Cushion Councilor: +1 Pillow", "+2 Blankets"]);
});
