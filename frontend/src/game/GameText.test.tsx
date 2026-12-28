import { render } from "@testing-library/react";
import { expect, test } from "vitest";
import { GameText } from "./GameText";

test("where only a running game knows a word, the sentence ends without a fourth dot", () => {
  const { container } = render(<GameText text={[{ text: "I walked among the …, and turned for the …. Then I ate." }]} />);

  expect(container).toHaveTextContent("I walked among the …, and turned for the … Then I ate.");
});
