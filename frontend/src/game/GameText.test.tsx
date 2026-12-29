import { render } from "@testing-library/react";
import { expect, test } from "vitest";
import { EffectLines, GameText, RightLine } from "./GameText";
import { LinesInRow } from "./LinesInRow";

test("where only a running game knows a word, the sentence ends without a fourth dot", () => {
  const { container } = render(<GameText text={[{ text: "I walked among the …, and turned for the …. Then I ate." }]} />);

  expect(container).toHaveTextContent("I walked among the …, and turned for the … Then I ate.");
});

test("the right amount has the same minus sign as every other", () => {
  const { container } = render(<RightLine line={{ text: [{ text: "Loses 10 Hold" }], really: { of: "Hold", amount: "-5 per Wit" } }} />);

  expect(container).toHaveTextContent("Hold: −5 per Wit");
});

const promised = [
  { text: [{ text: "When healing:" }], noSuchEffect: true as const },
  { text: [{ text: "Applies Dazzled" }], under: true as const, noSuchEffect: true as const },
];

test("what only the text promises stands apart from what the rules rule out", () => {
  const { container } = render(<EffectLines effects={[]} never={[{ text: [{ text: "Can stare again" }] }, ...promised]} />);

  expect(container).toHaveTextContent(
    "By the game's rules this never happens:Can stare againThe game's text also says “When healing: Applies Dazzled”, but its data has no such effect.",
  );
});

test("a table has the same words behind what a thing does", () => {
  const { container } = render(<LinesInRow effects={[{ text: [{ text: "+2 Hold" }] }]} never={promised} />);

  expect(container).toHaveTextContent("+2 HoldThe game's text also says “When healing: Applies Dazzled”, but its data has no such effect.");
});

test("there is one space behind a picture, also when its word stands in the next piece", () => {
  const { container } = render(
    <GameText
      text={[{ icon: "CultureColored" }, { text: " -50 " }, { text: " ", icon: "Focus" }, { text: "Critical" }, { icon: "FoodColored" }]}
    />,
  );

  expect(container.textContent).toBe("\u00a0−50 \u00a0Critical");
});

test("a word never sticks to the picture before it, and stays on its line", () => {
  const { container } = render(
    <GameText text={[{ text: "+1 " }, { text: "Food on Mud, ", icon: "FoodColored" }, { text: " Food", icon: "FoodColored" }, { text: ".", icon: "FoodColored" }]} />,
  );

  const pictures = [...container.querySelectorAll("i, img")];
  const besideThem = pictures.map((icon) => [icon.nextSibling?.textContent, icon.parentElement?.nextSibling?.textContent]);
  expect(besideThem).toEqual([["\u00a0", "Food on Mud, "], ["\u00a0", "Food"], [undefined, "."]]);
});
