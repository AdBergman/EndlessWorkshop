import type { KindRow } from "@/game/codexTypes";
import type { EffectLine } from "@/game/types";
import { sharedLines, withoutShared } from "./sharedLines";

const line = (text: string, under?: true): EffectLine => ({ text: [{ text }], ...(under && { under }) });
const row = (key: string, ...effects: EffectLine[]): KindRow => ({ ref: { kind: "partnerEffect", key, name: key }, effects });
const songs = line("+3 Songs");

describe("what every row of a list says", () => {
  it("is found wherever it stands, and is taken out of the rows", () => {
    const rows = [row("Hum", line("+1 Warmth"), songs), row("Tap", songs, line("+2 Range"))];
    expect(sharedLines(rows)).toEqual([songs]);
    expect(withoutShared(rows[1].effects!, [songs])).toEqual([line("+2 Range")]);
  });

  it("stays in the rows as soon as one of them does not say it, or says nothing else", () => {
    expect(sharedLines([row("Hum", line("+1 Warmth"), songs), row("Tap", line("+2 Range"))])).toEqual([]);
    expect(sharedLines([row("Hum", line("+1 Warmth"), songs), row("Tap", songs)])).toEqual([]);
    expect(sharedLines([row("Hum", line("+1 Warmth"), songs)])).toEqual([]);
  });

  it("is never a heading, nor what stands under one", () => {
    const [heading, below] = [line("When it burns:"), line("Adds 3 Flames", true)];
    expect(sharedLines([row("Hum", heading, below, songs), row("Tap", heading, below, line("+2 Range"))])).toEqual([]);
  });
});
