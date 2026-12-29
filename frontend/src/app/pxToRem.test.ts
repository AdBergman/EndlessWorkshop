import { inRem } from "../../scripts/pxToRem.mjs";

describe("the sizes of the style sheets", () => {
  it("grow with the letters of the browser, all but fine lines and what says PX", () => {
    expect(inRem("calc(100% - 24px)")).toBe("calc(100% - 1.5rem)");
    expect(inRem("(width > 850px)")).toBe("(width > 53.125rem)");
    expect(inRem("-8px 0 1px 3px 0.5px")).toBe("-.5rem 0 1px 3px 0.5px");
    expect(inRem("14PX")).toBe("14PX");
  });
});
