import { render } from "@testing-library/react";
import { expect, test } from "vitest";
import { GameText, RightLine } from "./GameText";

test("where only a running game knows a word, the sentence ends without a fourth dot", () => {
  const { container } = render(<GameText text={[{ text: "I walked among the …, and turned for the …. Then I ate." }]} />);

  expect(container).toHaveTextContent("I walked among the …, and turned for the … Then I ate.");
});

test("the right amount has the same minus sign as every other", () => {
  const { container } = render(<RightLine line={{ text: [{ text: "Loses 10 Hold" }], really: { of: "Hold", amount: "-5 per Wit" } }} />);

  expect(container).toHaveTextContent("Hold: −5 per Wit");
});
